import test from "node:test";
import assert from "node:assert/strict";

import {
	FISCAL_MONTHS,
	monthLabel,
	fiscalYearLabel,
	effectivePaymentPlan,
	sum,
	sumYtd,
} from "../../assets/script/budget/utils/fiscalCalendar.js";
import {
	deriveRoleFromPermissions,
	toApiBudgetRole,
	setCurrentUser,
	getCurrentUser,
	can,
	canAccessPage,
	isCompanyWide,
	inScope,
} from "../../assets/script/budget/utils/roleGuard.js";
import {
	computeRollup,
	validateImportedRows,
} from "../../assets/script/budget/plan-edit/rollup.js";
import {
	buildIebgpPayload,
	buildPreSubmitReview,
} from "../../assets/script/budget/forms/iebgpFormBuilder.js";

test("fiscalCalendar: Apr–Mar labels and cross-FY payment offset", () => {
	assert.equal(FISCAL_MONTHS.length, 12);
	assert.equal(monthLabel(1), "Apr");
	assert.equal(monthLabel(12), "Mar");
	assert.equal(fiscalYearLabel(2026), "FY2026");

	const y0 = [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 200];
	assert.equal(sum(y0), 300);
	assert.equal(sumYtd(y0, 6), 100);

	const pay = effectivePaymentPlan(2026, y0, 1, null);
	assert.deepEqual(pay, [
		{ fiscalYear: 2026, fiscalMonth: 2, amount: 100, isManualOverride: false },
		{ fiscalYear: 2027, fiscalMonth: 1, amount: 200, isManualOverride: false },
	]);
});

test("roleGuard: RBAC permission derivation, API header role mapping, and org scope", () => {
	assert.equal(deriveRoleFromPermissions({ "budget:rule_manage": "ALL" }), "ADMIN");
	assert.equal(deriveRoleFromPermissions({ "budget:gl_map": "ALL" }), "ACCOUNTING");
	assert.equal(deriveRoleFromPermissions({ "budget:read": "ALL" }), "MANAGEMENT");
	assert.equal(deriveRoleFromPermissions({ "budget:read": "DIV" }), "DIVISION");
	assert.equal(deriveRoleFromPermissions({ "budget:read": "DEPT" }), "DEPT");

	const accUser = setCurrentUser({
		empno: "10001",
		name: "Acc User",
		divisionId: "01",
		deptId: "0101",
		permissions: { "budget:read": "ALL", "budget:gl_map": "ALL", "budget:cycle_manage": "ALL" },
	});
	assert.equal(getCurrentUser().empno, "10001");
	assert.equal(accUser.role, "ACCOUNTING");
	assert.equal(toApiBudgetRole(accUser), "ACCOUNTING");
	assert.equal(can(accUser, "manageGlMapping"), true);
	assert.equal(can(accUser, "previewInReview"), true);
	assert.equal(isCompanyWide(accUser), true);
	assert.equal(canAccessPage(accUser, "gl-mapping"), true);

	const deptUser = setCurrentUser({
		empno: "24008",
		name: "Dept User",
		divisionId: "05",
		deptId: "0506",
		costCenterId: "050604",
		permissions: { "budget:read": "DEPT", "budget:plan_write": "DEPT" },
	});
	assert.equal(deptUser.role, "DEPT");
	assert.equal(toApiBudgetRole(deptUser), "DEPARTMENT");
	assert.equal(can(deptUser, "manageGlMapping"), false);
	assert.equal(can(deptUser, "editPlan"), true);
	assert.equal(inScope(deptUser, { divisionId: "05", deptId: "0506" }), true);
	assert.equal(inScope(deptUser, { divisionId: "05", deptId: "0507" }), false);
});

test("plan-edit rollup and IEBGP payload builder", () => {
	const categories = [
		{ id: "MT-10", parentId: null, mainTypeCode: "10", code: "10", name: "OPEX", isMainType: true, isLeaf: false, isActive: true },
		{ id: "101", parentId: "MT-10", mainTypeCode: "10", code: "10-01", name: "Cloud", isMainType: false, isLeaf: true, isActive: true, glAccountCode: "510100" },
	];
	const plan = {
		id: "12",
		cycleId: 3,
		fiscalYear: 2026,
		cycleType: "OB",
		divId: "05",
		deptId: "0506",
		costCenterId: "050604",
		lockedUntilMonth: 0,
		lines: [
			{
				categoryId: "101",
				y0: [100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0],
				y1: [50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
				y2: 1000,
				y3: 2000,
				y4: 3000,
				y1RefTotal: 50,
				paymentOffset: 1,
				paymentOverrides: null,
			},
		],
	};

	const rollups = computeRollup(categories, plan.lines);
	assert.equal(rollups.byCategory.get("MT-10").y0Total, 300);
	assert.equal(rollups.grand.y0Total, 300);
	assert.equal(rollups.grand.y2, 1000);

	const payload = buildIebgpPayload({ plan, categories, remarks: "OB FY2026" });
	assert.equal(payload.header.cycle_id, 3);
	assert.equal(payload.header.total_y0_thb, 300);
	assert.equal(payload.header.total_five_year_thb, 6350);
	assert.ok(payload.details.length > 0);
	assert.ok(payload.paymentPlans.length > 0);

	const review = buildPreSubmitReview({ plan, categories });
	assert.equal(review.canSubmit, true);
	assert.equal(review.totals.cashDiff, 0);

	// Validate imported rows rejects negative values
	const invalid = validateImportedRows(
		[{ rowNum: 2, categoryCode: "10-01", paymentOffset: 1, y0: [-10, ...Array(11).fill(0)], y1: Array(12).fill(0), y2: 0, y3: 0, y4: 0 }],
		{ plan, categories, actuals: {}, editableYears: ["Y0", "Y1", "Y2", "Y3", "Y4"] },
	);
	assert.equal(invalid.valid, false);
});
