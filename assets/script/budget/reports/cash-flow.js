/**
 * Cash Flow / Payment Plan Report (/budget/reports/cash-flow)
 * Consumes `GET /budget/reports/cash-flow` (`monthlyForecast`, `byOrganization`, `byGlAccount`).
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

function buildViewModel(resp, field) {
	const fy = resp.fiscalYear;
	const currentFyMonthly = Array(12).fill(0);
	const nextFySpillMonthly = Array(12).fill(0);
	let nextFySpillTotal = 0;

	(resp.monthlyForecast || []).forEach((b) => {
		const idx = Number(b.paymentFiscalMonth) - 1;
		const amt = Number(b.approvedAmountThb) || 0;
		if (Number(b.paymentFiscalYear) === fy && idx >= 0 && idx < 12) {
			currentFyMonthly[idx] += amt;
		} else if (Number(b.paymentFiscalYear) > fy) {
			nextFySpillTotal += amt;
			if (idx >= 0 && idx < 12) nextFySpillMonthly[idx] += amt;
		}
	});

	const rawGroups =
		field === "glAccountCode"
			? (resp.byGlAccount || []).map((g) => ({
					groupKey: g.glAccountCode || "UNMAPPED",
					groupLabel: groupLabel(field, g.glAccountCode || "UNMAPPED"),
					pending: Boolean(g.isPendingApproval),
					total: Number(g.totalPaymentAmountThb) || 0,
				}))
			: (resp.byOrganization || []).map((g) => ({
					groupKey: g.deptId || g.costCenterId || "OTHER",
					groupLabel: groupLabel(field, g.deptId || g.costCenterId || "OTHER"),
					pending: Boolean(g.isPendingApproval),
					total: Number(g.totalPaymentAmountThb) || 0,
				}));

	// Merge rows sharing the same groupKey + pending flag
	const merged = new Map();
	rawGroups.forEach((g) => {
		const k = `${g.groupKey}|${g.pending ? "P" : "A"}`;
		const prev = merged.get(k);
		if (prev) {
			prev.total += g.total;
		} else {
			merged.set(k, { ...g, months: Array(12).fill(0), nextSpill: 0 });
		}
	});

	return {
		groups: [...merged.values()],
		currentFyMonthly,
		nextFySpillMonthly,
		nextFySpillTotal,
	};
}

async function renderView(resp) {
	const field = $("#cf-group-by").val() || "deptId";
	const { groups, currentFyMonthly, nextFySpillMonthly, nextFySpillTotal } = buildViewModel(resp, field);
	const totalOutflow = sum(currentFyMonthly);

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
				{ name: `Next-FY (${resp.fiscalYear + 1}) Spillover`, data: nextFySpillMonthly },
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
	const { groups } = buildViewModel(lastResp, field);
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
