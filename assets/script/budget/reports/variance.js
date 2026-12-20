/**
 * Phase 10 Report 2: Variance Analysis Report (/budget/reports/variance)
 * Side-by-side Snapshot comparison (OB vs MYR vs FYR vs Actual) with THB & % diff.
 */
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initBudgetShell } from "../shell.js";
import { getReportVariance } from "../services/budgetApi.js";
import { syncReportFilterBar, getReportFilterParams, exportReportToExcel } from "../components/reportFilterBar.js";
import { formatTHB, variancePct, varianceCell, pendingTag } from "../utils/formatters.js";

let dt = null;
let lastResp = null;
let state = { allowed: false };

function cycleAmountCell(val, pendingVal) {
	const main = val !== null && val !== undefined ? formatTHB(val, { digit: 0 }) : `<span class="text-mute">—</span>`;
	if (pendingVal !== null && pendingVal !== undefined) {
		return `<div>${main}</div><div class="mt-0.5 text-xs">${formatTHB(pendingVal, { digit: 0 })} ${pendingTag()}</div>`;
	}
	return main;
}

async function renderTable(resp) {
	$("#var-row-count").text(resp.rows.length);

	if (dt) {
		dt.destroy();
		$("#var-table tbody").empty();
	}

	dt = await createTable("#var-table", {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: resp.rows,
		pageLength: 20,
		columns: [
			{
				data: "costCenterId",
				render: (id, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(id)}</div>
					<div class="text-xs text-mute">${escapeHtml(row.costCenterName || "")}</div>`,
			},
			{
				data: "categoryCode",
				render: (code, __, row) => `
					<div class="font-mono text-xs font-bold text-primary">${escapeHtml(code)} — <span class="font-sans">${escapeHtml(row.categoryName || "")}</span></div>
					<div class="text-xs text-mute font-mono">GL: ${escapeHtml(row.glAccountCode || "Unmapped")}</div>`,
			},
			{ data: "OB", className: "text-right font-mono", render: (v, __, r) => cycleAmountCell(v, r.pending?.OB) },
			{ data: "MYR", className: "text-right font-mono", render: (v, __, r) => cycleAmountCell(v, r.pending?.MYR) },
			{
				data: null,
				className: "text-right",
				render: (_, __, r) => {
					const myr = r.MYR ?? r.pending?.MYR;
					if (r.OB == null || myr == null) return `<span class="text-mute font-mono">—</span>`;
					return varianceCell(myr - r.OB, variancePct(myr, r.OB));
				},
			},
			{ data: "FYR", className: "text-right font-mono", render: (v, __, r) => cycleAmountCell(v, r.pending?.FYR) },
			{
				data: null,
				className: "text-right",
				render: (_, __, r) => {
					const fyr = r.FYR ?? r.pending?.FYR;
					const base = r.MYR ?? r.OB;
					if (base == null || fyr == null) return `<span class="text-mute font-mono">—</span>`;
					return varianceCell(fyr - base, variancePct(fyr, base));
				},
			},
			{ data: "actual", className: "text-right font-mono font-bold text-primary", render: (v) => formatTHB(v, { digit: 0 }) },
			{
				data: null,
				className: "text-right",
				render: (_, __, r) => {
					const latest = r.FYR ?? r.MYR ?? r.OB;
					if (latest == null) return `<span class="text-mute font-mono">—</span>`;
					return varianceCell(r.actual - latest, variancePct(r.actual, latest));
				},
			},
		],
	});
}

async function loadReport(params = getReportFilterParams()) {
	if (!state.allowed) return;
	try {
		lastResp = await getReportVariance(params);
		await renderTable(lastResp);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleExport() {
	if (!lastResp) return;
	const headers = ["Cost Center", "Category", "GL", "OB", "MYR", "FYR", "FYR (Pending)", "Actual", "Actual vs Latest"];
	const rows = lastResp.rows.map((r) => {
		const latest = r.FYR ?? r.MYR ?? r.OB ?? 0;
		return [
			r.costCenterId,
			`${r.categoryCode} ${r.categoryName}`,
			r.glAccountCode || "",
			r.OB ?? "",
			r.MYR ?? "",
			r.FYR ?? "",
			r.pending?.FYR ?? "",
			r.actual,
			r.actual - latest,
		];
	});
	await exportReportToExcel({
		filename: `Variance_Analysis_FY${lastResp.fiscalYear}`,
		sheetName: "Variance",
		headers,
		rows,
	});
}

$(async function () {
	await initBudgetShell({
		onRoleChange: async ({ user, org, allowed }) => {
			state.allowed = allowed;
			if (!allowed) return;
			await syncReportFilterBar({ user, org, onChange: loadReport, onExport: handleExport });
			await loadReport();
		},
	});
});
