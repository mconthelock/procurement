import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { tableOpt } from "../utils.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { can } from "../service/permission.js";
import { getAppBaseUrl } from "./shared.js";
import {
	getPurchaserMappings,
	savePurchaserMapping,
	deletePurchaserMapping,
} from "../service/purchaser-map.js";

let tableInstance = null;
let mappingsCache = [];

function escapeHtml(val) {
	return String(val ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function formatMoney(val) {
	return Number(val ?? 0).toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

async function loadMappings() {
	showLoader({ show: true });
	try {
		const params = {
			costCenterId: $("#filter-cost-center").val()?.trim() || "",
			purchaserEmpno: $("#filter-purchaser-empno").val()?.trim() || "",
			includeInactive: $("#filter-include-inactive").is(":checked") ? "true" : "",
		};
		const res = await getPurchaserMappings(params);
		mappingsCache = Array.isArray(res) ? res : res?.data ?? [];
		$("#map-count-badge").text(mappingsCache.length);
		renderTable(mappingsCache);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load purchaser mappings");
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
				data: "COST_CENTER_ID",
				className: "font-mono font-bold",
				render: (v) =>
					v === "*"
						? '<span class="badge badge-sm badge-warning font-mono">* (DEFAULT)</span>'
						: escapeHtml(v),
			},
			{
				data: "STEP_ORDER",
				className: "text-center font-mono font-bold",
			},
			{
				data: "APPROVER_TYPE",
				render: (v) =>
					`<span class="badge badge-sm badge-outline font-mono">${escapeHtml(v || "EMPNO")}</span>`,
			},
			{
				data: null,
				className: "font-mono text-sm",
				render: (_d, _t, row) => {
					const type = row.APPROVER_TYPE || "EMPNO";
					if (type === "ORG_TREE_MGR") {
						return `OrgTree Mgr (POS: ${escapeHtml(row.APPROVER_POS_NO)})`;
					}
					if (type === "ORG_POS") {
						return `ORG: ${escapeHtml(row.APPROVER_ORG_ID)} / POS: ${escapeHtml(row.APPROVER_POS_NO)}`;
					}
					return `EMP: ${escapeHtml(row.PURCHASER_EMPNO)}`;
				},
			},
			{
				data: null,
				className: "text-right font-mono text-xs",
				render: (_d, _t, row) => {
					const min = formatMoney(row.MIN_AMOUNT_THB ?? 0);
					const max =
						row.MAX_AMOUNT_THB !== null && row.MAX_AMOUNT_THB !== undefined
							? formatMoney(row.MAX_AMOUNT_THB)
							: "∞";
					return `${min} – ${max}`;
				},
			},
			{
				data: "ROLE_LABEL",
				render: (v) => escapeHtml(v || "-"),
			},
			{
				data: "APPROVAL_MODE",
				render: (v) =>
					`<span class="badge badge-sm badge-ghost font-mono">${escapeHtml(v)}</span>`,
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
						<button type="button" class="btn btn-sm btn-outline border-base-300 btn-edit-map" data-id="${row.ID}" title="Edit">
							<span class="material-symbols-outlined text-[16px]">edit</span>
						</button>
						<button type="button" class="btn btn-sm btn-outline border-error text-error btn-delete-map" data-id="${row.ID}" title="Delete">
							<span class="material-symbols-outlined text-[16px]">delete</span>
						</button>
					</div>`,
			},
		],
	};

	tableInstance = createTable("#purchaser-map-table", opt);
}

function toggleApproverTypeFields() {
	const type = $("#map-approver-type").val();
	if (type === "EMPNO") {
		$("#map-group-empno").removeClass("hidden");
		$("#map-group-org-pos").addClass("hidden");
	} else if (type === "ORG_TREE_MGR") {
		$("#map-group-empno").addClass("hidden");
		$("#map-group-org-pos").removeClass("hidden");
		$("#map-field-org-id").addClass("hidden");
	} else {
		$("#map-group-empno").addClass("hidden");
		$("#map-group-org-pos").removeClass("hidden");
		$("#map-field-org-id").removeClass("hidden");
	}
}

async function openModal(item = null) {
	$("#purchaser-map-form")[0].reset();
	$("#map-id").val(item ? item.ID : "");
	$("#purchaser-map-modal-title").text(
		item ? `Edit Purchaser Mapping #${item.ID}` : "Add Purchaser Mapping",
	);

	if (item) {
		$("#map-cost-center").val(item.COST_CENTER_ID ?? "");
		$("#map-step-order").val(item.STEP_ORDER ?? 1);
		syncSelect2Value("#map-approver-type", item.APPROVER_TYPE || "EMPNO");
		$("#map-purchaser-empno").val(item.PURCHASER_EMPNO ?? "");
		$("#map-org-id").val(item.APPROVER_ORG_ID ?? "");
		$("#map-pos-no").val(item.APPROVER_POS_NO ?? "");
		$("#map-min-amount").val(item.MIN_AMOUNT_THB ?? 0);
		$("#map-max-amount").val(item.MAX_AMOUNT_THB ?? "");
		$("#map-role-label").val(item.ROLE_LABEL ?? "");
		syncSelect2Value("#map-approval-mode", item.APPROVAL_MODE || "ANY_IN_GROUP");
		$("#map-is-primary").prop("checked", Boolean(item.IS_PRIMARY));
		$("#map-is-active").prop("checked", Boolean(item.IS_ACTIVE));
	} else {
		syncSelect2Value("#map-approver-type", "EMPNO");
		syncSelect2Value("#map-approval-mode", "ANY_IN_GROUP");
		$("#map-min-amount").val(0);
		$("#map-is-primary").prop("checked", true);
		$("#map-is-active").prop("checked", true);
	}

	toggleApproverTypeFields();
	document.getElementById("purchaser-map-modal")?.showModal();
	await initSelect2("#map-approver-type, #map-approval-mode");
}

function closeModal() {
	document.getElementById("purchaser-map-modal")?.close();
}

async function handleSaveMapping(e) {
	e.preventDefault();
	const id = $("#map-id").val() ? Number($("#map-id").val()) : null;
	const approverType = $("#map-approver-type").val();
	const maxVal = $("#map-max-amount").val();

	const payload = {
		COST_CENTER_ID: $("#map-cost-center").val().trim(),
		APPROVER_TYPE: approverType,
		PURCHASER_EMPNO:
			approverType === "EMPNO" ? $("#map-purchaser-empno").val().trim() : null,
		APPROVER_ORG_ID:
			approverType === "ORG_POS" ? $("#map-org-id").val().trim() : null,
		APPROVER_POS_NO:
			approverType === "ORG_POS" || approverType === "ORG_TREE_MGR"
				? $("#map-pos-no").val().trim()
				: null,
		STEP_ORDER: Number($("#map-step-order").val() || 1),
		MIN_AMOUNT_THB: Number($("#map-min-amount").val() || 0),
		MAX_AMOUNT_THB: maxVal !== "" ? Number(maxVal) : null,
		ROLE_LABEL: $("#map-role-label").val().trim() || null,
		APPROVAL_MODE: $("#map-approval-mode").val(),
		IS_PRIMARY: $("#map-is-primary").is(":checked"),
		IS_ACTIVE: $("#map-is-active").is(":checked"),
	};

	showLoader({ show: true });
	try {
		await savePurchaserMapping(payload, id);
		closeModal();
		showMessage(id ? "Updated purchaser mapping" : "Created purchaser mapping");
		await loadMappings();
	} catch (err) {
		showErrorMessage(err?.message || "Failed to save purchaser mapping");
	} finally {
		showLoader({ show: false });
	}
}

$(async function () {
	if (window.appReady) {
		await window.appReady;
	}
	if (!can("pr:assign_purchaser")) {
		showErrorMessage("เฉพาะ Admin / PAD เท่านั้นที่สามารถจัดการ Purchaser Map ได้");
		window.location.href = `${getAppBaseUrl()}/PurchaseReq`;
		return;
	}
	loadMappings();

	$(document).on("click", "#btn-search-map, #btn-refresh-map", loadMappings);
	$(document).on("change", "#filter-include-inactive", loadMappings);
	$(document).on("click", "#btn-reset-map", () => {
		$("#filter-cost-center").val("");
		$("#filter-purchaser-empno").val("");
		$("#filter-include-inactive").prop("checked", false);
		loadMappings();
	});

	$(document).on("click", "#btn-add-map", () => openModal(null));
	$(document).on("click", "#btn-close-map-modal, #btn-cancel-map-modal", closeModal);
	$(document).on("change", "#map-approver-type", toggleApproverTypeFields);
	$(document).on("submit", "#purchaser-map-form", handleSaveMapping);

	$(document).on("click", ".btn-edit-map", function () {
		const id = Number($(this).data("id"));
		const item = mappingsCache.find((m) => Number(m.ID) === id);
		if (item) openModal(item);
	});

	$(document).on("click", ".btn-delete-map", async function () {
		const id = Number($(this).data("id"));
		const confirmed = await showConfirm("Delete this purchaser mapping?");
		if (!confirmed) return;
		showLoader({ show: true });
		try {
			await deletePurchaserMapping(id);
			showMessage("Deleted purchaser mapping");
			await loadMappings();
		} catch (err) {
			showErrorMessage(err?.message || "Failed to delete mapping");
		} finally {
			showLoader({ show: false });
		}
	});
});
