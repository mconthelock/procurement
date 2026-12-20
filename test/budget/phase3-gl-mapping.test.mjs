import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 3 GL Mapping: Accounting-only access, filtering, N:1 bulk assign, and Leaf-only enforcement", async () => {
	resetMockDb();

	// 1. DEPT role is forbidden from viewing or updating GL mappings
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	await assert.rejects(
		() => mockRequest("GET", "/budget/gl-mapping", { latency: false }),
		(err) => err.httpStatus === 403,
	);
	await assert.rejects(
		() => mockRequest("PUT", "/budget/gl-mapping", { body: { categoryIds: ["CAT-10-04-02"], glAccountCode: "530100" }, latency: false }),
		(err) => err.httpStatus === 403,
	);

	// 2. ACCOUNTING can filter UNMAPPED leaf categories and bulk-assign one GL (N:1)
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const unmapped = (await mockRequest("GET", "/budget/gl-mapping", { query: { status: "UNMAPPED" }, latency: false })).data;
	assert.ok(unmapped.length >= 2, "Expected at least 2 unmapped leaf categories in seed data");
	unmapped.forEach((c) => {
		assert.equal(c.isLeaf, true);
		assert.equal(c.glAccountCode, null);
	});

	const targetIds = unmapped.slice(0, 2).map((c) => c.id);
	const bulkRes = (await mockRequest("PUT", "/budget/gl-mapping", {
		body: { categoryIds: targetIds, glAccountCode: "560100" },
		latency: false,
	})).data;
	assert.equal(bulkRes.updated, 2);
	assert.equal(bulkRes.glAccountCode, "560100");

	const afterUnmapped = (await mockRequest("GET", "/budget/gl-mapping", { query: { status: "UNMAPPED" }, latency: false })).data;
	assert.equal(afterUnmapped.length, unmapped.length - 2);

	// 3. Reject mapping a non-leaf parent category (CAT-10)
	await assert.rejects(
		() => mockRequest("PUT", "/budget/gl-mapping", { body: { categoryIds: ["CAT-10"], glAccountCode: "560100" }, latency: false }),
		(err) => err.code === "NOT_LEAF",
	);
});
