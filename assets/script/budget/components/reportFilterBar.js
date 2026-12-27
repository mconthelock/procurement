/**
 * Reusable Report Filter Bar component for all 4 `/budget/reports/*` pages.
 * - Role-scoped Division / Dept / Cost Center filters + Main Type 2-char + GL Account
 * - `Include In Review` Toggle rendered ONLY for `ACCOUNTING` & `MANAGEMENT` roles (spec §7.1)
 * - Reusable Excel export helper (`exportReportToExcel`) via `exceljs` + `@amec/webasset/excel`
 */
import ExcelJS from "exceljs";
import { exportExcel } from "@amec/webasset/excel";
import { showMessage } from "@amec/webasset/utils";
import { getCategories, getGlAccounts } from "../services/budgetApi.js";
import { initSelect2, syncSelect2Value } from "../../select2.js";
import { can, isCompanyWide } from "../utils/roleGuard.js";

let bound = false;
let lookupsLoaded = false;
let currentUser = null;
let currentOrg = null;
let onChangeCb = null;
let onExportCb = null;

function syncModeBadge() {
	const allowPreview = can(currentUser, "previewInReview");
	const checked = allowPreview && $("#rpt-f-inreview").is(":checked");
	$("#rpt-mode-badge")
		.text(checked ? "APPROVED + IN REVIEW PREVIEW" : "APPROVED ONLY")
		.toggleClass("badge-warning", checked)
		.toggleClass("badge-success", !checked);
}

async function populateOrgFilters() {
	const user = currentUser;
	const org = currentOrg;
	const $div = $("#rpt-f-division").empty();

	if (isCompanyWide(user)) {
		$div.append(new Option("All Divisions", "")).prop("disabled", false);
		(org?.divisions || []).forEach((d) => $div.append(new Option(`${d.id} — ${d.name}`, d.id)));
	} else {
		const own = org?.divisions?.find((d) => d.id === user.divisionId);
		$div.append(new Option(own ? `${own.id} — ${own.name}` : user.divisionId, user.divisionId, true, true)).prop("disabled", true);
	}
	await initSelect2("#rpt-f-division");
	await syncDeptFilter();
	await syncCcFilter();
}

async function syncDeptFilter() {
	const user = currentUser;
	const org = currentOrg;
	const divId = $("#rpt-f-division").val();
	const $dept = $("#rpt-f-dept").empty();

	if (user.role === "DEPT") {
		const own = org?.departments?.find((d) => d.id === user.deptId);
		$dept.append(new Option(own ? `${own.id} — ${own.name}` : user.deptId, user.deptId, true, true)).prop("disabled", true);
	} else {
		$dept.append(new Option("All Departments", "")).prop("disabled", false);
		(org?.departments || [])
			.filter((d) => !divId || d.divisionId === divId)
			.forEach((d) => $dept.append(new Option(`${d.id} — ${d.name}`, d.id)));
	}
	await initSelect2("#rpt-f-dept");
}

async function syncCcFilter() {
	const org = currentOrg;
	const divId = $("#rpt-f-division").val();
	const deptId = $("#rpt-f-dept").val();
	const $cc = $("#rpt-f-cc").empty().append(new Option("All Cost Centers", ""));
	(org?.costCenters || [])
		.filter((c) => (!divId || c.divisionId === divId) && (!deptId || c.deptId === deptId))
		.forEach((c) => $cc.append(new Option(`${c.id} · ${c.name}`, c.id)));
	await initSelect2("#rpt-f-cc");
}

async function ensureLookups() {
	if (lookupsLoaded) return;
	const [cats, gls] = await Promise.all([getCategories(), getGlAccounts()]);
	const types = [...new Set(cats.map((c) => c.mainTypeCode))].sort();
	const $mt = $("#rpt-f-maintype").empty().append(new Option("All Types", ""));
	types.forEach((t) => {
		const root = cats.find((c) => c.isMainType && c.mainTypeCode === t);
		$mt.append(new Option(root ? `${t} — ${root.name}` : `Type ${t}`, t));
	});

	const $gl = $("#rpt-f-gl").empty().append(new Option("All GL Accounts", ""));
	gls.forEach((g) => $gl.append(new Option(`${g.code} — ${g.name}`, g.code)));
	await initSelect2("#rpt-f-fy, #rpt-f-maintype, #rpt-f-gl");
	lookupsLoaded = true;
}

export function getReportFilterParams() {
	const allowPreview = can(currentUser, "previewInReview");
	return {
		fiscalYear: Number($("#rpt-f-fy").val()) || 2026,
		divisionId: $("#rpt-f-division").val() || undefined,
		deptId: $("#rpt-f-dept").val() || undefined,
		costCenterId: $("#rpt-f-cc").val() || undefined,
		mainTypeCode: $("#rpt-f-maintype").val() || undefined,
		glAccountCode: $("#rpt-f-gl").val() || undefined,
		includeInReview: allowPreview && $("#rpt-f-inreview").is(":checked"),
	};
}

export async function syncReportFilterBar({ user, org, onChange, onExport }) {
	currentUser = user;
	currentOrg = org;
	onChangeCb = onChange;
	onExportCb = onExport;

	await ensureLookups();
	await populateOrgFilters();

	const allowPreview = can(user, "previewInReview");
	const $wrap = $("#rpt-inreview-wrap");
	if (allowPreview) {
		$wrap.removeClass("hidden").addClass("flex");
	} else {
		$("#rpt-f-inreview").prop("checked", false);
		$wrap.addClass("hidden").removeClass("flex");
	}
	syncModeBadge();

	if (!bound) {
		bound = true;
		$(document).on("change", "#rpt-f-division", async () => {
			await syncDeptFilter();
			await syncCcFilter();
			onChangeCb?.(getReportFilterParams());
		});
		$(document).on("change", "#rpt-f-dept", async () => {
			await syncCcFilter();
			onChangeCb?.(getReportFilterParams());
		});
		$(document).on("change", "#rpt-f-fy, #rpt-f-cc, #rpt-f-maintype, #rpt-f-gl", () => {
			onChangeCb?.(getReportFilterParams());
		});
		$(document).on("change", "#rpt-f-inreview", () => {
			syncModeBadge();
			onChangeCb?.(getReportFilterParams());
		});
		$(document).on("click", "#rpt-f-reset", async () => {
			syncSelect2Value("#rpt-f-fy", "2026");
			syncSelect2Value("#rpt-f-maintype", "");
			syncSelect2Value("#rpt-f-gl", "");
			$("#rpt-f-inreview").prop("checked", false);
			await populateOrgFilters();
			syncModeBadge();
			onChangeCb?.(getReportFilterParams());
		});
		$(document).on("click", "#rpt-export-btn", () => {
			onExportCb?.(getReportFilterParams());
		});
	}
}

/**
 * Reusable Excel export helper for all 4 report pages.
 * @param {{ filename:string, sheetName:string, headers:string[], rows:any[][] }} opt
 */
export async function exportReportToExcel({ filename, sheetName = "Report", headers = [], rows = [] }) {
	const wb = new ExcelJS.Workbook();
	const ws = wb.addWorksheet(sheetName);
	ws.addRow(headers);
	ws.getRow(1).eachCell((cell) => {
		cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
		cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF000000" } };
	});
	rows.forEach((r) => ws.addRow(r));
	ws.columns.forEach((col) => {
		col.width = 18;
	});
	await exportExcel(wb, filename);
	showMessage(`Exported ${filename}.xlsx`, "success");
}
