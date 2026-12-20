import test from "node:test";
import assert from "node:assert/strict";

import { computeRollup, validateImportedRows } from "../../assets/script/budget/plan-edit/rollup.js";
import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 6 Roll-up: Leaf inputs roll up to parent, 2-char Main Type, and Grand Total", () => {
	const categories = [
		{ id: "CAT-10", code: "10", name: "OPEX", parentId: null, isLeaf: false, isMainType: true },
		{ id: "CAT-10-01", code: "10-01", name: "Travel", parentId: "CAT-10", isLeaf: false },
		{ id: "CAT-10-01-01", code: "10-01-01", name: "Domestic", parentId: "CAT-10-01", isLeaf: true },
		{ id: "CAT-10-01-02", code: "10-01-02", name: "Overseas", parentId: "CAT-10-01", isLeaf: true },
	];
	const lines = [
		{ categoryId: "CAT-10-01-01", y0: [100, ...Array(11).fill(0)], y1: Array(12).fill(10), y2: 200, y3: 300, y4: 400, y1RefTotal: 100 },
		{ categoryId: "CAT-10-01-02", y0: [250, ...Array(11).fill(0)], y1: Array(12).fill(20), y2: 500, y3: 600, y4: 700, y1RefTotal: 250 },
	];

	const { byCategory, grand } = computeRollup(categories, lines);
	assert.equal(byCategory.get("CAT-10-01").y0[0], 350);
	assert.equal(byCategory.get("CAT-10").y0Total, 350);
	assert.equal(byCategory.get("CAT-10").y1Total, 360);
	assert.equal(byCategory.get("CAT-10").y1RefTotal, 350);
	assert.equal(grand.y2, 700);
	assert.equal(grand.fiveYearTotal, 350 + 360 + 700 + 900 + 1100);
});

test("Phase 6 Import Validation & Save Draft: rejects non-leaf, locked actuals, negatives, and persists valid draft", async () => {
	resetMockDb();
	setCurrentUser({ empno: "24101", name: "R&D Lab", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1102" });

	const detail = (await mockRequest("GET", "/budget/plans/PLN-2026-FYR-CC1102", { latency: false })).data;
	assert.equal(detail.editable, true);
	assert.deepEqual(detail.editableYears, ["Y0"]);

	const leafCat = detail.categories.find((c) => c.isLeaf && detail.plan.lines.some((l) => l.categoryId === c.id));
	const parentCat = detail.categories.find((c) => !c.isLeaf);
	const leafLine = detail.plan.lines.find((l) => l.categoryId === leafCat.id);
	const act = detail.actuals[leafCat.id];

	// 1. Validation rejects parent edit, locked M1 mismatch, negative M8, non-numeric M9
	const bad = validateImportedRows(
		[
			{ rowNum: 2, categoryCode: parentCat.code, y0: Array(12).fill(100) },
			{
				rowNum: 3,
				categoryCode: leafCat.code,
				y0: [act[0] + 999, ...act.slice(1, 7), -50, "abc", 1000, 1000, 1000],
			},
		],
		detail,
	);
	assert.equal(bad.valid, false);
	assert.ok(bad.errors.some((e) => e.message.includes("Non-leaf")));
	assert.ok(bad.errors.some((e) => e.message.includes("locked to Actual")));
	assert.ok(bad.errors.some((e) => e.message.includes("negative")));
	assert.ok(bad.errors.some((e) => e.message.includes("non-numeric")));

	// 2. Valid import preserving locked M1-M7 actuals and updating M8-M12
	const newY0 = [...act.slice(0, 7), 12000, 13000, 14000, 15000, 16000];
	const good = validateImportedRows(
		[{ rowNum: 3, categoryCode: leafCat.code, y0: newY0, paymentOffset: 2 }],
		detail,
	);
	assert.equal(good.valid, true);

	// 3. Persist via PUT /budget/plans/:id
	await mockRequest("PUT", "/budget/plans/PLN-2026-FYR-CC1102", { body: { lines: good.lines }, latency: false });
	const reloaded = (await mockRequest("GET", "/budget/plans/PLN-2026-FYR-CC1102", { latency: false })).data;
	const savedLine = reloaded.plan.lines.find((l) => l.categoryId === leafCat.id);
	assert.equal(savedLine.y0[7], 12000);
	assert.equal(savedLine.paymentOffset, 2);
	assert.equal(savedLine.y0[0], leafLine.y0[0]); // locked M1 preserved
});
