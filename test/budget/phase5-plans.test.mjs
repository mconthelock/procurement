import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 5 Plan List: role scoping, filters, IEBGP form refs, and Create New Plan", async () => {
	resetMockDb();

	// 1. ACCOUNTING sees all plans across all cost centers and can filter by status/cycle
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const allFyr = (await mockRequest("GET", "/budget/plans", { query: { fiscalYear: 2026, cycleType: "FYR" }, latency: false })).data;
	assert.equal(allFyr.length, 9); // 9 of 10 CCs have FYR plans; CC3202 has none yet
	const inReview = (await mockRequest("GET", "/budget/plans", { query: { status: "IN_REVIEW" }, latency: false })).data;
	assert.ok(inReview.length >= 1);
	inReview.forEach((p) => {
		assert.ok(p.formKey?.nno && p.formKey?.runno, "IN_REVIEW plan must carry 5-field IEBGP formKey");
	});

	// 2. DEPT user on CC3202 (D-IT) can create a new FYR plan in the open cycle
	setCurrentUser({ empno: "24109", name: "IT Apps", role: "DEPT", divisionId: "DIV-CORP", deptId: "D-IT", costCenterId: "CC3202" });
	const deptPlansBefore = (await mockRequest("GET", "/budget/plans", { latency: false })).data;
	deptPlansBefore.forEach((p) => assert.equal(p.deptId, "D-IT"));

	const created = (await mockRequest("POST", "/budget/plans", {
		body: { fiscalYear: 2026, cycleType: "FYR", costCenterId: "CC3202" },
		latency: false,
	})).data;
	assert.equal(created.id, "PLN-2026-FYR-CC3202");
	assert.equal(created.status, "DRAFT");
	assert.equal(created.lockedUntilMonth, 7);

	// Duplicate creation rejected
	await assert.rejects(
		() => mockRequest("POST", "/budget/plans", { body: { fiscalYear: 2026, cycleType: "FYR", costCenterId: "CC3202" }, latency: false }),
		(err) => err.code === "DUPLICATE",
	);
});
