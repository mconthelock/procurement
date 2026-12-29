/**
 * Phase 7: Pure IEBGP_ Approval Form Payload Builder & Pre-Submit Review Calculator.
 * Kept DOM-free so it can be unit tested directly in Node.
 */
import { sum, effectivePaymentPlan } from "../utils/fiscalCalendar.js";

/**
 * Transform workspace plan state into normalized `IEBGP_` submission payload:
 *   - header (`IEBGP_FORM`)
 *   - details (`IEBGP_FORM_DETAIL` — Leaf categories, Y0..Y4, monthly/annual amounts)
 *   - paymentPlans (`IEBGP_PAYMENT_PLAN` — payment_fiscal_year, payment_fiscal_month, amount, is_manual_override)
 * @param {{ plan:object, categories:Array<object>, remarks?:string, attachments?:Array<object> }} input
 */
export function buildIebgpPayload({ plan, categories = [], remarks = "", attachments = [] }) {
	const leafSet = new Set(categories.filter((c) => c.isLeaf).map((c) => c.id));
	const leafLines = (plan.lines || []).filter((l) => leafSet.size === 0 || leafSet.has(l.categoryId));

	const totals = {
		y0: sum(leafLines.map((l) => sum(l.y0))),
		y1: sum(leafLines.map((l) => sum(l.y1))),
		y2: sum(leafLines.map((l) => Number(l.y2) || 0)),
		y3: sum(leafLines.map((l) => Number(l.y3) || 0)),
		y4: sum(leafLines.map((l) => Number(l.y4) || 0)),
	};
	totals.fiveYearTotal = totals.y0 + totals.y1 + totals.y2 + totals.y3 + totals.y4;

	const header = {
		plan_id: plan.id,
		cycle_id: plan.cycleId,
		fiscal_year: plan.fiscalYear,
		cycle_type: plan.cycleType,
		div_id: plan.divId || null,
		dept_id: plan.deptId || null,
		cost_center_id: plan.costCenterId,
		total_y0_thb: totals.y0,
		total_y1_thb: totals.y1,
		total_y2_thb: totals.y2,
		total_y3_thb: totals.y3,
		total_y4_thb: totals.y4,
		total_five_year_thb: totals.fiveYearTotal,
		remarks: String(remarks || "").trim(),
	};

	const details = [];
	const paymentPlans = [];

	leafLines.forEach((line) => {
		const offset = Number(line.paymentOffset) || 0;

		// Y0 monthly (M1..M12)
		(line.y0 || []).forEach((amt, idx) => {
			details.push({
				category_id: line.categoryId,
				target_year: "Y0",
				fiscal_month: idx + 1,
				budget_amount_thb: Number(amt) || 0,
				payment_offset_months: offset,
			});
		});

		// Y1 monthly (M1..M12)
		(line.y1 || []).forEach((amt, idx) => {
			details.push({
				category_id: line.categoryId,
				target_year: "Y1",
				fiscal_month: idx + 1,
				budget_amount_thb: Number(amt) || 0,
				payment_offset_months: offset,
			});
		});

		// Y2..Y4 annual (fiscal_month = null)
		[
			["Y2", line.y2],
			["Y3", line.y3],
			["Y4", line.y4],
		].forEach(([targetYear, amt]) => {
			details.push({
				category_id: line.categoryId,
				target_year: targetYear,
				fiscal_month: null,
				budget_amount_thb: Number(amt) || 0,
				payment_offset_months: offset,
			});
		});

		// Y0 payment schedule (auto-offset or manual override)
		effectivePaymentPlan(plan.fiscalYear, line.y0, offset, line.paymentOverrides).forEach((p) => {
			paymentPlans.push({
				category_id: line.categoryId,
				usage_fiscal_year: plan.fiscalYear,
				payment_fiscal_year: p.fiscalYear,
				payment_fiscal_month: p.fiscalMonth,
				payment_amount_thb: p.amount,
				is_manual_override: Boolean(p.isManualOverride),
			});
		});

		// Y1 payment schedule (auto-offset)
		effectivePaymentPlan(plan.fiscalYear + 1, line.y1, offset, null).forEach((p) => {
			paymentPlans.push({
				category_id: line.categoryId,
				usage_fiscal_year: plan.fiscalYear + 1,
				payment_fiscal_year: p.fiscalYear,
				payment_fiscal_month: p.fiscalMonth,
				payment_amount_thb: p.amount,
				is_manual_override: false,
			});
		});
	});

	return {
		planId: plan.id,
		header,
		details,
		paymentPlans,
		lines: leafLines,
		remarks: header.remarks,
		attachments,
	};
}

/**
 * Compute pre-submit validation checklist & diff vs. previous approved cycle.
 */
export function buildPreSubmitReview({ plan, categories = [], previousApproved = null }) {
	const lines = plan?.lines || [];
	const catMap = new Map(categories.map((c) => [c.id, c]));

	const hasInvalidNums = lines.some((l) =>
		[...(l.y0 || []), ...(l.y1 || []), l.y2, l.y3, l.y4].some((v) => Number.isNaN(Number(v)) || Number(v) < 0),
	);

	const unmappedGlCats = lines
		.map((l) => catMap.get(l.categoryId))
		.filter((c) => c && c.isLeaf && !c.glAccountCode);

	const y0Total = sum(lines.map((l) => sum(l.y0)));
	const y1Total = sum(lines.map((l) => sum(l.y1)));
	const y1RefLines = lines.filter((l) => l.y1RefTotal !== null && l.y1RefTotal !== undefined);
	const y1RefTotal = sum(y1RefLines.map((l) => Number(l.y1RefTotal) || 0));

	const y0CashTotal = sum(
		lines.map((l) =>
			sum(effectivePaymentPlan(plan.fiscalYear, l.y0, l.paymentOffset, l.paymentOverrides).map((p) => p.amount)),
		),
	);
	const cashDiff = Math.round(y0CashTotal - y0Total);

	const checklist = [
		{
			id: "valid_amounts",
			status: !hasInvalidNums && lines.length > 0 ? "ok" : "error",
			label: "All Leaf budget lines valid (non-negative numeric THB)",
			detail: hasInvalidNums ? "Found negative or non-numeric values." : `${lines.length} Leaf category line(s) validated.`,
		},
		{
			id: "gl_mapping",
			status: unmappedGlCats.length === 0 ? "ok" : "warning",
			label: "GL Account mapping coverage",
			detail:
				unmappedGlCats.length === 0
					? "All Leaf categories are mapped to GL Accounts."
					: `${unmappedGlCats.length} Leaf category(ies) unmapped (Accounting will map prior to posting).`,
		},
		{
			id: "payment_reconcile",
			status: cashDiff === 0 ? "ok" : "warning",
			label: "Y0 Payment Plan vs. Usage Budget reconciliation",
			detail:
				cashDiff === 0
					? "Cash Outflow total matches Y0 Usage Budget (100% reconciled)."
					: `Cash Outflow differs from Y0 Usage Budget by ${cashDiff > 0 ? "+" : ""}${cashDiff.toLocaleString()} THB (check Manual Overrides).`,
		},
	];

	if (y1RefLines.length > 0) {
		const refDiff = y1Total - y1RefTotal;
		checklist.push({
			id: "y1_ref",
			status: refDiff === 0 ? "ok" : "warning",
			label: "Y1 Monthly Total vs. Reference Total (from previous Y2)",
			detail:
				refDiff === 0
					? "Y1 monthly plan matches Roll-over Reference Total."
					: `Variance vs. Reference Total: ${refDiff > 0 ? "+" : ""}${refDiff.toLocaleString()} THB.`,
		});
	}

	const prevY0 = previousApproved ? Number(previousApproved.totals?.y0) || 0 : null;
	const diffY0 = prevY0 !== null ? y0Total - prevY0 : null;
	const diffPct = prevY0 ? (diffY0 / Math.abs(prevY0)) * 100 : null;

	return {
		canSubmit: !checklist.some((c) => c.status === "error"),
		checklist,
		totals: { y0Total, y1Total, y0CashTotal, cashDiff },
		comparison: previousApproved
			? {
					prevCycle: `${previousApproved.cycleType} FY${previousApproved.fiscalYear}`,
					prevY0,
					currY0: y0Total,
					diffY0,
					diffPct,
				}
			: null,
	};
}
