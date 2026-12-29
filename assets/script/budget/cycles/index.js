/**
 * Phase 4: Master Data — Budget Cycle & Annual Roll-over (/budget/cycles)
 * Restricted to ACCOUNTING and ADMIN roles.
 */
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initBudgetShell } from "../shell.js";
import { getCycles } from "../services/budgetApi.js";
import { fiscalYearLabel, monthLabel } from "../utils/fiscalCalendar.js";
import { cycleBadge, statusBadge, formatDateTime } from "../utils/formatters.js";
import { openCycleModal, bindCycleModalEvents } from "./modal-cycle.js";
import { openRolloverModal, bindRolloverModalEvents } from "./modal-rollover.js";

let dt = null;
let state = {
	allowed: false,
	cycles: [],
};

function lockedText(cycle) {
	if (cycle.cycleType === "OB" || !cycle.lockedUntilMonth) {
		return `<span class="text-mute font-mono">None (All Editable)</span>`;
	}
	return `<span class="font-mono font-semibold text-primary">M1–M${cycle.lockedUntilMonth}</span> <span class="text-xs text-mute">(${monthLabel(1)}–${monthLabel(cycle.lockedUntilMonth)})</span>`;
}

async function renderTable(cycles) {
	if (dt) {
		dt.destroy();
		$("#cyc-table tbody").empty();
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: cycles,
		ordering: false,
		pageLength: 15,
		columns: [
			{
				data: "fiscalYear",
				render: (fy) => `<span class="font-mono font-bold text-primary">${escapeHtml(fiscalYearLabel(fy, true))}</span>`,
			},
			{
				data: "cycleType",
				render: (type) => cycleBadge(type),
			},
			{
				data: "cycleType",
				render: (type) =>
					type === "OB"
						? `<span class="font-mono text-primary font-semibold">Y0 – Y4 (5 Years)</span>`
						: `<span class="font-mono text-secondary">Y0 Only (In-Year)</span>`,
			},
			{
				data: "lockedUntilMonth",
				render: (_, __, row) => lockedText(row),
			},
			{
				data: "windowStart",
				render: (_, __, row) =>
					row.windowStart && row.windowEnd
						? `<span class="font-mono text-xs">${escapeHtml(row.windowStart)} → ${escapeHtml(row.windowEnd)}</span>`
						: `<span class="text-mute">—</span>`,
			},
			{
				data: "status",
				className: "text-center",
				render: (st) => statusBadge(st),
			},
			{
				data: "updatedAt",
				render: (at, __, row) => `
					<div class="font-mono text-xs">${formatDateTime(at)}</div>
					<div class="text-xs text-mute">${escapeHtml(row.updatedBy || "")}</div>
				`,
			},
			{
				data: "id",
				className: "text-right",
				render: (id) => `
					<button type="button" class="cyc-edit-btn btn btn-sm btn-outline gap-1" data-id="${escapeHtml(id)}">
						<span class="material-symbols-outlined text-[16px]">tune</span>
						<span>Configure</span>
					</button>
				`,
			},
		],
	};

	dt = await createTable("#cyc-table", opt);
}

async function loadCycles() {
	if (!state.allowed) return;
	try {
		const cycles = await getCycles();
		state.cycles = cycles;
		const open = cycles.find((c) => c.status === "OPEN");
		$("#cyc-open-badge")
			.text(open ? `OPEN CYCLE: ${open.cycleType} FY${open.fiscalYear}` : "OPEN CYCLE: NONE")
			.toggleClass("badge-info", Boolean(open))
			.toggleClass("badge-neutral", !open);
		await renderTable(cycles);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

function bindEvents() {
	bindCycleModalEvents();
	bindRolloverModalEvents();

	$(document).on("click", "#cyc-new-btn", () => {
		const latestFy = Math.max(2026, ...state.cycles.map((c) => c.fiscalYear));
		openCycleModal({ defaultFy: latestFy, onSaved: loadCycles });
	});

	$(document).on("click", ".cyc-edit-btn", function () {
		const cycle = state.cycles.find((c) => c.id === $(this).data("id"));
		if (cycle) openCycleModal({ cycle, onSaved: loadCycles });
	});

	$(document).on("click", "#cyc-rollover-btn", () => {
		const latestObFy = Math.max(2026, ...state.cycles.filter((c) => c.cycleType === "OB").map((c) => c.fiscalYear));
		openRolloverModal({ defaultFy: latestObFy, cycles: state.cycles, onRolled: loadCycles });
	});
}

$(async function () {
	bindEvents();
	await initBudgetShell({
		onRoleChange: async ({ allowed }) => {
			state.allowed = allowed;
			await loadCycles();
		},
	});
});
