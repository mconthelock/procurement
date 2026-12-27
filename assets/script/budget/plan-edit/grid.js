/**
 * Interactive 5-Year Tree Grid & Expandable Payment Plan Sub-row renderer.
 * - Editable inputs ONLY on Leaf Nodes; parent & 2-char Main Type rows auto-rollup live.
 * - In MYR/FYR: Y0 months <= lockedUntilMonth render as locked grey Actual cells.
 * - Payment Plan Panel (Y0 & Y1 Leaf rows): Auto-Offset (+0/+1/+2/+3) with cross-FY spillover
 *   (Next FY Apr–Jun), Manual Override cell editor, and Reset to Auto button.
 */
import { escapeHtml } from "../../utils.js";
import { initSelect2 } from "../../select2.js";
import {
	FISCAL_MONTHS,
	PAYMENT_OFFSETS,
	sum,
	effectivePaymentPlan,
	monthLabel,
} from "../utils/fiscalCalendar.js";
import { formatAmount, formatTHB, scopeBadge } from "../utils/formatters.js";
import { flattenTreeOrder, computeRollup } from "./rollup.js";

/** Build the 15 payment slots for a given usage FY: current FY M1..M12 + Next FY M1..M3 (Apr–Jun spillover). */
function paymentSlots(usageFy) {
	const slots = [];
	for (let m = 1; m <= 12; m++) {
		slots.push({ fiscalYear: usageFy, fiscalMonth: m, label: monthLabel(m), spillover: false });
	}
	for (let m = 1; m <= 3; m++) {
		slots.push({ fiscalYear: usageFy + 1, fiscalMonth: m, label: `${monthLabel(m)} (+1Y)`, spillover: true });
	}
	return slots;
}

function renderPaymentSubrow({ cat, line, tab, baseFy, editable }) {
	const isY0 = tab === "Y0";
	const usageFy = isY0 ? baseFy : baseFy + 1;
	const usageMonths = isY0 ? line.y0 : line.y1;
	const usageTotal = sum(usageMonths);
	const canEditPay = editable && isY0; // Manual overrides persist on Y0; Y1 uses offset preview
	const overrides = isY0 ? line.paymentOverrides : null;
	const isOverride = Boolean(Array.isArray(overrides) && overrides.length);
	const rows = effectivePaymentPlan(usageFy, usageMonths, line.paymentOffset, overrides);
	const bySlot = new Map(rows.map((r) => [`${r.fiscalYear}-${r.fiscalMonth}`, r.amount]));
	const payTotal = sum(rows.map((r) => r.amount));
	const diff = payTotal - usageTotal;
	const slots = paymentSlots(usageFy);

	const offsetOptions = PAYMENT_OFFSETS.map(
		(o) => `<option value="${o}"${Number(line.paymentOffset) === o ? " selected" : ""}>+${o} Month${o === 1 ? "" : "s"} (${o * 30}d)</option>`,
	).join("");

	const cells = slots
		.map((s) => {
			const val = bySlot.get(`${s.fiscalYear}-${s.fiscalMonth}`) || 0;
			const spCls = s.spillover ? "bg-info/10" : "bg-base-100";
			if (!canEditPay) {
				return `<td class="text-right font-mono text-xs px-1.5 py-1.5 ${spCls}">${val ? formatAmount(val) : "—"}</td>`;
			}
			return `<td class="p-1 ${spCls}">
				<input type="number" min="0" step="100"
					class="pe-pay-input input input-sm h-7 px-1.5 text-right font-mono text-xs w-20 border-base-300 focus:border-accent"
					data-cat-id="${escapeHtml(cat.id)}"
					data-pay-fy="${s.fiscalYear}"
					data-pay-m="${s.fiscalMonth}"
					value="${val}" />
			</td>`;
		})
		.join("");

	const colSpan = isY0 ? 15 : 17;

	return `
		<tr class="pe-pay-row bg-base-200/80" data-pay-cat="${escapeHtml(cat.id)}">
			<td colspan="${colSpan}" class="p-3 border-l-4 border-l-info">
				<div class="space-y-2">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex flex-wrap items-center gap-2">
							<span class="material-symbols-outlined text-[18px] text-info">payments</span>
							<span class="text-xs font-bold uppercase tracking-wider text-primary">
								Payment Plan (Cash Outflow) — ${escapeHtml(cat.code)} ${escapeHtml(cat.name)}
							</span>
							${
								isOverride
									? `<span class="badge badge-sm badge-warning font-mono font-bold">MANUAL OVERRIDE</span>`
									: `<span class="badge badge-sm badge-info badge-outline font-mono">AUTO (+${line.paymentOffset}M)</span>`
							}
						</div>

						<div class="flex flex-wrap items-center gap-2">
							<label class="text-xs font-bold text-mute">Credit Term / Offset:</label>
							<select class="pe-offset-select select select-sm h-8 font-mono border-base-300"
								data-cat-id="${escapeHtml(cat.id)}" ${editable ? "" : "disabled"}>
								${offsetOptions}
							</select>
							${
								canEditPay && isOverride
									? `<button type="button" class="pe-pay-reset-btn btn btn-sm btn-outline h-8 min-h-0 gap-1" data-cat-id="${escapeHtml(cat.id)}">
										<span class="material-symbols-outlined text-[16px]">restart_alt</span>
										<span>Reset to Auto</span>
									</button>`
									: ""
							}
						</div>
					</div>

					<div class="overflow-x-auto border border-base-300 bg-base-100">
						<table class="table table-sm w-full border-collapse">
							<thead>
								<tr class="bg-secondary text-white text-xs font-mono">
									${slots.map((s) => `<th class="text-right px-1.5 py-1 whitespace-nowrap ${s.spillover ? "bg-info" : ""}">${escapeHtml(s.label)}</th>`).join("")}
									<th class="text-right px-2 py-1 bg-primary">Cash Total</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									${cells}
									<td class="text-right font-mono font-bold text-xs px-2 py-1.5 bg-base-200 whitespace-nowrap ${diff !== 0 ? "text-error" : "text-success"}"
										data-pay-total="${escapeHtml(cat.id)}">
										${formatAmount(payTotal)}
										${diff !== 0 ? `<div class="text-xs font-normal">Diff: ${diff > 0 ? "+" : ""}${formatAmount(diff)}</div>` : ""}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</td>
		</tr>
	`;
}

function renderMonthlyTable({ flatTree, lineMap, rollup, plan, actuals, tab, canEditTab, expandedPayIds }) {
	const isY0 = tab === "Y0";
	const lockedUntil = isY0 ? Number(plan.lockedUntilMonth) || 0 : 0;

	const monthHeaders = FISCAL_MONTHS.map((m, idx) => {
		const isLocked = idx + 1 <= lockedUntil;
		return `<th class="text-right font-mono whitespace-nowrap ${isLocked ? "bg-secondary" : ""}">
			${escapeHtml(m)}
			${isLocked ? `<span class="material-symbols-outlined text-[13px] align-middle ml-0.5" title="Locked Actual">lock</span>` : ""}
		</th>`;
	}).join("");

	const extraHeaders = isY0
		? `<th class="text-center whitespace-nowrap">Payment</th>`
		: `<th class="text-right whitespace-nowrap bg-secondary">Ref Total (Y2)</th>
		   <th class="text-right whitespace-nowrap bg-secondary">Diff</th>
		   <th class="text-center whitespace-nowrap">Payment</th>`;

	const bodyRows = flatTree
		.map((cat) => {
			const agg = rollup.byCategory.get(cat.id);
			const line = lineMap.get(cat.id);
			const isLeaf = Boolean(cat.isLeaf && line);
			const indentPx = cat.depth * 18;
			const arr = isY0 ? agg.y0 : agg.y1;
			const rowTotal = isY0 ? agg.y0Total : agg.y1Total;

			const rowCls = cat.isMainType
				? "bg-base-200 font-bold text-primary"
				: isLeaf
					? "bg-base-100 hover:bg-base-200/50"
					: "bg-base-200/50 font-semibold text-primary";

			const monthCells = arr
				.map((val, i) => {
					const m = i + 1;
					if (!isLeaf) {
						return `<td class="text-right font-mono text-xs px-2 py-2 whitespace-nowrap"
							data-rollup-cat="${escapeHtml(cat.id)}" data-rollup-col="${tab}-m${m}">${formatAmount(val)}</td>`;
					}
					if (m <= lockedUntil) {
						const actVal = Number(actuals?.[cat.id]?.[i] ?? val) || 0;
						return `<td class="text-right font-mono text-xs px-2 py-2 bg-base-200 text-mute whitespace-nowrap" title="Locked Actual (M${m})">
							${formatAmount(actVal)}
						</td>`;
					}
					if (!canEditTab) {
						return `<td class="text-right font-mono text-xs px-2 py-2 whitespace-nowrap">${formatAmount(val)}</td>`;
					}
					return `<td class="p-1">
						<input type="number" min="0" step="100"
							class="pe-cell-input input input-sm h-7 px-1.5 text-right font-mono text-xs w-24 border-base-300 focus:border-accent bg-base-100"
							data-cat-id="${escapeHtml(cat.id)}"
							data-horizon="${tab}"
							data-month="${m}"
							value="${val}" />
					</td>`;
				})
				.join("");

			let extraCells = "";
			if (!isY0) {
				const hasRef = isLeaf ? line.y1RefTotal !== null && line.y1RefTotal !== undefined : agg.hasY1Ref;
				const refVal = isLeaf ? Number(line.y1RefTotal) || 0 : agg.y1RefTotal;
				const diff = rowTotal - refVal;
				const diffCls = !hasRef || diff === 0 ? "text-mute" : diff > 0 ? "text-error" : "text-success";
				extraCells += `
					<td class="text-right font-mono text-xs px-2 py-2 bg-base-200/40 whitespace-nowrap">
						${hasRef ? formatAmount(refVal) : "—"}
					</td>
					<td class="text-right font-mono text-xs font-bold px-2 py-2 whitespace-nowrap ${diffCls}"
						data-rollup-cat="${escapeHtml(cat.id)}" data-rollup-col="Y1-diff">
						${hasRef ? `${diff > 0 ? "+" : ""}${formatAmount(diff)}` : "—"}
					</td>`;
			}

			if (isLeaf) {
				const isExp = expandedPayIds.has(cat.id);
				const hasOvr = isY0 && Array.isArray(line.paymentOverrides) && line.paymentOverrides.length > 0;
				extraCells += `<td class="text-center px-1.5 py-1 whitespace-nowrap">
					<button type="button" class="pe-pay-toggle btn btn-sm h-7 min-h-0 px-2 ${isExp ? "btn-info" : "btn-outline"} font-mono text-xs gap-1"
						data-cat-id="${escapeHtml(cat.id)}" title="Configure Payment Plan">
						<span>+${line.paymentOffset}M${hasOvr ? "*" : ""}</span>
						<span class="material-symbols-outlined text-[15px]">${isExp ? "expand_less" : "expand_more"}</span>
					</button>
				</td>`;
			} else {
				extraCells += `<td class="text-center text-xs text-mute">—</td>`;
			}

			const mainRow = `
				<tr class="${rowCls}" data-cat-row="${escapeHtml(cat.id)}">
					<td class="sticky left-0 z-10 min-w-[260px] max-w-[320px] border-r border-base-300 ${cat.isMainType ? "bg-base-200" : isLeaf ? "bg-base-100" : "bg-base-200/90"}">
						<div class="flex items-center gap-1.5" style="padding-left:${indentPx}px">
							${
								cat.isMainType
									? `<span class="badge badge-sm badge-primary font-mono font-bold">${escapeHtml(cat.mainTypeCode)}</span>`
									: `<span class="font-mono text-xs text-secondary">${escapeHtml(cat.code)}</span>`
							}
							<span class="truncate text-sm" title="${escapeHtml(cat.name)}">${escapeHtml(cat.name)}</span>
							${isLeaf ? `<span class="badge badge-sm badge-success badge-outline font-mono">Leaf</span>` : ""}
							${cat.scope === "SHARED_POOL" ? scopeBadge(cat.scope) : ""}
						</div>
					</td>
					${monthCells}
					<td class="text-right font-mono text-xs font-bold px-2 py-2 bg-base-200/70 whitespace-nowrap"
						data-rollup-cat="${escapeHtml(cat.id)}" data-rollup-col="${tab}-total">${formatAmount(rowTotal)}</td>
					${extraCells}
				</tr>
			`;

			const paySub =
				isLeaf && expandedPayIds.has(cat.id)
					? renderPaymentSubrow({ cat, line, tab, baseFy: plan.fiscalYear, editable: canEditTab })
					: "";

			return mainRow + paySub;
		})
		.join("");

	const grandArr = isY0 ? rollup.grand.y0 : rollup.grand.y1;
	const grandTotal = isY0 ? rollup.grand.y0Total : rollup.grand.y1Total;
	const grandCells = grandArr
		.map((v, i) => `<td class="text-right font-mono text-xs font-bold px-2 py-2 whitespace-nowrap" data-grand-col="${tab}-m${i + 1}">${formatAmount(v)}</td>`)
		.join("");

	let grandExtra = "";
	if (!isY0) {
		const diff = grandTotal - rollup.grand.y1RefTotal;
		grandExtra += `
			<td class="text-right font-mono text-xs px-2 py-2">${rollup.grand.hasY1Ref ? formatAmount(rollup.grand.y1RefTotal) : "—"}</td>
			<td class="text-right font-mono text-xs px-2 py-2" data-grand-col="Y1-diff">${rollup.grand.hasY1Ref ? `${diff > 0 ? "+" : ""}${formatAmount(diff)}` : "—"}</td>`;
	}
	grandExtra += `<td></td>`;

	return `
		<table class="table table-sm w-full border-collapse text-left">
			<thead>
				<tr class="bg-primary text-white text-xs uppercase tracking-wider">
					<th class="sticky left-0 z-20 bg-primary min-w-[260px] border-r border-white/20">Category (Leaf Input)</th>
					${monthHeaders}
					<th class="text-right whitespace-nowrap bg-neutral">Row Total</th>
					${extraHeaders}
				</tr>
			</thead>
			<tbody class="divide-y divide-base-200 text-sm">
				${bodyRows}
			</tbody>
			<tfoot>
				<tr class="bg-primary text-white font-bold">
					<td class="sticky left-0 z-10 bg-primary border-r border-white/20 uppercase text-xs tracking-wider">Grand Total (${tab})</td>
					${grandCells}
					<td class="text-right font-mono text-xs font-bold px-2 py-2 whitespace-nowrap bg-neutral" data-grand-col="${tab}-total">${formatAmount(grandTotal)}</td>
					${grandExtra}
				</tr>
			</tfoot>
		</table>
	`;
}

function renderAnnualTable({ flatTree, lineMap, rollup, plan, canEditTab }) {
	const fy = plan.fiscalYear;
	const bodyRows = flatTree
		.map((cat) => {
			const agg = rollup.byCategory.get(cat.id);
			const line = lineMap.get(cat.id);
			const isLeaf = Boolean(cat.isLeaf && line);
			const indentPx = cat.depth * 18;
			const subTotal = agg.y2 + agg.y3 + agg.y4;
			const rowCls = cat.isMainType
				? "bg-base-200 font-bold text-primary"
				: isLeaf
					? "bg-base-100 hover:bg-base-200/50"
					: "bg-base-200/50 font-semibold text-primary";

			const yearCell = (key, val) => {
				if (!isLeaf) {
					return `<td class="text-right font-mono text-sm px-3 py-2 whitespace-nowrap"
						data-rollup-cat="${escapeHtml(cat.id)}" data-rollup-col="${key}">${formatAmount(val)}</td>`;
				}
				if (!canEditTab) {
					return `<td class="text-right font-mono text-sm px-3 py-2 whitespace-nowrap">${formatAmount(val)}</td>`;
				}
				return `<td class="p-1.5 text-right">
					<input type="number" min="0" step="1000"
						class="pe-cell-input input input-sm h-8 px-2 text-right font-mono text-sm w-40 border-base-300 focus:border-accent bg-base-100"
						data-cat-id="${escapeHtml(cat.id)}"
						data-horizon="${key}"
						value="${val}" />
				</td>`;
			};

			return `
				<tr class="${rowCls}" data-cat-row="${escapeHtml(cat.id)}">
					<td class="min-w-[280px]">
						<div class="flex items-center gap-1.5" style="padding-left:${indentPx}px">
							${
								cat.isMainType
									? `<span class="badge badge-sm badge-primary font-mono font-bold">${escapeHtml(cat.mainTypeCode)}</span>`
									: `<span class="font-mono text-xs text-secondary">${escapeHtml(cat.code)}</span>`
							}
							<span class="text-sm">${escapeHtml(cat.name)}</span>
							${isLeaf ? `<span class="badge badge-sm badge-success badge-outline font-mono">Leaf</span>` : ""}
						</div>
					</td>
					${yearCell("Y2", agg.y2)}
					${yearCell("Y3", agg.y3)}
					${yearCell("Y4", agg.y4)}
					<td class="text-right font-mono text-sm font-bold px-3 py-2 bg-base-200/70 whitespace-nowrap"
						data-rollup-cat="${escapeHtml(cat.id)}" data-rollup-col="Y24-total">${formatAmount(subTotal)}</td>
				</tr>
			`;
		})
		.join("");

	const g = rollup.grand;
	return `
		<table class="table table-sm w-full border-collapse text-left">
			<thead>
				<tr class="bg-primary text-white text-xs uppercase tracking-wider">
					<th>Category (Leaf Input)</th>
					<th class="text-right font-mono">Y2 (FY${fy + 2})</th>
					<th class="text-right font-mono">Y3 (FY${fy + 3})</th>
					<th class="text-right font-mono">Y4 (FY${fy + 4})</th>
					<th class="text-right bg-neutral">Y2–Y4 Subtotal</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-base-200 text-sm">${bodyRows}</tbody>
			<tfoot>
				<tr class="bg-primary text-white font-bold">
					<td class="uppercase text-xs tracking-wider">Grand Total (Y2–Y4)</td>
					<td class="text-right font-mono text-sm px-3 py-2" data-grand-col="Y2">${formatAmount(g.y2)}</td>
					<td class="text-right font-mono text-sm px-3 py-2" data-grand-col="Y3">${formatAmount(g.y3)}</td>
					<td class="text-right font-mono text-sm px-3 py-2" data-grand-col="Y4">${formatAmount(g.y4)}</td>
					<td class="text-right font-mono text-sm px-3 py-2 bg-neutral" data-grand-col="Y24-total">${formatAmount(g.y2 + g.y3 + g.y4)}</td>
				</tr>
			</tfoot>
		</table>
	`;
}

/**
 * Full render of the active tab's Tree Grid.
 */
export function renderWorkspaceGrid({ plan, categories, actuals, tab, editable, editableYears, expandedPayIds }) {
	const flatTree = flattenTreeOrder(categories);
	const lineMap = new Map((plan.lines || []).map((l) => [l.categoryId, l]));
	const rollup = computeRollup(categories, plan.lines || []);
	const canEditTab =
		editable &&
		(tab === "Y0" ? editableYears.includes("Y0") : tab === "Y1" ? editableYears.includes("Y1") : editableYears.includes("Y2"));

	const html =
		tab === "Y2_Y4"
			? renderAnnualTable({ flatTree, lineMap, rollup, plan, canEditTab })
			: renderMonthlyTable({ flatTree, lineMap, rollup, plan, actuals, tab, canEditTab, expandedPayIds });

	$("#pe-grid-container").html(html);
	initSelect2("#pe-grid-container .pe-offset-select");
	updateSummaryPills(rollup.grand, plan.fiscalYear);
}

/**
 * Lightweight live DOM update of parent rollups, row totals, grand totals, and sticky header pills
 * without re-rendering inputs (preserves cursor focus while typing).
 */
export function patchRollupDom({ categories, plan, tab }) {
	const rollup = computeRollup(categories, plan.lines || []);
	const g = rollup.grand;

	updateSummaryPills(g, plan.fiscalYear);

	rollup.byCategory.forEach((agg, catId) => {
		const sel = (col) => `[data-rollup-cat="${catId}"][data-rollup-col="${col}"]`;
		if (tab === "Y2_Y4") {
			$(sel("Y2")).text(formatAmount(agg.y2));
			$(sel("Y3")).text(formatAmount(agg.y3));
			$(sel("Y4")).text(formatAmount(agg.y4));
			$(sel("Y24-total")).text(formatAmount(agg.y2 + agg.y3 + agg.y4));
		} else {
			const arr = tab === "Y0" ? agg.y0 : agg.y1;
			const rowTotal = tab === "Y0" ? agg.y0Total : agg.y1Total;
			arr.forEach((v, i) => $(sel(`${tab}-m${i + 1}`)).text(formatAmount(v)));
			$(sel(`${tab}-total`)).text(formatAmount(rowTotal));
			if (tab === "Y1" && agg.hasY1Ref) {
				const diff = rowTotal - agg.y1RefTotal;
				$(sel("Y1-diff"))
					.text(`${diff > 0 ? "+" : ""}${formatAmount(diff)}`)
					.removeClass("text-mute text-error text-success")
					.addClass(diff === 0 ? "text-mute" : diff > 0 ? "text-error" : "text-success");
			}
		}
	});

	if (tab === "Y2_Y4") {
		$(`[data-grand-col="Y2"]`).text(formatAmount(g.y2));
		$(`[data-grand-col="Y3"]`).text(formatAmount(g.y3));
		$(`[data-grand-col="Y4"]`).text(formatAmount(g.y4));
		$(`[data-grand-col="Y24-total"]`).text(formatAmount(g.y2 + g.y3 + g.y4));
	} else {
		const arr = tab === "Y0" ? g.y0 : g.y1;
		const total = tab === "Y0" ? g.y0Total : g.y1Total;
		arr.forEach((v, i) => $(`[data-grand-col="${tab}-m${i + 1}"]`).text(formatAmount(v)));
		$(`[data-grand-col="${tab}-total"]`).text(formatAmount(total));
		if (tab === "Y1" && g.hasY1Ref) {
			const diff = total - g.y1RefTotal;
			$(`[data-grand-col="Y1-diff"]`).text(`${diff > 0 ? "+" : ""}${formatAmount(diff)}`);
		}
	}
}

export function updateSummaryPills(grand, baseFy) {
	$("#pe-pill-y0-lbl").text(`Y0 (FY${baseFy})`);
	$("#pe-pill-y1-lbl").text(`Y1 (FY${baseFy + 1})`);
	$("#pe-pill-y2-lbl").text(`Y2 (FY${baseFy + 2})`);
	$("#pe-pill-y3-lbl").text(`Y3 (FY${baseFy + 3})`);
	$("#pe-pill-y4-lbl").text(`Y4 (FY${baseFy + 4})`);

	$("#pe-pill-y0").text(formatTHB(grand.y0Total, { digit: 0 }));
	$("#pe-pill-y1").text(formatTHB(grand.y1Total, { digit: 0 }));
	$("#pe-pill-y2").text(formatTHB(grand.y2, { digit: 0 }));
	$("#pe-pill-y3").text(formatTHB(grand.y3, { digit: 0 }));
	$("#pe-pill-y4").text(formatTHB(grand.y4, { digit: 0 }));
	$("#pe-pill-total").text(formatTHB(grand.fiveYearTotal, { digit: 0 }));
}
