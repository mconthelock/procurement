/**
 * Phase 9B: Budget Ledger — PR / PO / GR / INV Transactions (/budget/transactions)
 */
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2, syncSelect2Value } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getCategories, getTransactions } from "../services/budgetApi.js";
import { sum, monthLabel } from "../utils/fiscalCalendar.js";
import { formatTHB, formatTHBCompact, formatAmount, statusBadge } from "../utils/formatters.js";

let dt = null;
const state = {
	org: null,
	allowed: false,
	initializedLookups: false,
};

async function initLookups() {
	if (state.initializedLookups) return;
	const cats = await getCategories();
	const $cat = $("#tx-f-category").empty().append(new Option("All Categories", ""));
	cats
		.filter((c) => c.isLeaf)
		.sort((a, b) => a.code.localeCompare(b.code))
		.forEach((c) => $cat.append(new Option(`${c.code} — ${c.name}`, c.id)));

	const $cc = $("#tx-f-cc").empty().append(new Option("All Cost Centers", ""));
	(state.org?.costCenters || []).forEach((c) => $cc.append(new Option(`${c.id} · ${c.name}`, c.id)));
	await initSelect2("#tx-f-fy, #tx-f-month, #tx-f-category, #tx-f-cc");
	state.initializedLookups = true;
}

function updateStats(rows) {
	const commit = sum(rows.filter((r) => r.txType === "COMMITMENT").map((r) => r.amountThb));
	const actual = sum(rows.filter((r) => r.txType === "ACTUAL").map((r) => r.amountThb));
	const warns = rows.filter((r) => r.ytdWarning).length;

	$("#tx-stat-commit").text(formatTHBCompact(commit)).attr("title", formatTHB(commit));
	$("#tx-stat-actual").text(formatTHBCompact(actual)).attr("title", formatTHB(actual));
	$("#tx-stat-warn").text(warns);
	$("#tx-table-count").text(rows.length);
}

async function renderTable(rows) {
	if (dt) {
		dt.destroy();
		$("#tx-table tbody").empty();
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: rows,
		pageLength: 20,
		order: [[1, "desc"]],
		columns: [
			{
				data: "refDocNo",
				render: (no, __, row) => `
					<div class="flex items-center gap-1.5">
						<span class="badge badge-sm badge-ghost font-mono font-bold">${escapeHtml(row.refDocType)}</span>
						<span class="font-mono font-bold text-primary">${escapeHtml(no)}</span>
					</div>
				`,
			},
			{
				data: "date",
				render: (d, __, row) => `
					<div class="font-mono text-xs text-primary">${escapeHtml(d)}</div>
					<div class="text-xs text-mute font-mono">M${row.fiscalMonth} (${monthLabel(row.fiscalMonth)})</div>
				`,
			},
			{
				data: "categoryCode",
				render: (code, __, row) => `
					<div class="font-mono text-xs font-bold text-primary">${escapeHtml(code)}</div>
					<div class="text-xs text-mute">${escapeHtml(row.categoryName || "")}</div>
				`,
			},
			{
				data: "ownerCostCenterId",
				render: (cc) => `<span class="font-mono text-xs font-semibold text-secondary">${escapeHtml(cc)}</span>`,
			},
			{
				data: "consumerCostCenterId",
				render: (cc, __, row) => {
					if (row.isSharedPool) {
						return `<div class="flex flex-col items-start gap-0.5">
							<span class="badge badge-sm badge-accent font-mono font-bold">${escapeHtml(cc)}</span>
							<span class="text-xs text-mute font-mono">Shared Pool</span>
						</div>`;
					}
					return `<span class="font-mono text-xs text-primary">${escapeHtml(cc)}</span>`;
				},
			},
			{
				data: "amountOrig",
				className: "text-right font-mono text-xs",
				render: (amt, __, row) => {
					if (row.currency === "THB") return `<span class="text-mute">THB</span>`;
					return `<div>${escapeHtml(row.currency)} ${formatAmount(amt, 2)}</div>
						<div class="text-xs text-mute">@ ${row.fxRate}</div>`;
				},
			},
			{
				data: "amountThb",
				className: "text-right font-mono font-bold text-primary",
				render: (v) => formatTHB(v, { digit: 0 }),
			},
			{
				data: "txType",
				className: "text-center",
				render: (t) => statusBadge(t),
			},
			{
				data: "ytdWarning",
				className: "text-center",
				render: (warn) =>
					warn
						? `<span class="badge badge-sm badge-error font-mono font-bold">OVER YTD</span>`
						: `<span class="badge badge-sm badge-ghost font-mono text-mute">OK</span>`,
			},
		],
	};

	dt = await createTable("#tx-table", opt);
}

async function loadTransactions() {
	if (!state.allowed) return;
	try {
		await initLookups();
		const rows = await getTransactions({
			fiscalYear: Number($("#tx-f-fy").val()) || 2026,
			fiscalMonth: $("#tx-f-month").val() ? Number($("#tx-f-month").val()) : undefined,
			categoryId: $("#tx-f-category").val() || undefined,
			costCenterId: $("#tx-f-cc").val() || undefined,
			sharedPoolOnly: $("#tx-f-pool-only").is(":checked") || undefined,
			warningOnly: $("#tx-f-warn-only").is(":checked") || undefined,
		});
		updateStats(rows);
		await renderTable(rows);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

$(async function () {
	$(document).on(
		"change",
		"#tx-f-fy, #tx-f-month, #tx-f-category, #tx-f-cc, #tx-f-pool-only, #tx-f-warn-only",
		loadTransactions,
	);
	$(document).on("click", "#tx-f-reset", () => {
		syncSelect2Value("#tx-f-fy", "2026");
		syncSelect2Value("#tx-f-month", "");
		syncSelect2Value("#tx-f-category", "");
		syncSelect2Value("#tx-f-cc", "");
		$("#tx-f-pool-only, #tx-f-warn-only").prop("checked", false);
		loadTransactions();
	});

	await initBudgetShell({
		onRoleChange: async ({ org, allowed }) => {
			state.org = org;
			state.allowed = allowed;
			await loadTransactions();
		},
	});
});
