/**
 * Phase 3: Master Data — GL Account Mapping (/budget/gl-mapping)
 * Restricted to ACCOUNTING and ADMIN roles. Supports N:1 inline & bulk GL assignment.
 */
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { initBudgetShell } from "../shell.js";
import { getGlAccounts, getGlMappings, saveGlMapping } from "../services/budgetApi.js";
import {
	bindTableEvents,
	renderGlMappingTable,
	getSelectedCategoryIds,
	clearSelectedCategories,
} from "./table.js";

const state = {
	org: null,
	allowed: false,
	glAccounts: [],
	allLeaves: [],
	initializedFilters: false,
};

function populateOrgFilters(org) {
	const $div = $("#gl-filter-division").empty().append(new Option("All Divisions", ""));
	(org?.divisions || []).forEach((d) => $div.append(new Option(`${d.id} — ${d.name}`, d.id)));
	populateDeptFilter(org, "");
}

function populateDeptFilter(org, divisionId) {
	const $dept = $("#gl-filter-dept").empty().append(new Option("All Departments", ""));
	(org?.departments || [])
		.filter((d) => !divisionId || d.divisionId === divisionId)
		.forEach((d) => $dept.append(new Option(`${d.id} — ${d.name}`, d.id)));
}

function populateMainTypes(leaves) {
	const cur = $("#gl-filter-maintype").val() || "";
	const codes = [...new Set(leaves.map((l) => l.mainTypeCode))].sort();
	const $mt = $("#gl-filter-maintype").empty().append(new Option("All Types", ""));
	codes.forEach((c) => $mt.append(new Option(`Type ${c}`, c, false, c === cur)));
}

async function initBulkSelect(glAccounts) {
	destroySelect2("#gl-bulk-select");
	await setSelect2({
		id: "gl-bulk-select",
		data: glAccounts.map((g) => ({ id: g.code, text: `${g.code} — ${g.name}` })),
		placeholder: "Select GL Account for Bulk Assign...",
	});
}

function updateStats(leaves) {
	const mapped = leaves.filter((l) => Boolean(l.glAccountCode)).length;
	$("#gl-stat-total").text(leaves.length);
	$("#gl-stat-mapped").text(mapped);
	$("#gl-stat-unmapped").text(leaves.length - mapped);
}

function syncBulkBar(selectedIds = getSelectedCategoryIds()) {
	const count = selectedIds.length;
	$("#gl-selected-badge")
		.text(`${count} Selected`)
		.toggleClass("badge-primary", count > 0)
		.toggleClass("badge-neutral", count === 0);
	$("#gl-clear-selection").toggleClass("hidden", count === 0);
	$("#gl-bulk-assign-btn").prop("disabled", count === 0 || !$("#gl-bulk-select").val());
	$("#gl-bulk-unmap-btn").prop("disabled", count === 0);
}

async function loadData() {
	if (!state.allowed) return;
	try {
		if (!state.glAccounts.length) {
			state.glAccounts = await getGlAccounts();
			await initBulkSelect(state.glAccounts);
		}
		if (!state.initializedFilters) {
			populateOrgFilters(state.org);
			state.initializedFilters = true;
		}

		// Fetch full leaf list once for accurate coverage KPIs + main type options
		const allLeaves = await getGlMappings({ status: "ALL" });
		state.allLeaves = allLeaves;
		updateStats(allLeaves);
		populateMainTypes(allLeaves);

		const filtered = await getGlMappings({
			divisionId: $("#gl-filter-division").val() || undefined,
			deptId: $("#gl-filter-dept").val() || undefined,
			mainTypeCode: $("#gl-filter-maintype").val() || undefined,
			status: $("#gl-filter-status").val() || "ALL",
		});

		await renderGlMappingTable({
			rows: filtered,
			glAccounts: state.glAccounts,
			org: state.org,
		});
		syncBulkBar();
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleInlineSave(categoryId, glAccountCode) {
	try {
		await saveGlMapping({ categoryIds: [categoryId], glAccountCode });
		showMessage(
			glAccountCode ? `Mapped to GL ${glAccountCode}` : "Cleared GL mapping",
			"success",
		);
		await loadData();
	} catch (err) {
		showErrorMessage(err.message);
		await loadData();
	}
}

async function handleBulkSave(glAccountCode) {
	const categoryIds = getSelectedCategoryIds();
	if (!categoryIds.length) return;

	if (!glAccountCode) {
		const ok = await showConfirm({
			title: "Clear GL Mapping?",
			message: `Remove GL Account mapping from ${categoryIds.length} selected Leaf categories?`,
			acceptText: "Clear GL",
			cancelText: "Cancel",
		});
		if (!ok) return;
	}

	try {
		await saveGlMapping({ categoryIds, glAccountCode });
		showMessage(
			glAccountCode
				? `Assigned GL ${glAccountCode} to ${categoryIds.length} categories.`
				: `Cleared GL mapping for ${categoryIds.length} categories.`,
			"success",
		);
		clearSelectedCategories();
		await loadData();
	} catch (err) {
		showErrorMessage(err.message);
	}
}

function bindEvents() {
	bindTableEvents({
		onSelectionChange: (ids) => syncBulkBar(ids),
		onInlineSave: handleInlineSave,
	});

	$(document).on("change", "#gl-filter-division", function () {
		populateDeptFilter(state.org, $(this).val());
		loadData();
	});
	$(document).on("change", "#gl-filter-dept, #gl-filter-maintype, #gl-filter-status", () => loadData());
	$(document).on("click", "#gl-filter-reset", () => {
		$("#gl-filter-division").val("");
		populateDeptFilter(state.org, "");
		$("#gl-filter-maintype").val("");
		$("#gl-filter-status").val("ALL");
		loadData();
	});

	$(document).on("change", "#gl-bulk-select", () => syncBulkBar());
	$(document).on("click", "#gl-clear-selection", () => clearSelectedCategories());
	$(document).on("click", "#gl-bulk-assign-btn", () => {
		const code = $("#gl-bulk-select").val();
		if (!code) {
			showMessage("Please choose a GL Account first.", "warning");
			return;
		}
		handleBulkSave(code);
	});
	$(document).on("click", "#gl-bulk-unmap-btn", () => handleBulkSave(null));
}

$(async function () {
	bindEvents();
	await initBudgetShell({
		onRoleChange: async ({ org, allowed }) => {
			state.org = org;
			state.allowed = allowed;
			await loadData();
		},
	});
});
