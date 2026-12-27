/**
 * Phase 10 Report 4: Cash Flow / Payment Plan Report (/budget/reports/cash-flow)
 * Restricted to ACCOUNTING, MANAGEMENT, ADMIN.
 */
import "@amec/webasset/css/dataTable.min.css";
import { ChartManager } from "@amec/webasset/apexCharts";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2 } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getReportCashFlow } from "../services/budgetApi.js";
import { syncReportFilterBar, getReportFilterParams, exportReportToExcel } from "../components/reportFilterBar.js";
import { FISCAL_MONTHS, sum } from "../utils/fiscalCalendar.js";
import { formatTHB, formatTHBCompact, formatAmount, pendingTag } from "../utils/formatters.js";

const chart = new ChartManager();
let dt = null;
let lastResp = null;
let state = { org: null, allowed: false };

function groupLabel(field, key) {
	if (field === "deptId") return state.org?.departments?.find((d) => d.id === key)?.name || key;
	return key || "Unmapped GL";
}

function buildMatrix(resp, field) {
	const fy = resp.fiscalYear;
	const map = new Map();
	const currentFyMonthly = Array(12).fill(0);
	const priorSpillMonthly = Array(12).fill(0);
	let nextFySpillTotal = 0;

	resp.rows.forEach((r) => {
		const isCurrentFy = r.paymentFiscalYear === fy;
		const isNextFy = r.paymentFiscalYear === fy + 1 && r.usageFiscalYear === fy;
		if (!isCurrentFy && !isNextFy) return;

		if (isCurrentFy && !r.pending) {
			if (r.spillover) priorSpillMonthly[r.paymentFiscalMonth - 1] += r.amount;
			else currentFyMonthly[r.paymentFiscalMonth - 1] += r.amount;
		}
		if (isNextFy && !r.pending) nextFySpillTotal += r.amount;

		const keyVal = r[field] || "UNMAPPED";
		const k = `${keyVal}|${r.pending ? "P" : "A"}`;
		const g = map.get(k) || {
			groupKey: keyVal,
			groupLabel: groupLabel(field, keyVal),
			pending: Boolean(r.pending),
			months: Array(12).fill(0),
			nextSpill: 0,
		};
		if (isCurrentFy) g.months[r.paymentFiscalMonth - 1] += r.amount;
		else if (isNextFy) g.nextSpill += r.amount;
		map.set(k, g);
	});

	const groups = [...map.values()].map((g) => ({ ...g, total: sum(g.months) + g.nextSpill }));
	return { groups, currentFyMonthly, priorSpillMonthly, nextFySpillTotal };
}

async function renderView(resp) {
	const field = $("#cf-group-by").val() || "deptId";
	const { groups, currentFyMonthly, priorSpillMonthly, nextFySpillTotal } = buildMatrix(resp, field);
	const totalOutflow = sum(currentFyMonthly) + sum(priorSpillMonthly);

	$("#cf-row-count").text(groups.length);
	$("#cf-summary-badge").text(
		`FY${resp.fiscalYear} Cash Outflow: ${formatTHBCompact(totalOutflow)} • +1Y Spillover: ${formatTHBCompact(nextFySpillTotal)}`,
	);

	await chart.render({
		el: "#cf-chart",
		options: {
			chart: { type: "bar", stacked: true, height: 300, toolbar: { show: false }, fontFamily: "inherit" },
			series: [
				{ name: `FY${resp.fiscalYear} Scheduled Outflow`, data: currentFyMonthly },
				{ name: `Prior-FY (${resp.fiscalYear - 1}) Spillover`, data: priorSpillMonthly },
			],
			colors: ["#1a1a1a", "#0038ff"],
			plotOptions: { bar: { columnWidth: "55%", borderRadius: 0, dataLabels: { total: { enabled: false } } } },
			xaxis: { categories: FISCAL_MONTHS },
			yaxis: { labels: { formatter: (v) => formatTHBCompact(v) } },
			tooltip: { y: { formatter: (v) => formatTHB(v, { digit: 0 }) } },
			legend: { position: "top", horizontalAlign: "right" },
		},
	});

	if (dt) {
		dt.destroy();
		$("#cf-table tbody").empty();
	}

	const monthCols = FISCAL_MONTHS.map((_, i) => ({
		data: null,
		className: "text-right font-mono text-xs",
		render: (__, ___, r) => (r.months[i] ? formatAmount(r.months[i]) : "—"),
	}));

	dt = await createTable("#cf-table", {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: groups,
		pageLength: 20,
		columns: [
			{
				data: "groupLabel",
				render: (lbl, __, r) => `
					<div class="font-semibold text-primary">${escapeHtml(lbl)} ${r.pending ? pendingTag() : ""}</div>
					<div class="text-xs font-mono text-mute">${escapeHtml(r.groupKey)}</div>`,
			},
			...monthCols,
			{ data: "nextSpill", className: "text-right font-mono text-xs text-info font-semibold", render: (v) => (v ? formatAmount(v) : "—") },
			{ data: "total", className: "text-right font-mono font-bold text-primary", render: (v) => formatTHB(v, { digit: 0 }) },
		],
	});
}

async function loadReport(params = getReportFilterParams()) {
	if (!state.allowed) return;
	try {
		lastResp = await getReportCashFlow(params);
		await renderView(lastResp);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleExport() {
	if (!lastResp) return;
	const field = $("#cf-group-by").val() || "deptId";
	const { groups } = buildMatrix(lastResp, field);
	await exportReportToExcel({
		filename: `Cash_Flow_Forecast_FY${lastResp.fiscalYear}_${field}`,
		sheetName: "Cash_Flow",
		headers: ["Code", "Group", "Status", ...FISCAL_MONTHS, "Next_FY_Spillover", "Total_THB"],
		rows: groups.map((g) => [g.groupKey, g.groupLabel, g.pending ? "[Pending Approval]" : "Approved", ...g.months, g.nextSpill, g.total]),
	});
}

$(async function () {
	await initSelect2("#cf-group-by", { width: "12rem" });
	$(document).on("change", "#cf-group-by", () => {
		if (lastResp) renderView(lastResp);
	});

	await initBudgetShell({
		onRoleChange: async ({ user, org, allowed }) => {
			state.org = org;
			state.allowed = allowed;
			if (!allowed) return;
			await syncReportFilterBar({ user, org, onChange: loadReport, onExport: handleExport });
			await loadReport();
		},
	});
});
