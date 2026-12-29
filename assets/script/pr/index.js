import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt } from "../utils.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import { getPurchaseRequisitions } from "../service/purchase-requisitions.js";
import {
	escapeHtml,
	formatMoney,
	getAppBaseUrl,
	renderApprovalGroupBadge,
	renderStatusBadge,
} from "./shared.js";

let tableInstance = null;
const userCtx = {
	empno: "",
	deptCode: "",
	divCode: "",
};

function isPrCreator(row) {
	if (!userCtx.empno) return false;
	const creator = String(
		row?.INPUTER_EMPNO || row?.REQUESTER_EMPNO || "",
	).trim();
	return creator === userCtx.empno;
}

async function loadPrList() {
	showLoader({ show: true });
	try {
		const readScope = scopeOf("pr:read");
		const params = {
			search: $("#filter-pr-search").val()?.trim() || "",
			status: $("#filter-pr-status").val() || "",
			approvalGroup: $("#filter-pr-group").val() || "",
			costCenterId: $("#filter-pr-cc").val()?.trim() || "",
		};
		if (readScope !== "ALL") {
			if (readScope === "DIV" && userCtx.divCode) {
				params.divId = userCtx.divCode;
			} else if (userCtx.deptCode) {
				params.costCenterId = userCtx.deptCode;
			}
		}
		const res = await getPurchaseRequisitions(params);
		const kpi = res?.kpi || {};
		const rows = Array.isArray(res?.items) ? res.items : [];

		$("#kpi-draft").text(kpi.DRAFT ?? 0);
		$("#kpi-pending").text(kpi.PENDING_APPROVAL ?? 0);
		$("#kpi-returned").text(kpi.RETURNED ?? 0);
		$("#kpi-approved").text(kpi.APPROVED ?? 0);
		$("#pr-count-badge").text(rows.length);

		renderTable(rows);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load purchase requisitions");
	} finally {
		showLoader({ show: false });
	}
}

function renderTable(rows) {
	if (tableInstance) {
		tableInstance.destroy();
		tableInstance = null;
	}

	const appBase = getAppBaseUrl();
	const opt = {
		...tableOpt,
		data: rows,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		columns: [
			{
				data: null,
				render: (_d, _t, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(row.PR_NO)}</div>
					<div class="text-xs font-mono text-mute">${escapeHtml(row.FORM_NO || "Not Submitted")}</div>`,
			},
			{
				data: null,
				render: (_d, _t, row) => {
					const expBadge = row.isQuotationExpired
						? ' <span class="badge badge-sm badge-error font-mono">QT EXPIRED</span>'
						: "";
					return `
						<div class="font-mono font-semibold text-primary">${escapeHtml(row.QUOTATION_NO)}${expBadge}</div>
						<div class="text-xs text-mute">${escapeHtml(row.VENDOR_CODE)} ${escapeHtml(row.VENDOR_NAME || "")}</div>`;
				},
			},
			{
				data: null,
				render: (_d, _t, row) => `
					<div class="font-mono text-primary">${escapeHtml(row.REQUESTER_EMPNO)}</div>
					<div class="text-xs font-mono text-mute">CC: ${escapeHtml(row.COST_CENTER_ID)}</div>`,
			},
			{
				data: null,
				className: "text-right font-mono",
				render: (_d, _t, row) => {
					const warnBadge = row.IS_OVER_BUDGET_WARN
						? '<div><span class="badge badge-sm badge-warning font-mono mt-1">OVER BUDGET</span></div>'
						: "";
					return `<div class="font-bold text-primary">${formatMoney(row.TOTAL_AMOUNT_THB)}</div>${warnBadge}`;
				},
			},
			{
				data: "CURRENT_APPROVAL_GROUP",
				render: (v) => renderApprovalGroupBadge(v),
			},
			{
				data: "STATUS",
				className: "text-center",
				render: (v) => renderStatusBadge(v),
			},
			{
				data: null,
				orderable: false,
				className: "text-center",
				render: (_d, _t, row) => {
					const canEdit =
						(row.STATUS === "DRAFT" || row.STATUS === "RETURNED") &&
						can("pr:write") &&
						isPrCreator(row);
					const editBtn = canEdit
						? `<a href="${appBase}/PurchaseReq/edit/${row.ID}" class="btn btn-sm btn-outline border-base-300" title="Edit">
								<span class="material-symbols-outlined text-[16px]">edit</span>
							</a>`
						: "";
					return `
						<div class="flex items-center justify-center gap-1">
							<a href="${appBase}/PurchaseReq/detail/${row.ID}" class="btn btn-sm btn-primary" title="View Detail">
								<span class="material-symbols-outlined text-[16px]">visibility</span>
							</a>
							${editBtn}
						</div>`;
				},
			},
		],
	};

	tableInstance = createTable("#pr-list-table", opt);
}

$(async function () {
	if (window.appReady) {
		await window.appReady;
	}
	try {
		const u = await currentUser();
		userCtx.empno = String(u?.empno || u?.info?.SEMPNO || "").trim();
		userCtx.deptCode = String(u?.info?.SDEPCODE || "").trim();
		userCtx.divCode = String(u?.info?.SDIVCODE || "").trim();
	} catch {
		// keep defaults
	}

	const readScope = scopeOf("pr:read");
	if (readScope !== "ALL" && readScope !== "DIV" && userCtx.deptCode) {
		$("#filter-pr-cc").val(userCtx.deptCode).prop("disabled", true);
	}

	await initSelect2("#filter-pr-status, #filter-pr-group");
	applyPagePolicy();
	loadPrList();

	$(document).on("click", "#btn-search-pr, #btn-refresh-pr", loadPrList);
	$(document).on("change", "#filter-pr-status, #filter-pr-group", loadPrList);
	$(document).on("click", "#btn-reset-pr", () => {
		$("#filter-pr-search").val("");
		syncSelect2Value("#filter-pr-status", "");
		syncSelect2Value("#filter-pr-group", "");
		if (readScope === "ALL" || readScope === "DIV") {
			$("#filter-pr-cc").val("");
		}
		loadPrList();
	});
});
