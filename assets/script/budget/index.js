/**
 * Phase 1: Budget Dashboard (/budget)
 * - KPI Summary Row (Total Budget YTD & Annual, Commitment, Actual, Available, % Utilization)
 * - Monthly Budget vs. Commitment vs. Actual Chart (ApexCharts, Apr–Mar, Monthly & Cumulative YTD)
 * - YTD Over-Budget Warning Card (Soft Control)
 * - Active Open Cycle Banner
 * - Role-based scoping via Mock Role Switcher
 */
import { ChartManager } from "@amec/webasset/apexCharts";
import { showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml } from "../utils.js";
import { initSelect2 } from "../select2.js";
import { initBudgetShell } from "./shell.js";
import { getDashboard } from "./services/budgetApi.js";
import { FISCAL_MONTHS, fiscalYearLabel, monthLabel } from "./utils/fiscalCalendar.js";
import {
	CYCLE_META,
	formatTHB,
	formatTHBCompact,
	formatPercent,
	scopeBadge,
} from "./utils/formatters.js";

const chartManager = new ChartManager();
let lastData = null;
let chartMode = "monthly";

function cumulative(arr = []) {
	let acc = 0;
	return arr.map((v) => (acc += Number(v) || 0));
}

function renderCycleBanner(cycle) {
	const $banner = $("#dash-cycle-banner");
	if (!cycle) {
		$banner.addClass("hidden").removeClass("flex");
		return;
	}
	const meta = CYCLE_META[cycle.cycleType]?.label || cycle.cycleType;
	const lockDesc =
		cycle.cycleType === "OB"
			? "เปิดให้จัดทำแผนงบประมาณครบทั้ง 5 ปี (Y0–Y4) และ Payment Plan"
			: `เปิดให้ทบทวนแผนเฉพาะปี Y0 เท่านั้น • Lock เดือน M1–M${cycle.lockedUntilMonth} (${monthLabel(1)}–${monthLabel(cycle.lockedUntilMonth)}) เป็นยอด Actual`;

	$("#dash-cycle-title").text(`${cycle.cycleType} · ${fiscalYearLabel(cycle.fiscalYear)} — ${meta}`);
	$("#dash-cycle-window").text(
		cycle.windowStart && cycle.windowEnd ? `Window: ${cycle.windowStart} → ${cycle.windowEnd}` : "",
	);
	$("#dash-cycle-desc").text(lockDesc);
	$banner.removeClass("hidden").addClass("flex");
}

function renderKpis(data) {
	const { kpi, asOfMonth, planCount, ytdWarnings } = data;
	const annualBase = kpi.annualBudget || 0;
	const commitPct = annualBase ? (kpi.commitment / annualBase) * 100 : 0;
	const actualPct = annualBase ? (kpi.actual / annualBase) * 100 : 0;

	$("#dash-as-of-badge").text(`AS OF: ${fiscalYearLabel(data.fiscalYear)} M${asOfMonth} (${monthLabel(asOfMonth)})`);

	$("#kpi-ytd-budget").text(formatTHBCompact(kpi.ytdBudget)).attr("title", formatTHB(kpi.ytdBudget));
	$("#kpi-annual-budget").text(formatTHBCompact(kpi.annualBudget)).attr("title", formatTHB(kpi.annualBudget));
	$("#kpi-plan-count").text(`${planCount} Plan${planCount === 1 ? "" : "s"}`);

	$("#kpi-commitment").text(formatTHBCompact(kpi.commitment)).attr("title", formatTHB(kpi.commitment));
	$("#kpi-commitment-pct").text(formatPercent(commitPct));

	$("#kpi-actual").text(formatTHBCompact(kpi.actual)).attr("title", formatTHB(kpi.actual));
	$("#kpi-actual-pct").text(formatPercent(actualPct));
	$("#kpi-as-of-month").text(`M1–M${asOfMonth}`);

	$("#kpi-available")
		.text(formatTHBCompact(kpi.available))
		.attr("title", formatTHB(kpi.available))
		.toggleClass("text-error", kpi.available < 0)
		.toggleClass("text-primary", kpi.available >= 0);
	$("#kpi-ytd-available")
		.text(formatTHBCompact(kpi.ytdAvailable))
		.attr("title", formatTHB(kpi.ytdAvailable))
		.toggleClass("text-error", kpi.ytdAvailable < 0)
		.toggleClass("text-primary", kpi.ytdAvailable >= 0);

	const util = Number(kpi.utilizationPct) || 0;
	$("#kpi-utilization").text(formatPercent(util));
	$("#kpi-util-progress")
		.val(Math.min(100, Math.max(0, util)))
		.removeClass("progress-primary progress-success progress-warning progress-error")
		.addClass(util > 100 ? "progress-error" : util >= 85 ? "progress-warning" : "progress-success");

	const $utilCard = $("#kpi-util-card").removeClass("border-t-warning border-t-error border-t-success");
	const $utilStatus = $("#kpi-util-status").removeClass("badge-success badge-warning badge-error");
	if (util > 100) {
		$utilCard.addClass("border-t-error");
		$utilStatus.addClass("badge-error").text("OVER YTD");
	} else if (util >= 85) {
		$utilCard.addClass("border-t-warning");
		$utilStatus.addClass("badge-warning").text("HIGH");
	} else {
		$utilCard.addClass("border-t-success");
		$utilStatus.addClass("badge-success").text("NORMAL");
	}

	const warnCount = ytdWarnings.length;
	$("#kpi-warning-count-mini")
		.text(`${warnCount} Alert${warnCount === 1 ? "" : "s"}`)
		.toggleClass("text-error", warnCount > 0)
		.toggleClass("text-success", warnCount === 0);
}

async function renderChart(data) {
	if (!data) return;
	const { budget, commitment, actual } = data.monthly;
	const isYtd = chartMode === "ytd";

	const series = isYtd
		? [
				{ name: "Cumulative Budget", data: cumulative(budget) },
				{ name: "Cumulative Commit + Actual", data: cumulative(commitment.map((c, i) => c + actual[i])) },
				{ name: "Cumulative Actual", data: cumulative(actual) },
			]
		: [
				{ name: "Budget", data: budget },
				{ name: "Commitment (PR/PO)", data: commitment },
				{ name: "Actual (GR/INV)", data: actual },
			];

	await chartManager.render({
		el: "#dash-monthly-chart",
		options: {
			chart: {
				type: isYtd ? "line" : "bar",
				height: 340,
				toolbar: { show: false },
				zoom: { enabled: false },
				fontFamily: "inherit",
			},
			series,
			colors: ["#1a1a1a", "#0038ff", "#00c25d"],
			plotOptions: {
				bar: {
					horizontal: false,
					columnWidth: "62%",
					borderRadius: 0,
					dataLabels: { total: { enabled: false } },
				},
			},
			stroke: isYtd ? { width: [3, 3, 2], curve: "straight" } : { show: true, width: 1, colors: ["transparent"] },
			markers: isYtd ? { size: 4 } : { size: 0 },
			xaxis: {
				categories: FISCAL_MONTHS,
				labels: { style: { fontSize: "12px", fontWeight: 600 } },
			},
			yaxis: {
				labels: {
					formatter: (val) => formatTHBCompact(val),
					style: { fontSize: "12px" },
				},
			},
			tooltip: {
				y: {
					formatter: (val) => formatTHB(val, { digit: 0 }),
				},
			},
			legend: {
				position: "top",
				horizontalAlign: "right",
				fontSize: "12px",
			},
			grid: {
				borderColor: "#e6e6e6",
				strokeDashArray: 3,
			},
		},
	});
}

function renderWarnings(warnings = []) {
	const $badge = $("#dash-warning-badge");
	const $tbody = $("#dash-warnings-tbody");

	$badge
		.text(`${warnings.length} Categor${warnings.length === 1 ? "y" : "ies"}`)
		.removeClass("badge-error badge-success")
		.addClass(warnings.length > 0 ? "badge-error" : "badge-success");

	if (!warnings.length) {
		$tbody.html(`
			<tr>
				<td colspan="6" class="py-8 text-center">
					<div class="inline-flex items-center gap-2 text-success font-semibold">
						<span class="material-symbols-outlined text-[20px]">check_circle</span>
						<span>No categories currently exceed their YTD cumulative budget.</span>
					</div>
				</td>
			</tr>
		`);
		return;
	}

	const rowsHtml = warnings
		.map((w) => {
			const used = w.commitment + w.actual;
			const pct = w.ytdBudget > 0 ? (used / w.ytdBudget) * 100 : null;
			return `
				<tr class="hover:bg-base-200/60 transition-colors">
					<td>
						<div class="font-mono font-bold text-primary">${escapeHtml(w.costCenterId)}</div>
						<div class="text-xs text-mute">${escapeHtml(w.costCenterName || "")}</div>
					</td>
					<td>
						<div class="flex flex-wrap items-center gap-1.5">
							<span class="font-mono font-semibold text-primary">${escapeHtml(w.categoryCode)}</span>
							<span>${escapeHtml(w.categoryName)}</span>
							${scopeBadge(w.scope)}
						</div>
					</td>
					<td class="text-right font-mono">${formatTHB(w.ytdBudget, { digit: 0 })}</td>
					<td class="text-right font-mono">
						<div>${formatTHB(used, { digit: 0 })}</div>
						<div class="text-xs text-mute">C: ${formatTHBCompact(w.commitment)} / A: ${formatTHBCompact(w.actual)}</div>
					</td>
					<td class="text-right font-mono font-bold text-error">+${formatTHB(w.overAmount, { digit: 0 })}</td>
					<td class="text-right font-mono font-bold text-error">${formatPercent(pct)}</td>
				</tr>
			`;
		})
		.join("");

	$tbody.html(rowsHtml);
}

async function loadDashboard({ allowed } = { allowed: true }) {
	if (!allowed) return;
	const fiscalYear = Number($("#dash-fy-select").val()) || 2026;
	try {
		const data = await getDashboard({ fiscalYear });
		lastData = data;
		renderCycleBanner(data.activeCycle);
		renderKpis(data);
		renderWarnings(data.ytdWarnings);
		await renderChart(data);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

$(async function () {
	await initSelect2("#dash-fy-select");
	$(document).on("change", "#dash-fy-select", () => loadDashboard({ allowed: true }));
	$(document).on("click", "#dash-refresh-btn", () => loadDashboard({ allowed: true }));
	$(document).on("click", ".dash-chart-mode", function () {
		chartMode = $(this).data("chart-mode");
		$(".dash-chart-mode")
			.removeClass("btn-primary")
			.addClass("btn-outline border-base-300");
		$(this)
			.removeClass("btn-outline border-base-300")
			.addClass("btn-primary");
		renderChart(lastData);
	});

	await initBudgetShell({
		onRoleChange: loadDashboard,
	});
});
