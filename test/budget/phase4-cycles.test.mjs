import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 4 Cycles & Roll-over: permissions, single open cycle, lock validation, and OB rollover execution", async () => {
	resetMockDb();

	// 1. DEPT cannot mutate cycles or run rollover
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	await assert.rejects(
		() => mockRequest("POST", "/budget/cycles", { body: { fiscalYear: 2027, cycleType: "OB", status: "OPEN" }, latency: false }),
		(err) => err.httpStatus === 403,
	);
	await assert.rejects(
		() => mockRequest("POST", "/budget/cycles/2027/rollover", { body: { preview: true }, latency: false }),
		(err) => err.httpStatus === 403,
	);

	// 2. ACCOUNTING: cannot open a second cycle while FY2026-FYR is still OPEN
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	await assert.rejects(
		() => mockRequest("POST", "/budget/cycles", { body: { fiscalYear: 2027, cycleType: "OB", status: "OPEN" }, latency: false }),
		(err) => err.code === "CYCLE_ALREADY_OPEN",
	);

	// MYR/FYR requires lockedUntilMonth (1..11)
	await assert.rejects(
		() => mockRequest("POST", "/budget/cycles", { body: { fiscalYear: 2027, cycleType: "MYR", status: "CLOSED", lockedUntilMonth: 0 }, latency: false }),
		(err) => err.httpStatus === 422,
	);

	// 3. Execute OB Roll-over for FY2027 and verify generated DRAFT plans
	const rollover = (await mockRequest("POST", "/budget/cycles/2027/rollover", { body: { preview: false }, latency: false })).data;
	assert.equal(rollover.preview, false);
	assert.equal(rollover.planCount, 10);

	// Duplicate rollover rejected
	await assert.rejects(
		() => mockRequest("POST", "/budget/cycles/2027/rollover", { body: { preview: false }, latency: false }),
		(err) => err.code === "ALREADY_ROLLED",
	);

	// Verify FY2027 OB plan has Y1 monthly blank + y1RefTotal populated + Y4 = 0
	const fy27Plans = (await mockRequest("GET", "/budget/plans", { query: { fiscalYear: 2027, cycleType: "OB" }, latency: false })).data;
	assert.equal(fy27Plans.length, 10);
	const detail = (await mockRequest("GET", `/budget/plans/${fy27Plans[0].id}`, { latency: false })).data;
	const firstLine = detail.plan.lines[0];
	assert.deepEqual(firstLine.y1, Array(12).fill(0));
	assert.ok(firstLine.y1RefTotal > 0);
	assert.equal(firstLine.y4, 0);

	// 4. Close FY2026-FYR then open FY2027-OB
	await mockRequest("POST", "/budget/cycles", {
		body: { fiscalYear: 2026, cycleType: "FYR", status: "CLOSED", lockedUntilMonth: 7 },
		latency: false,
	});
	const opened = (await mockRequest("POST", "/budget/cycles", {
		body: { fiscalYear: 2027, cycleType: "OB", status: "OPEN", windowStart: "2027-01-05", windowEnd: "2027-03-31" },
		latency: false,
	})).data;
	assert.equal(opened.status, "OPEN");
	assert.equal(opened.lockedUntilMonth, 0);
});
