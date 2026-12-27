/**
 * Phase 2: Category Tree Manager (/budget/categories)
 */
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { initSelect2, syncSelect2Value } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getCategories, saveCategory } from "../services/budgetApi.js";
import { can } from "../utils/roleGuard.js";
import { buildCategoryTree, filterCategoryTree, renderCategoryTree } from "./tree.js";
import { openCategoryModal, bindCategoryModalEvents } from "./modal.js";

let state = {
	user: null,
	org: null,
	allowed: false,
	flat: [],
	expandedIds: new Set(),
	initializedExpand: false,
};

function updateHeaderRoleUi(user) {
	const canMain = can(user, "manageMainTypes");
	$("#cat-add-main-btn").toggleClass("hidden", !canMain);

	const hints = {
		DEPT: `DEPT Self-Service (${user.deptId})`,
		ACCOUNTING: "Accounting: Main Types, SHARED_DEF & SHARED_POOL",
		ADMIN: "Admin: Full Tree Management",
	};
	$("#cat-role-hint").text(hints[user.role] || user.role);
}

function updateStats(flat) {
	const active = flat.filter((c) => c.isActive);
	const mainCount = active.filter((c) => c.isMainType).length;
	const leafCount = active.filter((c) => c.isLeaf).length;
	const glCount = active.filter((c) => c.isLeaf && c.glAccountCode).length;

	$("#cat-stat-total").text(flat.length);
	$("#cat-stat-main").text(mainCount);
	$("#cat-stat-leaf").text(leafCount);
	$("#cat-stat-gl").text(`${glCount} / ${leafCount}`);
}

function renderTree() {
	const roots = buildCategoryTree(state.flat);
	const search = $("#cat-search").val() || "";
	const scope = $("#cat-scope-filter").val() || "ALL";
	const filtered = filterCategoryTree(roots, { search, scope });

	$("#cat-tree-container").html(
		renderCategoryTree({
			roots: filtered.roots,
			expandedIds: state.expandedIds,
			matchedIds: filtered.matchedIds,
			isFiltered: filtered.isFiltered,
			user: state.user,
			org: state.org,
		}),
	);
}

async function loadCategories(expandNodeId = null) {
	if (!state.allowed) return;
	const includeInactive = $("#cat-show-inactive").is(":checked");
	try {
		const list = await getCategories({ includeInactive });
		state.flat = list;
		if (!state.initializedExpand) {
			// Default: expand root 2-char Main Types on first load
			list.filter((c) => c.isMainType).forEach((c) => state.expandedIds.add(c.id));
			state.initializedExpand = true;
		}
		if (expandNodeId) state.expandedIds.add(expandNodeId);
		updateStats(list);
		renderTree();
	} catch (err) {
		showErrorMessage(err.message);
	}
}

function bindEvents() {
	bindCategoryModalEvents();

	$(document).on("input", "#cat-search", renderTree);
	$(document).on("change", "#cat-scope-filter", renderTree);
	$(document).on("change", "#cat-show-inactive", () => loadCategories());

	$(document).on("click", "#cat-filter-reset", () => {
		$("#cat-search").val("");
		syncSelect2Value("#cat-scope-filter", "ALL");
		if ($("#cat-show-inactive").is(":checked")) {
			$("#cat-show-inactive").prop("checked", false);
			loadCategories();
		} else {
			renderTree();
		}
	});

	$(document).on("click", "#cat-expand-all", () => {
		state.flat.forEach((c) => state.expandedIds.add(c.id));
		renderTree();
	});

	$(document).on("click", "#cat-collapse-all", () => {
		state.expandedIds.clear();
		renderTree();
	});

	$(document).on("click", ".cat-toggle-btn", function () {
		const id = $(this).data("id");
		if (state.expandedIds.has(id)) state.expandedIds.delete(id);
		else state.expandedIds.add(id);
		renderTree();
	});

	$(document).on("click", "#cat-add-main-btn", () => {
		openCategoryModal({
			mode: "create-main",
			user: state.user,
			org: state.org,
			onSaved: () => loadCategories(),
		});
	});

	$(document).on("click", ".cat-add-child-btn", function () {
		const parent = state.flat.find((c) => c.id === $(this).data("id"));
		if (!parent) return;
		openCategoryModal({
			mode: "create-child",
			parent,
			user: state.user,
			org: state.org,
			onSaved: (pid) => loadCategories(pid),
		});
	});

	$(document).on("click", ".cat-edit-btn", function () {
		const node = state.flat.find((c) => c.id === $(this).data("id"));
		if (!node) return;
		const parent = node.parentId ? state.flat.find((c) => c.id === node.parentId) : null;
		openCategoryModal({
			mode: "edit",
			node,
			parent,
			user: state.user,
			org: state.org,
			onSaved: () => loadCategories(),
		});
	});

	$(document).on("click", ".cat-toggle-active-btn", async function () {
		const node = state.flat.find((c) => c.id === $(this).data("id"));
		if (!node) return;
		const nextActive = !node.isActive;
		const ok = await showConfirm({
			title: nextActive ? "Reactivate Category?" : "Deactivate Category?",
			message: `${nextActive ? "Restore" : "Deactivate"} "${node.code} ${node.name}"?`,
			acceptText: nextActive ? "Reactivate" : "Deactivate",
			cancelText: "Cancel",
		});
		if (!ok) return;
		try {
			await saveCategory({ id: node.id, isActive: nextActive });
			showMessage(nextActive ? "Category reactivated." : "Category deactivated.", "success");
			await loadCategories();
		} catch (err) {
			showErrorMessage(err.message);
		}
	});
}

$(async function () {
	await initSelect2("#cat-scope-filter");
	bindEvents();
	await initBudgetShell({
		onRoleChange: async ({ user, org, allowed }) => {
			state.user = user;
			state.org = org;
			state.allowed = allowed;
			updateHeaderRoleUi(user);
			await loadCategories();
		},
	});
});
