/**
 * Phase 10 Report 3: 5-Year Budget Plan Overview (/budget/reports/five-year)
 */
import "@amec/webasset/css/dataTable.min.css";
import { ChartManager } from "@amec/webasset/apexCharts";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2 } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getReportFiveYear } from "../services/budgetApi.js";
import { syncReportFilterBar, getReportFilterParams, exportReportToExcel } from "../components/reportFilterBar.js";
import { formatTHB, formatTHBCompact, pendingTag } from "../utils/formatters.js";

const chart = new ChartManager();
let dt = null;
let lastResp = null;
let state = { org: null, allowed: false };

function groupLabel(field, key) {
	if (field === "divisionId") return state.org?.divisions?.find((d) => d.id === key)?.name || key;
	if (field === "deptId") return state.org?.departments?.find((d) => d.id === key)?.name || key;
	return `Type ${key}`;
}

function aggregateRows(rows, field) {
	const map = new Map();
	rows.forEach((r) => {
		const k = `${r[field] || "OTHER"}|${r.pending ? "P" : "A"}`;
		const g = map.get(k) || {
			groupKey: r[field] || "OTHER",
			groupLabel: groupLabel(field, r[field] || "OTHER"),
			pending: Boolean(r.pending),
			Y0: 0, Y1: 0, Y2: 0, Y3: 0, Y4: 0,
		};
		g.Y0 += r.Y0 || 0;
		g.Y1 += r.Y1 || 0;
		g.Y2 += r.Y2 || 0;
		g.Y3 += r.Y3 || 0;
		g.Y4 += r.Y4 || 0;
		map.set(k, g);
	});
	return [...map.values()].map((g) => ({ ...g, total: g.Y0 + g.Y1 + g.Y2 + g.Y3 + g.Y4 }));
}

async function renderView(resp) {
	const field = $("#fy5-group-by").val() || "divisionId";
	const years = resp.years || [];
	years.forEach((y, i) => $(`#fy5-th-y${i}`).text(`${y.key} (FY${y.fiscalYear})`));

	const groups = aggregateRows(resp.rows, field);
	$("#fy5-row-count").text(groups.length);
	$("#fy5-chart-subtitle").text(`Base FY${resp.fiscalYear} • Grouped by ${field}`);

	const approvedSeries = groups
		.filter((g) => !g.pending)
		.map((g) => ({ name: g.groupLabel, data: [g.Y0, g.Y1, g.Y2, g.Y3, g.Y4] }));

	await chart.render({
		el: "#fy5-chart",
		options: {
			chart: { type: "bar", stacked: true, height: 300, toolbar: { show: false }, fontFamily: "inherit" },
			series: approvedSeries,
			colors: ["#1a1a1a", "#0038ff", "#00c25d", "#f3ba00", "#c40001", "#4d4d4d"],
			plotOptions: { bar: { columnWidth: "50%", borderRadius: 0, dataLabels: { total: { enabled: false } } } },
			xaxis: { categories: years.map((y) => `${y.key} (FY${y.fiscalYear})`) },
			yaxis: { labels: { formatter: (v) => formatTHBCompact(v) } },
			tooltip: { y: { formatter: (v) => formatTHB(v, { digit: 0 }) } },
			legend: { position: "top", horizontalAlign: "right" },
		},
	});

	if (dt) {
		dt.destroy();
		$("#fy5-table tbody").empty();
	}

	dt = await createTable("#fy5-table", {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: groups,
		pageLength: 20,
		columns: [
			{
				data: "groupLabel",
				render: (lbl, __, r) => `<span class="font-mono font-bold text-primary mr-1.5">${escapeHtml(r.groupKey)}</span>${escapeHtml(lbl)}`,
			},
			{
				data: "pending",
				render: (p) => (p ? pendingTag() : `<span class="badge badge-sm badge-success badge-outline font-mono">Approved</span>`),
			},
			{ data: "Y0", className: "text-right font-mono", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "Y1", className: "text-right font-mono", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "Y2", className: "text-right font-mono", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "Y3", className: "text-right font-mono", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "Y4", className: "text-right font-mono", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "total", className: "text-right font-mono font-bold text-primary", render: (v) => formatTHB(v, { digit: 0 }) },
		],
	});
}

async function loadReport(params = getReportFilterParams()) {
	if (!state.allowed) return;
	try {
		lastResp = await getReportFiveYear(params);
		await renderView(lastResp);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleExport() {
	if (!lastResp) return;
	const field = $("#fy5-group-by").val() || "divisionId";
	const groups = aggregateRows(lastResp.rows, field);
	await exportReportToExcel({
		filename: `Five_Year_Plan_FY${lastResp.fiscalYear}_${field}`,
		sheetName: "Five_Year_Plan",
		headers: ["Code", "Group", "Status", "Y0", "Y1", "Y2", "Y3", "Y4", "5-Year Total"],
		rows: groups.map((g) => [g.groupKey, g.groupLabel, g.pending ? "[Pending Approval]" : "Approved", g.Y0, g.Y1, g.Y2, g.Y3, g.Y4, g.total]),
	});
}

$(async function () {
	await initSelect2("#fy5-group-by", { width: "12rem" });
	$(document).on("change", "#fy5-group-by", () => {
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
