import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 9 Tracking: Shared Pool balances, Consumer breakdown, and Ledger filters (FX + YTD Warning)", async () => {
	resetMockDb();

	// 1. DEPT user can view all company-wide Shared Pools and drill into Consumer breakdown
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	const pools = (await mockRequest("GET", "/budget/shared-pools", { query: { fiscalYear: 2026 }, latency: false })).data;
	assert.equal(pools.length, 4); // 4 active leaf Shared Pools in seed
	pools.forEach((p) => {
		assert.equal(p.remaining, p.budget - p.commitment - p.actual);
		assert.ok(p.poolOwnerCostCenterId);
	});

	const consumers = (await mockRequest("GET", `/budget/shared-pools/${pools[0].categoryId}/consumers`, {
		query: { fiscalYear: 2026 },
		latency: false,
	})).data;
	assert.ok(consumers.length >= 1);
	const totalPoolUsed = consumers.reduce((acc, c) => acc + c.commitment + c.actual, 0);
	assert.equal(totalPoolUsed, pools[0].commitment + pools[0].actual);

	// 2. ACCOUNTING queries Budget Ledger with sharedPoolOnly & warningOnly filters
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const poolTx = (await mockRequest("GET", "/budget/transactions", {
		query: { fiscalYear: 2026, sharedPoolOnly: true },
		latency: false,
	})).data;
	assert.ok(poolTx.length > 0);
	poolTx.forEach((t) => assert.equal(t.isSharedPool, true));

	const warnTx = (await mockRequest("GET", "/budget/transactions", {
		query: { fiscalYear: 2026, warningOnly: true },
		latency: false,
	})).data;
	assert.ok(warnTx.length > 0);
	warnTx.forEach((t) => assert.equal(t.ytdWarning, true));
});
