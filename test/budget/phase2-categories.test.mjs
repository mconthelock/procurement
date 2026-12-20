import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 2 Categories: DEPT vs ACCOUNTING CRUD, Leaf conversion guardrail, and deactivate check", async () => {
	resetMockDb();

	// 1. ACCOUNTING creates new 2-char Main Type "40" and a SHARED_POOL child with Pool Owner
	setCurrentUser({ empno: "24001", name: "Accounting", role: "ACCOUNTING", divisionId: "DIV-CORP", deptId: null, costCenterId: null });
	const main = (await mockRequest("POST", "/budget/categories", {
		body: { code: "40", name: "Facility & Energy" },
		latency: false,
	})).data;
	assert.equal(main.code, "40");
	assert.equal(main.isMainType, true);
	assert.equal(main.isLeaf, true);

	const pool = (await mockRequest("POST", "/budget/categories", {
		body: { parentId: main.id, name: "Plant Electricity Pool", scope: "SHARED_POOL", poolOwnerCostCenterId: "CC2103" },
		latency: false,
	})).data;
	assert.equal(pool.code, "40-01");
	assert.equal(pool.scope, "SHARED_POOL");
	assert.equal(pool.poolOwnerCostCenterId, "CC2103");
	assert.equal(pool.isLeaf, true);

	// Parent "40" is no longer a Leaf and cannot be deactivated while it has active children
	await assert.rejects(
		() => mockRequest("PUT", `/budget/categories/${main.id}`, { body: { isActive: false }, latency: false }),
		(err) => err.code === "HAS_CHILDREN",
	);

	// 2. DEPT (D-RND) can add a child under SHARED_DEF (CAT-10-02 Supplies), but NOT under another dept (CAT-10-03 Plant Maintenance)
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	const deptChild = (await mockRequest("POST", "/budget/categories", {
		body: { parentId: "CAT-10-02", name: "3D Printer Filament", scope: "DEPT" },
		latency: false,
	})).data;
	assert.equal(deptChild.scope, "DEPT");
	assert.equal(deptChild.ownerDeptId, "D-RND");

	await assert.rejects(
		() => mockRequest("POST", "/budget/categories", { body: { parentId: "CAT-10-03", name: "Unauthorized" }, latency: false }),
		(err) => err.httpStatus === 403,
	);

	// 3. Guardrail: converting a Leaf node with existing budget lines (CAT-10-02-03 Lab Consumables) requires confirmConvertLeaf
	await assert.rejects(
		() => mockRequest("POST", "/budget/categories", { body: { parentId: "CAT-10-02-03", name: "Chemical Reagents" }, latency: false }),
		(err) => err.code === "LEAF_HAS_BUDGET",
	);

	const confirmed = (await mockRequest("POST", "/budget/categories", {
		body: { parentId: "CAT-10-02-03", name: "Chemical Reagents", confirmConvertLeaf: true },
		latency: false,
	})).data;
	assert.equal(confirmed.parentId, "CAT-10-02-03");
	assert.equal(confirmed.isLeaf, true);

	// Deactivate the newly created leaf cleanly
	const deactivated = (await mockRequest("PUT", `/budget/categories/${confirmed.id}`, {
		body: { isActive: false },
		latency: false,
	})).data;
	assert.equal(deactivated.isActive, false);
});
