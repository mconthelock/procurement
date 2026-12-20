import test from "node:test";
import assert from "node:assert/strict";

import { setCurrentUser } from "../../assets/script/budget/utils/roleGuard.js";
import { mockRequest, resetMockDb } from "../../assets/script/budget/mocks/budgetMockHandlers.js";

test("Phase 10 Reports: all 4 reports, Include In Review visibility rules, and Cash Flow restrictions", async () => {
	resetMockDb();

	// 1. DEPT cannot access Cash Flow report and cannot enable Include In Review
	setCurrentUser({ empno: "24008", name: "R&D", role: "DEPT", divisionId: "DIV-ENG", deptId: "D-RND", costCenterId: "CC1101" });
	await assert.rejects(
		() => mockRequest("GET", "/budget/reports/cash-flow", { query: { fiscalYear: 2026 }, latency: false }),
		(err) => err.httpStatus === 403,
	);
	const deptVar = (await mockRequest("GET", "/budget/reports/variance", {
		query: { fiscalYear: 2026, includeInReview: true },
		latency: false,
	})).data;
	assert.equal(deptVar.includeInReview, false);
	deptVar.rows.forEach((r) => assert.equal(Object.keys(r.pending || {}).length, 0));

	// 2. MANAGEMENT & ACCOUNTING: default Approved Only, toggle Include In Review overlays IEBGP_ IN_REVIEW (never DRAFT/REJECTED)
	setCurrentUser({ empno: "24000", name: "Management", role: "MANAGEMENT", divisionId: "DIV-CORP", deptId: null, costCenterId: null });

	const avbDefault = (await mockRequest("GET", "/budget/reports/actual-vs-budget", { query: { fiscalYear: 2026 }, latency: false })).data;
	assert.equal(avbDefault.includeInReview, false);
	assert.equal(avbDefault.rows.some((r) => r.pending), false);

	const avbPreview = (await mockRequest("GET", "/budget/reports/actual-vs-budget", {
		query: { fiscalYear: 2026, includeInReview: true },
		latency: false,
	})).data;
	assert.equal(avbPreview.includeInReview, true);
	assert.ok(avbPreview.rows.some((r) => r.pending === true));

	const varPreview = (await mockRequest("GET", "/budget/reports/variance", {
		query: { fiscalYear: 2026, includeInReview: true },
		latency: false,
	})).data;
	assert.ok(varPreview.rows.some((r) => r.pending?.FYR != null));

	const fiveYr = (await mockRequest("GET", "/budget/reports/five-year", {
		query: { fiscalYear: 2026, includeInReview: true },
		latency: false,
	})).data;
	assert.equal(fiveYr.years.length, 5);
	assert.ok(fiveYr.rows.some((r) => r.pending === true));

	// 3. Cash Flow includes prior-FY spillover in Apr-Jun & next-FY spillover rows
	const cf = (await mockRequest("GET", "/budget/reports/cash-flow", {
		query: { fiscalYear: 2026, includeInReview: true },
		latency: false,
	})).data;
	assert.ok(cf.rows.some((r) => r.spillover === true && r.paymentFiscalYear === 2026));
	assert.ok(cf.rows.some((r) => r.usageFiscalYear === 2026 && r.paymentFiscalYear === 2027));
});
