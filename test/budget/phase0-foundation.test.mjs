import test from "node:test";
import assert from "node:assert/strict";

import {
	FISCAL_MONTHS,
	toFiscalMonth,
	toCalendarMonth,
	fiscalPeriodOf,
	addMonths,
	autoPaymentPlan,
	sumYtd,
} from "../../assets/script/budget/utils/fiscalCalendar.js";
import { setCurrentUser, can, canAccessPage, inScope } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("fiscalCalendar: Apr-Mar mapping and cross-FY payment spillover", () => {
	assert.equal(FISCAL_MONTHS[0], "Apr");
	assert.equal(FISCAL_MONTHS[11], "Mar");
	assert.equal(toFiscalMonth(4), 1);
	assert.equal(toFiscalMonth(3), 12);
	assert.equal(toCalendarMonth(1), 4);
	assert.equal(toCalendarMonth(12), 3);

	assert.deepEqual(fiscalPeriodOf(new Date("2026-04-01")), { fiscalYear: 2026, fiscalMonth: 1 });
	assert.deepEqual(fiscalPeriodOf(new Date("2027-03-31")), { fiscalYear: 2026, fiscalMonth: 12 });

	// Mar FY2026 + 2 months -> May FY2027 (M2)
	assert.deepEqual(addMonths(2026, 12, 2), { fiscalYear: 2027, fiscalMonth: 2 });

	const months = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1000, 2000]; // Feb & Mar
	const plan = autoPaymentPlan(2026, months, 2);
	assert.deepEqual(plan, [
		{ fiscalYear: 2027, fiscalMonth: 1, amount: 1000, isManualOverride: false },
		{ fiscalYear: 2027, fiscalMonth: 2, amount: 2000, isManualOverride: false },
	]);
	assert.equal(sumYtd([10, 20, 30, 40], 3), 60);
});

test("roleGuard: enforces page access, capabilities, and org scope", () => {
	const dept = { role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" };
	const acc = { role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null };
	const mgmt = { role: "MANAGEMENT", divisionId: "DIV-CORP", deptId: null, costCenterId: null };

	assert.equal(canAccessPage(dept, "gl-mapping"), false);
	assert.equal(canAccessPage(acc, "gl-mapping"), true);
	assert.equal(can(dept, "previewInReview"), false);
	assert.equal(can(acc, "previewInReview"), true);
	assert.equal(can(mgmt, "previewInReview"), true);

	assert.equal(inScope(dept, { divisionId: "DIV-ENG", deptId: "D-RND" }), true);
	assert.equal(inScope(dept, { divisionId: "DIV-ENG", deptId: "D-QA" }), false);
	assert.equal(inScope(acc, { divisionId: "DIV-OPS", deptId: "D-PROD" }), true);
});

test("mockHandlers: end-to-end seed data, role scoping, Include In Review, and rollover preview", async () => {
	resetMockDb();

	// DEPT sees only own dept plans; Include In Review is ignored for DEPT
	setCurrentUser({ empno: "24008", name: "R&D User", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	const deptDash = await mockRequest("GET", "/budget/dashboard", { latency: false });
	assert.equal(deptDash.status, true);
	assert.equal(deptDash.data.planCount, 2); // CC1101 + CC1102 under D-RND

	const deptReport = await mockRequest("GET", "/budget/reports/actual-vs-budget", {
		query: { includeInReview: true },
		latency: false,
	});
	assert.equal(deptReport.data.includeInReview, false);
	assert.equal(deptReport.data.rows.some((r) => r.pending), false);

	// ACCOUNTING sees all 10 cost centers and can preview IEBGP IN_REVIEW rows
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const accDash = await mockRequest("GET", "/budget/dashboard", { latency: false });
	assert.equal(accDash.data.planCount, 10);

	const accReport = await mockRequest("GET", "/budget/reports/actual-vs-budget", {
		query: { includeInReview: true },
		latency: false,
	});
	assert.equal(accReport.data.includeInReview, true);
	assert.ok(accReport.data.rows.some((r) => r.pending === true));

	// OB Roll-over preview for FY2027 maps Y1->Y0, Y2->Y1 Ref, Y3->Y2, Y4->Y3, Y4=0
	const rollover = await mockRequest("POST", "/budget/cycles/2027/rollover", {
		body: { preview: true },
		latency: false,
	});
	assert.equal(rollover.data.preview, true);
	assert.equal(rollover.data.planCount, 10);
	assert.equal(rollover.data.mapping[4].amount, 0);
});
