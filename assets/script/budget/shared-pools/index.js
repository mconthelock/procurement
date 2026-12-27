/**
 * Phase 9A: Shared Pool Monitor (/budget/shared-pools)
 * Tracks company-wide Shared Pool balances & Consumer Breakdown by Division/Dept/Cost Center.
 */
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2 } from "../../select2.js";
import { initBudgetShell } from "../shell.js";
import { getSharedPools, getSharedPoolConsumers } from "../services/budgetApi.js";
import { sum } from "../utils/fiscalCalendar.js";
import { formatTHB, formatTHBCompact, formatPercent } from "../utils/formatters.js";

let dt = null;
const state = {
	org: null,
	allowed: false,
	pools: [],
};

const getDialog = () => document.getElementById("sp-consumers-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

function updateKpis(pools) {
	const budget = sum(pools.map((p) => p.budget));
	const commit = sum(pools.map((p) => p.commitment));
	const actual = sum(pools.map((p) => p.actual));
	const remaining = budget - commit - actual;
	const pct = budget ? ((commit + actual) / budget) * 100 : 0;

	$("#sp-kpi-budget").text(formatTHBCompact(budget)).attr("title", formatTHB(budget));
	$("#sp-kpi-count").text(pools.length);
	$("#sp-kpi-commit").text(formatTHBCompact(commit)).attr("title", formatTHB(commit));
	$("#sp-kpi-actual").text(formatTHBCompact(actual)).attr("title", formatTHB(actual));
	$("#sp-kpi-remaining")
		.text(formatTHBCompact(remaining))
		.attr("title", formatTHB(remaining))
		.toggleClass("text-error", remaining < 0)
		.toggleClass("text-primary", remaining >= 0);
	$("#sp-kpi-pct").text(formatPercent(pct));
}

async function renderTable(pools) {
	if (dt) {
		dt.destroy();
		$("#sp-table tbody").empty();
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: pools,
		pageLength: 15,
		ordering: false,
		columns: [
			{
				data: "categoryCode",
				render: (code, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(code)} — <span class="font-sans font-semibold">${escapeHtml(row.categoryName)}</span></div>
					<div class="text-xs text-mute font-mono">GL: ${escapeHtml(row.glAccountCode || "Unmapped")}</div>
				`,
			},
			{
				data: "poolOwnerCostCenterId",
				render: (ccId, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(ccId || "—")}</div>
					<div class="text-xs text-mute">${escapeHtml(row.poolOwnerName || "")}</div>
				`,
			},
			{ data: "budget", className: "text-right font-mono font-semibold", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "commitment", className: "text-right font-mono text-info", render: (v) => formatTHB(v, { digit: 0 }) },
			{ data: "actual", className: "text-right font-mono text-success", render: (v) => formatTHB(v, { digit: 0 }) },
			{
				data: "remaining",
				className: "text-right font-mono font-bold",
				render: (v) => `<span class="${v < 0 ? "text-error" : "text-primary"}">${formatTHB(v, { digit: 0 })}</span>`,
			},
			{
				data: "usedPct",
				render: (pct) => {
					const val = Math.min(100, Math.max(0, Number(pct) || 0));
					const cls = pct > 100 ? "progress-error" : pct >= 85 ? "progress-warning" : "progress-success";
					return `
						<div class="space-y-1">
							<div class="flex justify-between font-mono text-xs">
								<span class="${pct > 100 ? "text-error font-bold" : "text-primary"}">${formatPercent(pct)}</span>
							</div>
							<progress class="progress ${cls} w-full h-2" value="${val}" max="100"></progress>
						</div>
					`;
				},
			},
			{
				data: "categoryId",
				className: "text-right",
				render: (catId, __, row) => `
					<button type="button" class="sp-consumers-btn btn btn-sm btn-outline gap-1" data-cat-id="${escapeHtml(catId)}">
						<span class="material-symbols-outlined text-[16px]">group</span>
						<span>${row.consumerCount || 0} Consumer(s)</span>
					</button>
				`,
			},
		],
	};

	dt = await createTable("#sp-table", opt);
}

async function openConsumerModal(categoryId) {
	const pool = state.pools.find((p) => p.categoryId === categoryId);
	if (!pool) return;
	const fy = Number($("#sp-fy-select").val()) || 2026;

	$("#sp-cons-title").text(`Consumers — ${pool.categoryCode} ${pool.categoryName}`);
	$("#sp-cons-meta").html(`
		<div>
			<span class="text-xs text-mute uppercase font-bold">Pool Owner:</span>
			<strong class="font-mono text-primary ml-1">${escapeHtml(pool.poolOwnerCostCenterId)} (${escapeHtml(pool.poolOwnerName || "")})</strong>
		</div>
		<div class="font-mono text-xs">
			Budget: <strong class="text-primary">${formatTHB(pool.budget, { digit: 0 })}</strong> •
			Remaining: <strong class="${pool.remaining < 0 ? "text-error" : "text-success"}">${formatTHB(pool.remaining, { digit: 0 })}</strong>
		</div>
	`);
	$("#sp-cons-tbody").html(`<tr><td colspan="7" class="text-center py-6 text-mute">Loading consumers...</td></tr>`);
	getDialog()?.showModal();

	try {
		const consumers = await getSharedPoolConsumers(categoryId, { fiscalYear: fy });
		if (!consumers.length) {
			$("#sp-cons-tbody").html(`<tr><td colspan="7" class="text-center py-6 text-mute">No consumption recorded for FY${fy}.</td></tr>`);
			return;
		}
		const divName = (id) => state.org?.divisions?.find((d) => d.id === id)?.name || id || "—";
		const deptName = (id) => state.org?.departments?.find((d) => d.id === id)?.name || id || "—";

		const html = consumers
			.map((c) => {
				const total = c.commitment + c.actual;
				const share = pool.budget ? (total / pool.budget) * 100 : 0;
				return `
					<tr class="hover:bg-base-200/60">
						<td>
							<div class="font-semibold text-primary">${escapeHtml(deptName(c.deptId))}</div>
							<div class="text-xs text-mute">${escapeHtml(divName(c.divisionId))}</div>
						</td>
						<td>
							<div class="font-mono font-bold text-primary">${escapeHtml(c.costCenterId)}</div>
							<div class="text-xs text-mute">${escapeHtml(c.costCenterName || "")}</div>
						</td>
						<td class="text-right font-mono">${c.txCount}</td>
						<td class="text-right font-mono text-info">${formatTHB(c.commitment, { digit: 0 })}</td>
						<td class="text-right font-mono text-success">${formatTHB(c.actual, { digit: 0 })}</td>
						<td class="text-right font-mono font-bold text-primary">${formatTHB(total, { digit: 0 })}</td>
						<td class="text-right font-mono">${formatPercent(share)}</td>
					</tr>`;
			})
			.join("");
		$("#sp-cons-tbody").html(html);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function loadPools() {
	if (!state.allowed) return;
	const fiscalYear = Number($("#sp-fy-select").val()) || 2026;
	try {
		const pools = await getSharedPools({ fiscalYear });
		state.pools = pools;
		updateKpis(pools);
		await renderTable(pools);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

$(async function () {
	await initSelect2("#sp-fy-select");
	$(document).on("change", "#sp-fy-select", loadPools);
	$(document).on("click", ".sp-consumers-btn", function () {
		openConsumerModal($(this).data("cat-id"));
	});
	$(document).on("click", "#sp-cons-close, #sp-cons-ok", closeModal);

	await initBudgetShell({
		onRoleChange: async ({ org, allowed }) => {
			state.org = org;
			state.allowed = allowed;
			await loadPools();
		},
	});
});
