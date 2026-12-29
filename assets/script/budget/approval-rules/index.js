import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { tableOpt } from "../../utils.js";
import { initSelect2, syncSelect2Value } from "../../select2.js";
import { can, applyPagePolicy } from "../../service/permission.js";
import {
	getBudgetApprovalRules,
	saveBudgetApprovalRule,
	deleteBudgetApprovalRule,
	getBudgetMainTypes,
	getBudgetCategoryTree,
} from "../../service/budget-approval-rules.js";

let tableInstance = null;
let rulesCache = [];
let categoriesFlat = [];
let mainTypesCache = [];

function escapeHtml(val) {
	return String(val ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function formatMoney(val) {
	if (val === null || val === undefined || val === "") return "Unlimited";
	return Number(val).toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
}

function flattenCategoryTree(nodes = [], prefix = "") {
	const list = [];
	for (const node of nodes) {
		const label = prefix ? `${prefix} / ${node.CODE} - ${node.NAME_TH}` : `${node.CODE} - ${node.NAME_TH}`;
		list.push({
			ID: node.ID,
			CODE: node.CODE,
			NAME_TH: node.NAME_TH,
			MAIN_TYPE_CODE: node.MAIN_TYPE_CODE,
			label,
		});
		if (Array.isArray(node.children) && node.children.length > 0) {
			list.push(...flattenCategoryTree(node.children, `${node.CODE}`));
		}
	}
	return list;
}

async function loadDropdownData() {
	try {
		const [mainTypes, tree] = await Promise.all([
			getBudgetMainTypes().catch(() => []),
			getBudgetCategoryTree().catch(() => []),
		]);
		mainTypesCache = Array.isArray(mainTypes) ? mainTypes : mainTypes?.data ?? [];
		const treeNodes = Array.isArray(tree) ? tree : tree?.data ?? [];
		categoriesFlat = flattenCategoryTree(treeNodes);

		const mainOpts = mainTypesCache
			.map((m) => `<option value="${escapeHtml(m.CODE)}">${escapeHtml(m.CODE)} - ${escapeHtml(m.NAME_TH)}</option>`)
			.join("");
		$("#filter-main-type").html(`<option value="">All Main Types</option>${mainOpts}`);
		$("#rule-main-type").html(`<option value="">-- Select Main Type --</option>${mainOpts}`);

		const catOpts = categoriesFlat
			.map((c) => `<option value="${c.ID}">${escapeHtml(c.label)}</option>`)
			.join("");
		$("#filter-category").html(`<option value="">All Categories</option>${catOpts}`);
		$("#rule-category-id").html(`<option value="">-- Fallback by Main Type --</option>${catOpts}`);
		await initSelect2("#filter-main-type, #filter-category");
	} catch (err) {
		console.error("Failed to load budget dropdown data", err);
	}
}

async function loadRules() {
	showLoader({ show: true });
	try {
		const params = {
			mainTypeCode: $("#filter-main-type").val() || "",
			categoryId: $("#filter-category").val() || "",
			includeInactive: $("#filter-include-inactive").is(":checked") ? "true" : "",
		};
		const res = await getBudgetApprovalRules(params);
		rulesCache = Array.isArray(res) ? res : res?.data ?? [];
		$("#rules-count-badge").text(rulesCache.length);
		renderTable(rulesCache);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load budget approval rules");
	} finally {
		showLoader({ show: false });
	}
}

function renderTable(rows) {
	if (tableInstance) {
		tableInstance.destroy();
		tableInstance = null;
	}

	const opt = {
		...tableOpt,
		data: rows,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		columns: [
			{
				data: null,
				render: (_d, _t, row) => {
					if (row.BUDGET_CATEGORY_ID) {
						const cat = row.budgetCategory;
						return `<div class="font-semibold text-primary">${escapeHtml(cat ? `${cat.CODE} - ${cat.NAME_TH}` : `Category #${row.BUDGET_CATEGORY_ID}`)}</div>
							<div class="text-xs text-mute font-mono">CAT_ID: ${row.BUDGET_CATEGORY_ID}</div>`;
					}
					const mt = row.budgetMainType;
					return `<div class="font-semibold text-secondary">${escapeHtml(mt ? `${mt.CODE} - ${mt.NAME_TH}` : `Main Type ${row.MAIN_TYPE_CODE}`)}</div>
						<div class="text-xs text-mute font-mono">FALLBACK MAIN TYPE</div>`;
				},
			},
			{
				data: "STEP_ORDER",
				className: "text-center font-mono font-bold",
			},
			{
				data: "MIN_AMOUNT_THB",
				className: "text-right font-mono",
				render: (v) => formatMoney(v),
			},
			{
				data: "MAX_AMOUNT_THB",
				className: "text-right font-mono",
				render: (v) => (v === null || v === undefined ? '<span class="text-mute">Unlimited</span>' : formatMoney(v)),
			},
			{
				data: "APPROVER_TYPE",
				render: (v) =>
					`<span class="badge badge-sm badge-outline font-mono">${escapeHtml(v)}</span>`,
			},
			{
				data: null,
				className: "font-mono text-sm",
				render: (_d, _t, row) =>
					row.APPROVER_TYPE === "ORG_POS"
						? `ORG: ${escapeHtml(row.APPROVER_ORG_ID)} / POS: ${escapeHtml(row.APPROVER_POS_NO)}`
						: `EMP: ${escapeHtml(row.APPROVER_EMPNO)}`,
			},
			{
				data: "ROLE_LABEL",
				render: (v) => escapeHtml(v || "-"),
			},
			{
				data: "IS_ACTIVE",
				className: "text-center",
				render: (v) =>
					v
						? '<span class="badge badge-sm badge-success font-mono">ACTIVE</span>'
						: '<span class="badge badge-sm badge-ghost font-mono">INACTIVE</span>',
			},
			{
				data: null,
				orderable: false,
				className: "text-center",
				render: (_d, _t, row) => `
					<div class="flex items-center justify-center gap-1">
						<button type="button" class="btn btn-sm btn-outline border-base-300 btn-edit-rule" data-id="${row.ID}" title="Edit">
							<span class="material-symbols-outlined text-[16px]">edit</span>
						</button>
						<button type="button" class="btn btn-sm btn-outline border-error text-error btn-delete-rule" data-id="${row.ID}" title="Delete">
							<span class="material-symbols-outlined text-[16px]">delete</span>
						</button>
					</div>`,
			},
		],
	};

	tableInstance = createTable("#budget-approval-rules-table", opt);
}

function toggleApproverFields() {
	const type = $("#rule-approver-type").val();
	if (type === "EMPNO") {
		$("#group-org-pos").addClass("hidden");
		$("#group-empno").removeClass("hidden");
	} else {
		$("#group-org-pos").removeClass("hidden");
		$("#group-empno").addClass("hidden");
	}
}

async function openModal(rule = null) {
	$("#budget-rule-form")[0].reset();
	$("#rule-id").val(rule ? rule.ID : "");
	$("#budget-rule-modal-title").text(
		rule ? `Edit Budget Approval Rule #${rule.ID}` : "Add Budget Approval Rule",
	);

	if (rule) {
		syncSelect2Value("#rule-category-id", rule.BUDGET_CATEGORY_ID ?? "");
		syncSelect2Value("#rule-main-type", rule.MAIN_TYPE_CODE ?? "");
		$("#rule-step-order").val(rule.STEP_ORDER ?? 1);
		$("#rule-min-amount").val(rule.MIN_AMOUNT_THB ?? 0);
		$("#rule-max-amount").val(rule.MAX_AMOUNT_THB ?? "");
		syncSelect2Value("#rule-approver-type", rule.APPROVER_TYPE || "ORG_POS");
		$("#rule-role-label").val(rule.ROLE_LABEL ?? "");
		$("#rule-org-id").val(rule.APPROVER_ORG_ID ?? "");
		$("#rule-pos-no").val(rule.APPROVER_POS_NO ?? "");
		$("#rule-empno").val(rule.APPROVER_EMPNO ?? "");
		$("#rule-is-active").prop("checked", Boolean(rule.IS_ACTIVE));
	} else {
		syncSelect2Value("#rule-category-id", "");
		syncSelect2Value("#rule-main-type", "");
		syncSelect2Value("#rule-approver-type", "ORG_POS");
		$("#rule-is-active").prop("checked", true);
	}

	toggleApproverFields();
	document.getElementById("budget-rule-modal")?.showModal();
	await initSelect2("#rule-category-id, #rule-main-type, #rule-approver-type");
}

function closeModal() {
	document.getElementById("budget-rule-modal")?.close();
}

async function handleSaveRule(e) {
	e.preventDefault();
	const id = $("#rule-id").val() ? Number($("#rule-id").val()) : null;
	const categoryIdVal = $("#rule-category-id").val();
	const mainTypeVal = $("#rule-main-type").val();
	const maxAmountVal = $("#rule-max-amount").val();
	const approverType = $("#rule-approver-type").val();

	const payload = {
		BUDGET_CATEGORY_ID: categoryIdVal ? Number(categoryIdVal) : null,
		MAIN_TYPE_CODE: mainTypeVal || null,
		STEP_ORDER: Number($("#rule-step-order").val() || 1),
		MIN_AMOUNT_THB: Number($("#rule-min-amount").val() || 0),
		MAX_AMOUNT_THB: maxAmountVal !== "" ? Number(maxAmountVal) : null,
		APPROVER_TYPE: approverType,
		APPROVER_ORG_ID: approverType === "ORG_POS" ? $("#rule-org-id").val().trim() : null,
		APPROVER_POS_NO: approverType === "ORG_POS" ? $("#rule-pos-no").val().trim() : null,
		APPROVER_EMPNO: approverType === "EMPNO" ? $("#rule-empno").val().trim() : null,
		ROLE_LABEL: $("#rule-role-label").val().trim() || null,
		IS_ACTIVE: $("#rule-is-active").is(":checked"),
	};

	showLoader({ show: true });
	try {
		await saveBudgetApprovalRule(payload, id);
		closeModal();
		showMessage(id ? "Updated budget approval rule" : "Created budget approval rule");
		await loadRules();
	} catch (err) {
		showErrorMessage(err?.message || "Failed to save budget approval rule");
	} finally {
		showLoader({ show: false });
	}
}

$(async function () {
	if (window.appReady) {
		await window.appReady;
	}
	await loadDropdownData();
	await loadRules();
	applyPagePolicy();

	$(document).on("change", "#filter-main-type, #filter-category, #filter-include-inactive", loadRules);
	$(document).on("click", "#btn-refresh-rules", loadRules);
	$(document).on("click", "#btn-reset-filters", () => {
		syncSelect2Value("#filter-main-type", "");
		syncSelect2Value("#filter-category", "");
		$("#filter-include-inactive").prop("checked", false);
		loadRules();
	});

	$(document).on("click", "#btn-add-rule", () => {
		if (!can("budget:rule_manage")) return;
		openModal(null);
	});
	$(document).on("click", "#btn-close-rule-modal, #btn-cancel-rule-modal", closeModal);
	$(document).on("change", "#rule-approver-type", toggleApproverFields);
	$(document).on("submit", "#budget-rule-form", (e) => {
		if (!can("budget:rule_manage")) {
			e.preventDefault();
			return;
		}
		handleSaveRule(e);
	});

	$(document).on("click", ".btn-edit-rule", function () {
		if (!can("budget:rule_manage")) return;
		const id = Number($(this).data("id"));
		const rule = rulesCache.find((r) => Number(r.ID) === id);
		if (rule) openModal(rule);
	});

	$(document).on("click", ".btn-delete-rule", async function () {
		if (!can("budget:rule_manage")) return;
		const id = Number($(this).data("id"));
		const confirmed = await showConfirm("Delete this budget approval rule?");
		if (!confirmed) return;
		showLoader({ show: true });
		try {
			await deleteBudgetApprovalRule(id);
			showMessage("Deleted budget approval rule");
			await loadRules();
		} catch (err) {
			showErrorMessage(err?.message || "Failed to delete rule");
		} finally {
			showLoader({ show: false });
		}
	});
});
