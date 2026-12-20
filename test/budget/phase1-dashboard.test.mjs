import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 1 Dashboard: KPIs, monthly arrays (12 months), warnings, activeCycle, and role scoping", async () => {
	resetMockDb();

	// 1. DEPT (D-RND: CC1101, CC1102)
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	const dept = (await mockRequest("GET", "/budget/dashboard", { query: { fiscalYear: 2026 }, latency: false })).data;

	assert.equal(dept.planCount, 2);
	assert.equal(dept.monthly.budget.length, 12);
	assert.equal(dept.monthly.commitment.length, 12);
	assert.equal(dept.monthly.actual.length, 12);
	assert.equal(dept.kpi.available, dept.kpi.annualBudget - dept.kpi.commitment - dept.kpi.actual);
	assert.equal(dept.activeCycle?.cycleType, "FYR");
	assert.equal(dept.activeCycle?.status, "OPEN");
	dept.ytdWarnings.forEach((w) => {
		assert.equal(w.deptId, "D-RND");
		assert.ok(w.commitment + w.actual > w.ytdBudget);
		assert.equal(w.overAmount, w.commitment + w.actual - w.ytdBudget);
	});

	// 2. DIVISION (DIV-ENG: D-RND + D-QA = 3 cost centers)
	setCurrentUser({ empno: "24005", name: "ENG Div", role: "DIVISION", divisionId: "DIV-ENG", deptId: null, costCenterId: null });
	const div = (await mockRequest("GET", "/budget/dashboard", { query: { fiscalYear: 2026 }, latency: false })).data;

	assert.equal(div.planCount, 3);
	assert.ok(div.kpi.annualBudget > dept.kpi.annualBudget);
	div.ytdWarnings.forEach((w) => assert.equal(w.divisionId, "DIV-ENG"));

	// 3. ACCOUNTING / MANAGEMENT (company-wide: all 10 cost centers)
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const acc = (await mockRequest("GET", "/budget/dashboard", { query: { fiscalYear: 2026 }, latency: false })).data;

	setCurrentUser({ empno: "24000", name: "Management", role: "MANAGEMENT", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const mgmt = (await mockRequest("GET", "/budget/dashboard", { query: { fiscalYear: 2026 }, latency: false })).data;

	assert.equal(acc.planCount, 10);
	assert.equal(mgmt.planCount, 10);
	assert.equal(acc.kpi.annualBudget, mgmt.kpi.annualBudget);
	assert.ok(acc.kpi.annualBudget > div.kpi.annualBudget);
	assert.ok(acc.ytdWarnings.length > 0);
});
