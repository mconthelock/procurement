import test from "node:test";
import assert from "node:assert/strict";

import { buildIebgpPayload, buildPreSubmitReview } from "../../assets/script/budget/forms/iebgpFormBuilder.js";
import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 7 IEBGP_ Submit: payload builder, pre-submit review, 5-field key generation, and draft lock", async () => {
	resetMockDb();
	setCurrentUser({ empno: "24101", name: "R&D Lab", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1102" });

	const detail = (await mockRequest("GET", "/budget/plans/PLN-2026-FYR-CC1102", { latency: false })).data;
	assert.equal(detail.editable, true);

	// 1. Pre-submit review includes checklist + comparison vs previous approved MYR
	const review = buildPreSubmitReview({
		plan: detail.plan,
		categories: detail.categories,
		previousApproved: detail.previousApproved,
	});
	assert.equal(review.canSubmit, true);
	assert.ok(review.checklist.length >= 3);
	assert.equal(review.comparison?.prevCycle, "MYR FY2026");

	// 2. Build normalized IEBGP_ payload (header, details, paymentPlans)
	const payload = buildIebgpPayload({
		plan: detail.plan,
		categories: detail.categories,
		remarks: "FYR submission for R&D Lab",
		attachments: [{ name: "justification.pdf", size: 12000 }],
	});
	assert.equal(payload.header.fiscal_year, 2026);
	assert.equal(payload.header.cycle_type, "FYR");
	assert.equal(payload.header.cost_center_id, "CC1102");
	// Each leaf line emits 12 (Y0) + 12 (Y1) + 3 (Y2..Y4) = 27 detail rows
	assert.equal(payload.details.length, detail.plan.lines.length * 27);
	assert.ok(payload.details.some((d) => d.target_year === "Y2" && d.fiscal_month === null));
	assert.ok(payload.paymentPlans.length > 0);
	assert.ok(payload.paymentPlans.some((p) => p.is_manual_override === true));

	// 3. Submit to mock IEBGP_ endpoint → generates 5-field composite key and locks draft
	const submitted = (await mockRequest("POST", "/budget/forms/iebgp", { body: payload, latency: false })).data;
	assert.equal(submitted.status, "IN_REVIEW");
	const { nno, vorgno, cyear, cyear2, runno } = submitted.key;
	assert.ok(nno && vorgno && cyear && cyear2 && runno);

	// Plan is now locked (IN_REVIEW, not editable)
	const afterPlan = (await mockRequest("GET", "/budget/plans/PLN-2026-FYR-CC1102", { latency: false })).data;
	assert.equal(afterPlan.plan.status, "IN_REVIEW");
	assert.equal(afterPlan.editable, false);

	// Form is retrievable by 5-field composite key
	const fetchedForm = (await mockRequest("GET", `/budget/forms/iebgp/${nno}/${vorgno}/${cyear}/${cyear2}/${runno}`, { latency: false })).data;
	assert.equal(fetchedForm.form.status, "IN_REVIEW");
	assert.equal(fetchedForm.form.remarks, "FYR submission for R&D Lab");
});
