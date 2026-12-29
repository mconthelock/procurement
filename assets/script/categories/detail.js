import $ from "jquery";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import {
	getCategories,
	getCategoryTree,
	createCategory,
	updateCategory,
	getCategoryAttributes,
	getResolvedCategoryAttributes,
	getAttributeFunctions,
	deleteCategoryAttribute,
	flattenCategoryTree,
	collectSubtreeIds,
} from "./data.js";
import {
	extractApiError,
	getAppEnv,
	getCurrentUserOrgCodes,
	initCategoryOwnersSelect2,
	initParentCategorySelect2,
} from "./shared.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import { attributesTable } from "./attributes-table.js";
import { modalAttribute } from "./modal-attribute.js";

const state = {
	categoryId: null,
	category: null,
	treeNodes: [],
	flatCategories: [],
	registeredFunctions: [],
	ownerCodes: null,
	canEditCategory: false,
};

async function loadAttributes() {
	if (!state.categoryId) {
		await attributesTable.render([]);
		return;
	}

	const includeInherited = $("#toggle-show-inherited").is(":checked");
	try {
		const attrs = includeInherited
			? await getResolvedCategoryAttributes(state.categoryId)
			: (await getCategoryAttributes(state.categoryId)).map((a) => ({
					...a,
					IS_INHERITED: false,
					SOURCE_CATEGORY_ID: a.CATEGORY_ID,
					SOURCE_CATEGORY_NAME: state.category?.CATEGORY_NAME || "",
				}));
		await attributesTable.render(attrs);
	} catch (error) {
		showErrorMessage(
			extractApiError(error, "Failed to load category attributes"),
		);
	}
}

async function loadPageData() {
	showLoader({ show: true });
	try {
		const allowRoot = can("category:write_root");
		const allowSub = can("category:write_sub");

		const [tree, fnList] = await Promise.all([
			getCategoryTree(state.ownerCodes),
			getAttributeFunctions().catch(() => []),
		]);

		state.treeNodes = Array.isArray(tree) ? tree : [];
		state.flatCategories = flattenCategoryTree(state.treeNodes);
		state.registeredFunctions = Array.isArray(fnList) ? fnList : [];

		modalAttribute.setContext({
			categoryId: state.categoryId,
			registeredFunctions: state.registeredFunctions,
		});

		if (state.categoryId) {
			const flatMatch = state.flatCategories.find(
				(c) => Number(c.CATEGORY_ID) === Number(state.categoryId),
			);
			if (scopeOf("category:read") !== "ALL" && !flatMatch) {
				showErrorMessage("คุณไม่มีสิทธิ์เข้าดูหมวดหมู่สินค้านี้");
				window.location.href = `${getAppEnv()}/Categories`;
				return;
			}

			const category = await getCategories(state.categoryId);
			state.category = category;
			state.canEditCategory =
				allowRoot || (allowSub && category.PARENT_ID != null);

			$("#detail-category-title").text(category.CATEGORY_NAME || "");
			$("#detail-category-id-badge").text(`ID: #${category.CATEGORY_ID}`);
			$("#detail-category-path").text(
				`Hierarchy Path: ${flatMatch?.PATH || category.CATEGORY_NAME}`,
			);
			$("#detail-category-name")
				.val(category.CATEGORY_NAME || "")
				.prop("disabled", !state.canEditCategory);

			const excludeIds = collectSubtreeIds(
				state.treeNodes,
				state.categoryId,
			);
			await initParentCategorySelect2({
				selector: "#detail-category-parent",
				flatCategories: state.flatCategories,
				excludeIds,
				selectedValue: category.PARENT_ID
					? String(category.PARENT_ID)
					: "",
				allowRoot,
			});
			$("#detail-category-parent").prop("disabled", !state.canEditCategory);

			const displayedOwners =
				Array.isArray(category.OWNERS) && category.OWNERS.length > 0
					? category.OWNERS
					: !allowRoot && Array.isArray(flatMatch?.EFFECTIVE_OWNERS)
						? flatMatch.EFFECTIVE_OWNERS
						: [];
			await initCategoryOwnersSelect2({
				selector: "#detail-category-owners",
				selectedValues: displayedOwners,
				disabled: !allowRoot,
			});

			$("#btn-save-category-info").toggleClass(
				"hidden",
				!state.canEditCategory,
			);
			$("#btn-open-create-attribute")
				.toggleClass("hidden", !state.canEditCategory)
				.prop("disabled", !state.canEditCategory);
			attributesTable.setCanEdit(state.canEditCategory);
			await loadAttributes();
		} else {
			if (!allowRoot && !allowSub) {
				showErrorMessage("คุณไม่มีสิทธิ์สร้างหมวดหมู่สินค้า");
				window.location.href = `${getAppEnv()}/Categories`;
				return;
			}
			state.canEditCategory = true;

			$("#detail-category-title").text(
				allowRoot ? "New Category" : "New Sub-Category",
			);
			$("#detail-category-id-badge").text("ID: NEW");
			$("#detail-category-path").text(
				"Save this category first to configure dynamic attributes.",
			);
			$("#btn-open-create-attribute").prop("disabled", true);

			await initParentCategorySelect2({
				selector: "#detail-category-parent",
				flatCategories: state.flatCategories,
				excludeIds: [],
				selectedValue: "",
				allowRoot,
			});
			await initCategoryOwnersSelect2({
				selector: "#detail-category-owners",
				selectedValues: allowRoot ? ["ALL"] : [],
				disabled: !allowRoot,
			});
			attributesTable.setCanEdit(true);
			await attributesTable.render([]);
		}
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(
			extractApiError(error, "Failed to load category detail"),
		);
	} finally {
		showLoader({ show: false });
	}
}

async function handleSaveCategoryInfo() {
	if (!state.canEditCategory) {
		showErrorMessage("คุณไม่มีสิทธิ์แก้ไขหมวดหมู่สินค้านี้");
		return;
	}
	formRemoveError("#form-category-detail");
	if (!requiredForm($("#form-category-detail"))) return;

	const allowRoot = can("category:write_root");
	const name = ($("#detail-category-name").val() || "").trim();
	const parentVal = $("#detail-category-parent").val();
	if (!allowRoot && !parentVal) {
		showErrorMessage(
			"กรุณาเลือก Parent Category (สิทธิ์ของคุณสร้างได้เฉพาะหมวดย่อย)",
		);
		return;
	}

	const payload = {
		CATEGORY_NAME: name,
		PARENT_ID: parentVal ? Number(parentVal) : null,
	};
	if (allowRoot) {
		const ownersVal = $("#detail-category-owners").val();
		payload.OWNERS =
			Array.isArray(ownersVal) && ownersVal.length > 0 ? ownersVal : null;
	}

	showLoader({ show: true });
	try {
		if (state.categoryId) {
			await updateCategory(state.categoryId, payload);
			showMessage("Category updated successfully", "success");
			await loadPageData();
		} else {
			const created = await createCategory(payload);
			showMessage("Category created successfully", "success");
			const appEnv = getAppEnv();
			window.location.href = `${appEnv}/Categories/detail/${encodeURIComponent(created.CATEGORY_ID)}`;
		}
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to save category"));
	} finally {
		showLoader({ show: false });
	}
}

function bindEvents() {
	$(document)
		.off("click.cat-detail", "#btn-save-category-info")
		.on("click.cat-detail", "#btn-save-category-info", () =>
			handleSaveCategoryInfo(),
		);

	$(document)
		.off("change.cat-detail", "#toggle-show-inherited")
		.on("change.cat-detail", "#toggle-show-inherited", () =>
			loadAttributes(),
		);

	$(document)
		.off("click.cat-detail", "#btn-open-create-attribute")
		.on("click.cat-detail", "#btn-open-create-attribute", () => {
			if (!state.categoryId) {
				showErrorMessage("Please save the category first");
				return;
			}
			modalAttribute.openCreate();
		});
}

$(async () => {
	await window.appReady;
	state.ownerCodes =
		scopeOf("category:read") === "ALL"
			? null
			: await getCurrentUserOrgCodes();

	const rawId = ($("#category-id").val() || "").trim();
	state.categoryId = rawId ? Number(rawId) : null;

	attributesTable.init({
		onEdit: (attr) => modalAttribute.openEdit(attr),
		onOverride: (attr) => modalAttribute.openCreate(attr),
		onDelete: async (attrId, attrName) => {
			const confirmed = await showConfirm({
				title: "Delete Attribute?",
				text: `Remove dynamic attribute "${attrName}" from this category?`,
			});
			if (!confirmed?.isConfirmed && confirmed !== true) return;

			showLoader({ show: true });
			try {
				await deleteCategoryAttribute(attrId);
				showMessage("Attribute deleted", "success");
				await loadAttributes();
			} catch (error) {
				showErrorMessage(
					extractApiError(error, "Failed to delete attribute"),
				);
			} finally {
				showLoader({ show: false });
			}
		},
	});

	modalAttribute.init({
		categoryId: state.categoryId,
		registeredFunctions: [],
		onSaved: () => loadAttributes(),
	});

	bindEvents();
	await loadPageData();
});
