import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable, destroyTable } from "@amec/webasset/dataTable";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { escapeHtml, tableOpt } from "../utils.js";
import {
	getCategoryTree,
	deleteCategory,
	flattenCategoryTree,
	collectSubtreeIds,
} from "./data.js";
import {
	extractApiError,
	getAppEnv,
	getCurrentUserOrgCodes,
	renderOwnersBadges,
} from "./shared.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import { categoryTreeUI } from "./tree.js";
import { modalCategory } from "./modal-category.js";

const TABLE_ID = "categories-table";

const state = {
	treeNodes: [],
	flatCategories: [],
	filterCategoryId: null,
	tableInstance: null,
	ownerCodes: null,
};

async function renderDirectoryTable(rows) {
	if (state.tableInstance) {
		await destroyTable(TABLE_ID);
		state.tableInstance = null;
	}

	const appEnv = getAppEnv();
	const opt = {
		...tableOpt,
		data: rows,
		paging: true,
		pageLength: 15,
		searching: true,
		ordering: true,
		order: [[0, "asc"]],
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		columns: [
			{
				data: "CATEGORY_ID",
				title: "ID",
				className: "font-mono font-bold text-primary",
				render: (val) => `#${escapeHtml(val)}`,
			},
			{
				data: "CATEGORY_NAME",
				title: "Category Name &amp; Hierarchy Path",
				render: (val, _type, row) => `
					<div class="flex flex-col">
						<a href="${escapeHtml(appEnv)}/Categories/detail/${encodeURIComponent(row.CATEGORY_ID)}"
						   class="font-semibold text-primary hover:text-accent transition-colors">
							${escapeHtml(val)}
						</a>
						<span class="text-xs text-mute font-mono">${escapeHtml(row.PATH)}</span>
					</div>
				`,
			},
			{
				data: "PARENT_NAME",
				title: "Parent Category",
				render: (val) =>
					val && val !== "-"
						? `<span class="text-sm text-secondary">${escapeHtml(val)}</span>`
						: `<span class="badge badge-sm badge-outline font-mono">ROOT</span>`,
			},
			{
				data: "EFFECTIVE_OWNERS",
				title: "Owners",
				orderable: false,
				render: (_val, _type, row) =>
					`<div class="flex flex-wrap gap-1">${renderOwnersBadges(row.OWNERS, row.EFFECTIVE_OWNERS)}</div>`,
			},
			{
				data: "CHILDREN_COUNT",
				title: "Children",
				className: "text-right font-mono",
				render: (val) => `<span class="font-mono font-semibold">${Number(val || 0)}</span>`,
			},
			{
				data: null,
				title: "Actions",
				orderable: false,
				className: "text-right",
				render: (_val, _type, row) => {
					const canWriteRoot = can("category:write_root");
					const canWriteRow =
						canWriteRoot ||
						(can("category:write_sub") && row.PARENT_ID != null);
					const editBtns = canWriteRow
						? `
							<button type="button" class="btn-cat-edit btn btn-sm btn-outline border-base-300"
									data-id="${row.CATEGORY_ID}" title="Edit Category">
								<span class="material-symbols-outlined text-[16px]">edit</span>
							</button>
							<button type="button" class="btn-cat-delete btn btn-sm btn-outline btn-error"
									data-id="${row.CATEGORY_ID}" data-name="${escapeHtml(row.CATEGORY_NAME)}" title="Delete Category">
								<span class="material-symbols-outlined text-[16px]">delete</span>
							</button>
						`
						: "";
					return `
						<div class="flex items-center justify-end gap-1">
							<a href="${escapeHtml(appEnv)}/Categories/detail/${encodeURIComponent(row.CATEGORY_ID)}"
							   class="btn btn-sm btn-outline border-primary" title="Attributes & Detail">
								<span class="material-symbols-outlined text-[16px]">tune</span>
							</a>
							${editBtns}
						</div>
					`;
				},
			},
		],
	};

	state.tableInstance = await createTable(opt, { id: `#${TABLE_ID}` });
}

function getFilteredRows() {
	if (!state.filterCategoryId) {
		return state.flatCategories;
	}
	const allowedIds = new Set(
		collectSubtreeIds(state.treeNodes, state.filterCategoryId),
	);
	return state.flatCategories.filter((cat) =>
		allowedIds.has(Number(cat.CATEGORY_ID)),
	);
}

async function loadCategories() {
	showLoader({ show: true });
	try {
		const tree = await getCategoryTree(state.ownerCodes);
		state.treeNodes = Array.isArray(tree) ? tree : [];
		state.flatCategories = flattenCategoryTree(state.treeNodes);

		categoryTreeUI.setData(state.treeNodes, state.flatCategories.length);
		modalCategory.setCategories(state.treeNodes, state.flatCategories);
		await renderDirectoryTable(getFilteredRows());
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to load categories"));
	} finally {
		showLoader({ show: false });
	}
}

async function handleDeleteCategory(id, name) {
	const confirmed = await showConfirm({
		title: "Delete Category?",
		text: `Are you sure you want to delete "${name}" (#${id})?`,
	});
	if (!confirmed?.isConfirmed && confirmed !== true) return;

	showLoader({ show: true });
	try {
		await deleteCategory(id, false);
		showMessage("Category deleted successfully", "success");
		await loadCategories();
	} catch (error) {
		const status = error?.status || error?.response?.status;
		const message = extractApiError(error, "Failed to delete category");
		if (status === 409) {
			showLoader({ show: false });
			const forceConfirmed = await showConfirm({
				title: "Category Is Referenced",
				text: `${message} Do you want to force delete it?`,
			});
			if (forceConfirmed?.isConfirmed || forceConfirmed === true) {
				showLoader({ show: true });
				try {
					await deleteCategory(id, true);
					showMessage("Category force-deleted", "success");
					await loadCategories();
				} catch (forceErr) {
					showErrorMessage(
						extractApiError(forceErr, "Failed to force delete category"),
					);
				} finally {
					showLoader({ show: false });
				}
			}
			return;
		}
		showErrorMessage(message);
	} finally {
		showLoader({ show: false });
	}
}

function bindPageEvents() {
	$(document)
		.off("click.cat-page", "#btn-refresh-categories")
		.on("click.cat-page", "#btn-refresh-categories", () => loadCategories());

	$(document)
		.off("click.cat-page", "#btn-open-create-category")
		.on("click.cat-page", "#btn-open-create-category", () => {
			modalCategory.openCreate(state.filterCategoryId || "");
		});

	$(document)
		.off("input.cat-page", "#category-table-search")
		.on("input.cat-page", "#category-table-search", function () {
			if (state.tableInstance) {
				state.tableInstance.search($(this).val() || "").draw();
			}
		});

	$(document)
		.off("click.cat-page", ".btn-cat-edit")
		.on("click.cat-page", ".btn-cat-edit", function () {
			const id = Number($(this).data("id"));
			const cat = state.flatCategories.find(
				(c) => Number(c.CATEGORY_ID) === id,
			);
			if (cat) {
				modalCategory.openEdit(cat);
			}
		});

	$(document)
		.off("click.cat-page", ".btn-cat-delete")
		.on("click.cat-page", ".btn-cat-delete", function () {
			const id = Number($(this).data("id"));
			const name = $(this).data("name");
			handleDeleteCategory(id, name);
		});
}

$(async () => {
	await window.appReady;
	state.ownerCodes =
		scopeOf("category:read") === "ALL"
			? null
			: await getCurrentUserOrgCodes();

	categoryTreeUI.init({
		onSelect: async (selectedId, selectedName) => {
			state.filterCategoryId = selectedId;
			const $badge = $("#active-tree-filter-label");
			if (selectedId) {
				$badge.text(`Subtree: ${selectedName}`).removeClass("hidden");
			} else {
				$badge.addClass("hidden").text("");
			}
			await renderDirectoryTable(getFilteredRows());
			applyPagePolicy();
		},
		onAddChild: (parentId) => {
			modalCategory.openCreate(parentId);
		},
	});

	modalCategory.init({
		onSaved: () => loadCategories(),
	});

	bindPageEvents();
	await loadCategories();
});
