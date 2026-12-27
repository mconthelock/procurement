/**
 * Phase 10 Report 1: Budget vs. Actual Report (/budget/reports/actual-vs-budget)
 */
import "@amec/webasset/css/dataTable.min.css";
import { ChartManager } from "@amec/webasset/apexCharts";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2 } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getReportActualVsBudget } from "../services/budgetApi.js";
import { syncReportFilterBar, getReportFilterParams, exportReportToExcel } from "../components/reportFilterBar.js";
import { FISCAL_MONTHS, sum, sumYtd, monthLabel } from "../utils/fiscalCalendar.js";
import { formatTHB, formatTHBCompact, formatPercent, cycleBadge, pendingTag } from "../utils/formatters.js";

const chart = new ChartManager();
let dt = null;
let lastResp = null;
let viewMode = "YTD";
let state = { allowed: false };

function sliceAmount(arr, asOfMonth) {
	if (viewMode === "ANNUAL") return sum(arr);
	if (viewMode === "MONTHLY") {
		const m = Number($("#avb-month-select").val()) || asOfMonth;
		return Number(arr?.[m - 1]) || 0;
	}
	return sumYtd(arr, asOfMonth);
}

async function renderChart(resp) {
	const b = Array(12).fill(0);
	const c = Array(12).fill(0);
	const a = Array(12).fill(0);
	resp.rows.forEach((r) => {
		for (let i = 0; i < 12; i++) {
			if (!r.pending) b[i] += r.budget[i] || 0;
			c[i] += r.commitment[i] || 0;
			a[i] += r.actual[i] || 0;
		}
	});
	$("#avb-chart-subtitle").text(
		`FY${resp.fiscalYear} • View: ${viewMode === "MONTHLY" ? `M${$("#avb-month-select").val()} ${monthLabel(Number($("#avb-month-select").val()))}` : viewMode}`,
	);
	await chart.render({
		el: "#avb-chart",
		options: {
			chart: { type: "bar", height: 300, toolbar: { show: false }, fontFamily: "inherit" },
			series: [
				{ name: "Budget (Approved)", data: b },
				{ name: "Commitment", data: c },
				{ name: "Actual", data: a },
			],
			colors: ["#1a1a1a", "#0038ff", "#00c25d"],
			plotOptions: { bar: { columnWidth: "60%", borderRadius: 0, dataLabels: { total: { enabled: false } } } },
			xaxis: { categories: FISCAL_MONTHS },
			yaxis: { labels: { formatter: (v) => formatTHBCompact(v) } },
			tooltip: { y: { formatter: (v) => formatTHB(v, { digit: 0 }) } },
			legend: { position: "top", horizontalAlign: "right" },
		},
	});
}

async function renderTable(resp) {
	const rows = resp.rows.map((r) => {
		const budget = sliceAmount(r.budget, resp.asOfMonth);
		const commitment = sliceAmount(r.commitment, resp.asOfMonth);
		const actual = sliceAmount(r.actual, resp.asOfMonth);
		const available = budget - commitment - actual;
		const usedPct = budget ? ((commitment + actual) / budget) * 100 : 0;
		return { ...r, budgetVal: budget, commitVal: commitment, actualVal: actual, availVal: available, usedPct };
	});

	const totB = sum(rows.filter((r) => !r.pending).map((r) => r.budgetVal));
	const totC = sum(rows.map((r) => r.commitVal));
	const totA = sum(rows.map((r) => r.actualVal));
	$("#avb-row-count").text(rows.length);
	$("#avb-totals-bar").text(
		`Approved Budget: ${formatTHBCompact(totB)} • Commit: ${formatTHBCompact(totC)} • Actual: ${formatTHBCompact(totA)}`,
	);

	if (dt) {
		dt.destroy();
		$("#avb-table tbody").empty();
	}

	dt = await createTable("#avb-table", {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: rows,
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
			{
				data: "pending",
				render: (pending, __, row) =>
					pending
						? `<div class="flex flex-wrap items-center gap-1">${cycleBadge(row.cycleType)} ${pendingTag()}</div>`
						: `<div class="flex flex-wrap items-center gap-1">${cycleBadge(row.cycleType)} <span class="badge badge-sm badge-success badge-outline font-mono">Approved</span></div>`,
			},
			{ data: "budgetVal", className: "text-right font-mono font-semibold", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "commitVal", className: "text-right font-mono text-info", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "actualVal", className: "text-right font-mono text-success", render: (v) => formatTHB(v, { digit: 0 }) },
			{
				data: "availVal",
				className: "text-right font-mono font-bold",
				render: (v) => `<span class="${v < 0 ? "text-error" : "text-primary"}">${formatTHB(v, { digit: 0 })}</span>`,
			},
			{
				data: "usedPct",
				className: "text-right font-mono font-bold",
				render: (v) => `<span class="${v > 100 ? "text-error" : "text-primary"}">${formatPercent(v)}</span>`,
			},
		],
	});
}

async function loadReport(params = getReportFilterParams()) {
	if (!state.allowed) return;
	try {
		lastResp = await getReportActualVsBudget(params);
		await renderChart(lastResp);
		await renderTable(lastResp);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleExport() {
	if (!lastResp) return;
	const headers = ["Cost Center", "Category", "GL", "Source", "Cycle", "Budget (THB)", "Commitment", "Actual", "Available", "% Used"];
	const rows = lastResp.rows.map((r) => {
		const b = sliceAmount(r.budget, lastResp.asOfMonth);
		const c = sliceAmount(r.commitment, lastResp.asOfMonth);
		const a = sliceAmount(r.actual, lastResp.asOfMonth);
		return [
			r.costCenterId,
			`${r.categoryCode} ${r.categoryName}`,
			r.glAccountCode || "",
			r.pending ? "[Pending Approval]" : "Approved",
			r.cycleType,
			b,
			c,
			a,
			b - c - a,
			b ? Number((((c + a) / b) * 100).toFixed(1)) : 0,
		];
	});
	await exportReportToExcel({
		filename: `Budget_vs_Actual_FY${lastResp.fiscalYear}_${viewMode}`,
		sheetName: "Actual_vs_Budget",
		headers,
		rows,
	});
}

$(async function () {
	await initSelect2("#avb-month-select", { width: "10rem" });
	$("#avb-month-select").next(".select2-container").addClass("hidden");

	$(document).on("click", ".avb-mode-btn", function () {
		viewMode = $(this).data("view-mode");
		$(".avb-mode-btn").removeClass("btn-primary").addClass("btn-outline border-base-300");
		$(this).removeClass("btn-outline border-base-300").addClass("btn-primary");
		const hideMonth = viewMode !== "MONTHLY";
		$("#avb-month-select").toggleClass("hidden", hideMonth);
		$("#avb-month-select").next(".select2-container").toggleClass("hidden", hideMonth);
		if (lastResp) {
			renderChart(lastResp);
			renderTable(lastResp);
		}
	});
	$(document).on("change", "#avb-month-select", () => {
		if (lastResp) {
			renderChart(lastResp);
			renderTable(lastResp);
		}
	});

	await initBudgetShell({
		onRoleChange: async ({ user, org, allowed }) => {
			state.allowed = allowed;
			if (!allowed) return;
			await syncReportFilterBar({ user, org, onChange: loadReport, onExport: handleExport });
			await loadReport();
		},
	});
});
