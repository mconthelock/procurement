/**
 * MOCK ONLY — Seed data for the Budget module (delete this folder on real-API cutover).
 * Deterministic (seeded PRNG) so every browser gets the same demo numbers.
 * Pure module: no DOM / no imports from @amec/webasset (unit-testable in Node).
 *
 * Collections mirror the conceptual data model (spec §8):
 *   org, glAccounts, categories (BUDGET_CATEGORY), cycles (BUDGET_CYCLE),
 *   plans (BUDGET_PLAN + BUDGET_LINE + BUDGET_PAYMENT_PLAN; APPROVED rows = published snapshot),
 *   forms (IEIBR_FORM + IEIBR_FORM_DETAIL + IEIBR_PAYMENT_PLAN), transactions (BUDGET_TRANSACTION),
 *   actuals (monthly actual per CC × leaf, used to lock MYR/FYR months), priorSpillover (FY-1 payments
 *   falling into current FY Apr–Jun for the cash-flow report).
 */
import { sum, sumYtd } from "../utils/fiscalCalendar.js";

export const MOCK_SCHEMA_VERSION = 1;

/** "Today" for the mock world: Dec 2026 = FY2026 M9. */
export const MOCK_AS_OF = { fiscalYear: 2026, fiscalMonth: 9, date: "2026-12-20" };

/** Documents Form number used for the budget approval form (IEIBR_). */
export const IEIBR_FORM_NO = 27;

// ---------------------------------------------------------------- PRNG
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const round100 = (v) => Math.round(v / 100) * 100;

// ---------------------------------------------------------------- Org
export const ORG = {
	divisions: [
		{ id: "DIV-ENG", name: "Engineering Division" },
		{ id: "DIV-OPS", name: "Operations Division" },
		{ id: "DIV-CORP", name: "Corporate Services Division" },
	],
	departments: [
		{ id: "D-RND", name: "Research & Development", divisionId: "DIV-ENG" },
		{ id: "D-QA", name: "Quality Assurance", divisionId: "DIV-ENG" },
		{ id: "D-PROD", name: "Production", divisionId: "DIV-OPS" },
		{ id: "D-LOG", name: "Logistics", divisionId: "DIV-OPS" },
		{ id: "D-ACC", name: "Accounting", divisionId: "DIV-CORP" },
		{ id: "D-IT", name: "Information Technology", divisionId: "DIV-CORP" },
	],
	costCenters: [
		{ id: "CC1101", name: "R&D Design", deptId: "D-RND", divisionId: "DIV-ENG" },
		{ id: "CC1102", name: "R&D Testing Lab", deptId: "D-RND", divisionId: "DIV-ENG" },
		{ id: "CC1201", name: "QA Inspection", deptId: "D-QA", divisionId: "DIV-ENG" },
		{ id: "CC2101", name: "Production Line A", deptId: "D-PROD", divisionId: "DIV-OPS" },
		{ id: "CC2102", name: "Production Line B", deptId: "D-PROD", divisionId: "DIV-OPS" },
		{ id: "CC2103", name: "Plant Maintenance", deptId: "D-PROD", divisionId: "DIV-OPS" },
		{ id: "CC2201", name: "Warehouse", deptId: "D-LOG", divisionId: "DIV-OPS" },
		{ id: "CC3101", name: "General Accounting", deptId: "D-ACC", divisionId: "DIV-CORP" },
		{ id: "CC3201", name: "IT Infrastructure", deptId: "D-IT", divisionId: "DIV-CORP" },
		{ id: "CC3202", name: "IT Applications", deptId: "D-IT", divisionId: "DIV-CORP" },
	],
};

export const GL_ACCOUNTS = [
	{ code: "510100", name: "Salaries & Wages" },
	{ code: "510200", name: "Overtime" },
	{ code: "520100", name: "Travel Expense" },
	{ code: "520200", name: "Training Expense" },
	{ code: "530100", name: "Office Supplies" },
	{ code: "530200", name: "Factory Consumables" },
	{ code: "540100", name: "Repair & Maintenance" },
	{ code: "540200", name: "Utilities" },
	{ code: "550100", name: "Software License" },
	{ code: "550200", name: "IT Service Fee" },
	{ code: "560100", name: "Consulting & Professional Fee" },
	{ code: "570100", name: "Safety & Environment" },
	{ code: "580100", name: "Freight & Transportation" },
	{ code: "160100", name: "Machinery & Equipment (CAPEX)" },
	{ code: "160200", name: "Computer Equipment (CAPEX)" },
	{ code: "160300", name: "Tools & Jigs (CAPEX)" },
];

// ---------------------------------------------------------------- Category tree
// [id(code), name, parentCode, scope, ownerDeptId, glCode, poolOwnerCostCenterId]
const CAT_ROWS = [
	["10", "Operating Expense", null, "SHARED_DEF", null, null],
	["10-01", "Travel & Training", "10", "SHARED_DEF", null, null],
	["10-01-01", "Domestic Travel", "10-01", "SHARED_DEF", null, "520100"],
	["10-01-02", "Overseas Travel", "10-01", "SHARED_DEF", null, "520100"],
	["10-01-03", "Training & Seminar", "10-01", "SHARED_DEF", null, "520200"],
	["10-02", "Supplies", "10", "SHARED_DEF", null, null],
	["10-02-01", "Office Supplies", "10-02", "SHARED_DEF", null, "530100"],
	["10-02-02", "Production Consumables", "10-02", "DEPT", "D-PROD", null],
	["10-02-02-01", "Welding Consumables", "10-02-02", "DEPT", "D-PROD", "530200"],
	["10-02-02-02", "Lubricants & Oils", "10-02-02", "DEPT", "D-PROD", "530200"],
	["10-02-03", "Lab Consumables", "10-02", "DEPT", "D-RND", "530200"],
	["10-03", "Plant Maintenance", "10", "DEPT", "D-PROD", null],
	["10-03-01", "Machine Repair", "10-03", "DEPT", "D-PROD", "540100"],
	["10-03-02", "Preventive Maintenance", "10-03", "DEPT", "D-PROD", "540100"],
	["10-04", "Quality Testing", "10", "DEPT", "D-QA", null],
	["10-04-01", "External Calibration", "10-04", "DEPT", "D-QA", "560100"],
	["10-04-02", "Inspection Gauges", "10-04", "DEPT", "D-QA", null],
	["10-05", "Corporate Shared Pool", "10", "SHARED_POOL", null, null],
	["10-05-01", "Company Safety Program", "10-05", "SHARED_POOL", "D-PROD", "570100", "CC2103"],
	["10-05-02", "Corporate Training Pool", "10-05", "SHARED_POOL", "D-ACC", "520200", "CC3101"],
	["10-05-03", "Audit & Consulting Pool", "10-05", "SHARED_POOL", "D-ACC", "560100", "CC3101"],
	["10-06", "Logistics", "10", "DEPT", "D-LOG", null],
	["10-06-01", "Freight & Transport", "10-06", "DEPT", "D-LOG", null],
	["10-06-02", "Packaging Materials", "10-06", "DEPT", "D-LOG", "530200"],
	["10-07", "Accounting Operations", "10", "DEPT", "D-ACC", null],
	["10-07-01", "External Audit Fee", "10-07", "DEPT", "D-ACC", "560100"],
	["20", "Capital Expenditure", null, "SHARED_DEF", null, null],
	["20-01", "Production Machinery", "20", "DEPT", "D-PROD", null],
	["20-01-01", "Production Equipment", "20-01", "DEPT", "D-PROD", "160100"],
	["20-01-02", "Tools & Jigs", "20-01", "DEPT", "D-PROD", "160300"],
	["20-02", "R&D Equipment", "20", "DEPT", "D-RND", null],
	["20-02-01", "Test Benches", "20-02", "DEPT", "D-RND", "160100"],
	["20-02-02", "Prototype Tooling", "20-02", "DEPT", "D-RND", null],
	["20-03", "Computer Hardware", "20", "SHARED_DEF", null, null],
	["20-03-01", "PC & Notebook", "20-03", "SHARED_DEF", null, "160200"],
	["20-03-02", "Servers & Network", "20-03", "DEPT", "D-IT", "160200"],
	["30", "IT & Digital", null, "SHARED_DEF", null, null],
	["30-01", "Software", "30", "SHARED_DEF", null, null],
	["30-01-01", "Software License", "30-01", "SHARED_DEF", null, "550100"],
	["30-01-02", "Cloud Subscription", "30-01", "DEPT", "D-IT", "550100"],
	["30-02", "IT Services", "30", "DEPT", "D-IT", null],
	["30-02-01", "System Development", "30-02", "DEPT", "D-IT", "550200"],
	["30-02-02", "IT Outsource Support", "30-02", "DEPT", "D-IT", null],
	["30-03", "Enterprise License Pool", "30", "SHARED_POOL", "D-IT", "550100", "CC3201"],
];

export function buildCategories() {
	const rows = CAT_ROWS.map(([code, name, parentCode, scope, ownerDeptId, glAccountCode, poolOwnerCostCenterId]) => ({
		id: `CAT-${code}`,
		code,
		name,
		parentId: parentCode ? `CAT-${parentCode}` : null,
		mainTypeCode: code.slice(0, 2),
		scope,
		ownerDeptId,
		poolOwnerCostCenterId: poolOwnerCostCenterId || null,
		glAccountCode: glAccountCode || null,
		isActive: true,
		createdBy: "SYSTEM",
		updatedAt: "2026-01-05T09:00:00+07:00",
	}));
	return rows;
}

/** Leaf = active node without active children. */
export function leafIds(categories) {
	const parents = new Set(categories.filter((c) => c.isActive && c.parentId).map((c) => c.parentId));
	return new Set(categories.filter((c) => c.isActive && !parents.has(c.id)).map((c) => c.id));
}

/** Leaf categories a cost center budgets for: SHARED_DEF leaves + own DEPT leaves + pools it owns. */
export function applicableLeaves(categories, costCenter) {
	const leaves = leafIds(categories);
	return categories.filter((c) => {
		if (!leaves.has(c.id)) return false;
		if (c.scope === "SHARED_DEF") return true;
		if (c.scope === "DEPT") return c.ownerDeptId === costCenter.deptId;
		if (c.scope === "SHARED_POOL") return c.poolOwnerCostCenterId === costCenter.id;
		return false;
	});
}

// ---------------------------------------------------------------- Cycles
export function buildCycles() {
	const c = (fy, type, status, lockedUntilMonth, windowStart, windowEnd) => ({
		id: `FY${fy}-${type}`,
		fiscalYear: fy,
		cycleType: type,
		status,
		lockedUntilMonth,
		windowStart,
		windowEnd,
		updatedBy: "ACC-001",
		updatedAt: `${windowStart}T08:30:00+07:00`,
	});
	return [
		c(2025, "OB", "CLOSED", 0, "2025-01-06", "2025-03-31"),
		c(2025, "MYR", "CLOSED", 3, "2025-06-02", "2025-07-31"),
		c(2025, "FYR", "CLOSED", 7, "2025-10-01", "2025-11-28"),
		c(2026, "OB", "CLOSED", 0, "2026-01-05", "2026-03-31"),
		c(2026, "MYR", "CLOSED", 3, "2026-06-01", "2026-07-31"),
		c(2026, "FYR", "OPEN", 7, "2026-10-01", "2026-12-31"),
	];
}

// ---------------------------------------------------------------- Amount generators
const BASE_BY_TYPE = { 10: [80_000, 900_000], 20: [400_000, 4_000_000], 30: [150_000, 1_500_000] };

function spread(rand, annual, lumpy) {
	const w = Array.from({ length: 12 }, () => (lumpy ? (rand() < 0.25 ? 0.5 + rand() : 0) : 0.6 + rand() * 0.8));
	if (!w.some(Boolean)) w[Math.floor(rand() * 12)] = 1;
	const total = sum(w);
	return w.map((x) => round100((annual * x) / total));
}

function genObLine(rand, cat) {
	const [lo, hi] = BASE_BY_TYPE[cat.mainTypeCode] || BASE_BY_TYPE[10];
	const annual = lo + rand() * (hi - lo);
	const lumpy = cat.mainTypeCode === "20";
	const y0 = spread(rand, annual, lumpy);
	const y1 = spread(rand, annual * (0.95 + rand() * 0.2), lumpy);
	const grow = (base, n) => round100(base * (1 + (rand() * 0.12 - 0.02)) ** n);
	const y1Total = sum(y1);
	const offsetPool = lumpy ? [1, 2, 3] : [0, 1, 1, 2];
	return {
		categoryId: cat.id,
		y0,
		y1,
		y2: grow(y1Total, 1),
		y3: grow(y1Total, 2),
		y4: grow(y1Total, 3),
		y1RefTotal: null,
		paymentOffset: offsetPool[Math.floor(rand() * offsetPool.length)],
		paymentOverrides: null,
	};
}

const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------- Build everything
export function buildSeed() {
	const rand = mulberry32(20261220);
	const categories = buildCategories();
	const cycles = buildCycles();
	const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
	const { fiscalYear: FY, fiscalMonth: AS_OF } = MOCK_AS_OF;

	const plans = [];
	const forms = [];
	const actuals = {}; // actuals[ccId][catId] = number[12] (only months <= AS_OF filled)
	const transactions = [];
	const priorSpillover = [];
	let runno = 0;
	let txSeq = 0;

	const fyrStatus = {
		CC1101: "IN_REVIEW",
		CC1102: "DRAFT",
		CC1201: "IN_REVIEW",
		CC2101: "DRAFT",
		CC2102: "REJECTED",
		CC2103: "IN_REVIEW",
		CC2201: "APPROVED",
		CC3101: "DRAFT",
		CC3201: "IN_REVIEW",
		CC3202: null, // no FYR plan yet → "Create New Plan" demo
	};

	const makeKey = (fy) => ({
		nno: IEIBR_FORM_NO,
		vorgno: "000101",
		cyear: String(fy).slice(-2),
		cyear2: String(fy),
		runno: ++runno,
	});

	const makeForm = (plan, status, submittedAt, requester) => {
		const key = makeKey(plan.fiscalYear);
		const history = [{ action: "SUBMIT", by: requester, role: "DEPT", at: submittedAt, comment: "Submit budget plan" }];
		let currentStep = 0;
		if (status === "APPROVED") {
			history.push(
				{ action: "APPROVE", by: "Dept Manager", role: "DEPT", at: submittedAt, comment: "OK" },
				{ action: "APPROVE", by: "Division Director", role: "DIVISION", at: submittedAt, comment: "Approved" },
				{ action: "APPROVE", by: "Accounting Manager", role: "ACCOUNTING", at: submittedAt, comment: "Final approval" },
			);
			currentStep = 3;
		} else if (status === "REJECTED") {
			history.push({ action: "REJECT", by: "Division Director", role: "DIVISION", at: submittedAt, comment: "CAPEX timing must move to H2." });
			currentStep = 1;
		} else if (status === "IN_REVIEW") {
			history.push({ action: "APPROVE", by: "Dept Manager", role: "DEPT", at: submittedAt, comment: "Reviewed" });
			currentStep = 1;
		}
		const form = {
			key,
			planId: plan.id,
			fiscalYear: plan.fiscalYear,
			cycleType: plan.cycleType,
			costCenterId: plan.costCenterId,
			deptId: plan.deptId,
			divisionId: plan.divisionId,
			status,
			requester,
			remarks: `${plan.cycleType} FY${plan.fiscalYear} budget for ${plan.costCenterId}`,
			submittedAt,
			approvalSteps: ["Dept Manager", "Division Director", "Accounting Manager"],
			currentStep,
			history,
			lines: clone(plan.lines),
		};
		forms.push(form);
		return key;
	};

	const totalsOf = (lines) => ({
		y0: sum(lines.map((l) => sum(l.y0))),
		y1: sum(lines.map((l) => sum(l.y1))),
		y2: sum(lines.map((l) => l.y2)),
		y3: sum(lines.map((l) => l.y3)),
		y4: sum(lines.map((l) => l.y4)),
	});

	ORG.costCenters.forEach((cc, ccIdx) => {
		const leaves = applicableLeaves(categories, cc);
		const requester = `${24100 + ccIdx}`;
		const base = { fiscalYear: FY, costCenterId: cc.id, deptId: cc.deptId, divisionId: cc.divisionId, createdBy: requester };

		// ---- OB (approved)
		const obLines = leaves.map((cat) => genObLine(rand, cat));
		if (obLines[1]) {
			// manual override demo: split payment of 2nd line's Y0 into two installments
			const l = obLines[1];
			const half = round100(sum(l.y0) / 2);
			l.paymentOverrides = [
				{ fiscalYear: FY, fiscalMonth: 6, amount: half },
				{ fiscalYear: FY + 1, fiscalMonth: 1, amount: sum(l.y0) - half },
			];
		}
		const ob = {
			...base,
			id: `PLN-${FY}-OB-${cc.id}`,
			cycleType: "OB",
			status: "APPROVED",
			isSnapshot: true,
			lockedUntilMonth: 0,
			lines: obLines,
			updatedAt: "2026-03-20T10:00:00+07:00",
		};
		ob.formKey = makeForm(ob, "APPROVED", "2026-03-10T09:00:00+07:00", requester);
		ob.totals = totalsOf(ob.lines);
		plans.push(ob);

		// ---- Actuals per leaf (some lines intentionally over YTD budget → warnings)
		actuals[cc.id] = {};
		obLines.forEach((l) => {
			const hot = rand() < 0.18;
			actuals[cc.id][l.categoryId] = l.y0.map((v, i) =>
				i < AS_OF ? round100(v * (hot ? 1.15 + rand() * 0.25 : 0.7 + rand() * 0.3)) : 0,
			);
		});

		// ---- MYR (approved): lock M1–M3 to actual, re-forecast M4–M12; Y1–Y4 unchanged
		const myrLines = clone(obLines).map((l) => {
			const act = actuals[cc.id][l.categoryId];
			l.y0 = l.y0.map((v, i) => (i < 3 ? act[i] : round100(v * (0.9 + rand() * 0.25))));
			return l;
		});
		const myr = {
			...base,
			id: `PLN-${FY}-MYR-${cc.id}`,
			cycleType: "MYR",
			status: "APPROVED",
			isSnapshot: true,
			lockedUntilMonth: 3,
			lines: myrLines,
			updatedAt: "2026-07-25T10:00:00+07:00",
		};
		myr.formKey = makeForm(myr, "APPROVED", "2026-07-15T09:00:00+07:00", requester);
		myr.totals = totalsOf(myr.lines);
		plans.push(myr);

		// ---- FYR (mixed statuses): lock M1–M7 to actual
		const status = fyrStatus[cc.id];
		if (status) {
			const fyrLines = clone(myrLines).map((l) => {
				const act = actuals[cc.id][l.categoryId];
				l.y0 = l.y0.map((v, i) => (i < 7 ? act[i] : round100(v * (0.9 + rand() * 0.2))));
				return l;
			});
			const fyr = {
				...base,
				id: `PLN-${FY}-FYR-${cc.id}`,
				cycleType: "FYR",
				status,
				isSnapshot: status === "APPROVED",
				lockedUntilMonth: 7,
				lines: fyrLines,
				formKey: null,
				updatedAt: "2026-11-18T14:20:00+07:00",
			};
			if (status !== "DRAFT") fyr.formKey = makeForm(fyr, status, "2026-11-20T09:00:00+07:00", requester);
			fyr.totals = totalsOf(fyr.lines);
			plans.push(fyr);
		}

		// ---- FY2025 spillover payments landing in FY2026 Apr–Jun (cash-flow report)
		leaves.slice(0, 3).forEach((cat, i) => {
			priorSpillover.push({
				sourceFiscalYear: FY - 1,
				costCenterId: cc.id,
				categoryId: cat.id,
				fiscalYear: FY,
				fiscalMonth: i + 1,
				amount: round100(20_000 + rand() * 180_000),
			});
		});
	});

	// ---- Transactions (PR/PO commitment open, GR/INV actual) — FY2026 M1..AS_OF
	const currencies = [
		{ code: "THB", rate: 1 },
		{ code: "USD", rate: 35.2 },
		{ code: "JPY", rate: 0.236 },
	];
	const pickConsumer = (cat, ownerCc) => {
		if (cat.scope !== "SHARED_POOL") return ownerCc;
		return ORG.costCenters[Math.floor(rand() * ORG.costCenters.length)].id;
	};
	const ccPlanActive = (ccId) => plans.find((p) => p.costCenterId === ccId && p.cycleType === (fyrStatus[ccId] === "APPROVED" ? "FYR" : "MYR"));

	ORG.costCenters.forEach((cc) => {
		const active = ccPlanActive(cc.id);
		Object.entries(actuals[cc.id]).forEach(([catId, months]) => {
			const cat = catById[catId];
			const line = active.lines.find((l) => l.categoryId === catId);
			let cumulative = 0;
			for (let m = 1; m <= AS_OF; m++) {
				const amt = months[m - 1];
				if (!amt) continue;
				const parts = cat.scope === "SHARED_POOL" ? 3 : rand() < 0.5 ? 2 : 1;
				let remain = amt;
				for (let p = 0; p < parts; p++) {
					const part = p === parts - 1 ? remain : round100(amt / parts);
					remain -= part;
					const cur = cat.mainTypeCode !== "10" && rand() < 0.25 ? currencies[1 + Math.floor(rand() * 2)] : currencies[0];
					cumulative += part;
					const ytdBudget = sumYtd(line.y0, m);
					const cal = m >= 10 ? FY + 1 : FY;
					const calMonth = ((m + 2) % 12) + 1;
					const day = 1 + Math.floor(rand() * 27);
					const docType = rand() < 0.5 ? "GR" : "INV";
					transactions.push({
						id: `TX-${String(++txSeq).padStart(5, "0")}`,
						refDocType: docType,
						refDocNo: `${docType}${cal % 100}${String(calMonth).padStart(2, "0")}-${String(txSeq).padStart(4, "0")}`,
						date: `${cal}-${String(calMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
						fiscalYear: FY,
						fiscalMonth: m,
						categoryId: catId,
						ownerCostCenterId: cc.id,
						consumerCostCenterId: pickConsumer(cat, cc.id),
						txType: "ACTUAL",
						currency: cur.code,
						fxRate: cur.rate,
						amountOrig: Math.round((part / cur.rate) * 100) / 100,
						amountThb: part,
						createdBy: `${24100 + Math.floor(rand() * 50)}`,
						ytdWarning: cumulative > ytdBudget,
					});
				}
			}
			// open commitments (PR/PO not yet received) in M8–M9
			if (rand() < 0.55) {
				const m = AS_OF - Math.floor(rand() * 2);
				const amt = round100(sum(line.y0) * (0.03 + rand() * 0.12));
				const cur = cat.mainTypeCode === "20" && rand() < 0.4 ? currencies[1] : currencies[0];
				const docType = rand() < 0.4 ? "PR" : "PO";
				const ytdUsed = sumYtd(months, m) + amt;
				const cal = m >= 10 ? FY + 1 : FY;
				const calMonth = ((m + 2) % 12) + 1;
				transactions.push({
					id: `TX-${String(++txSeq).padStart(5, "0")}`,
					refDocType: docType,
					refDocNo: `${docType}${cal % 100}${String(calMonth).padStart(2, "0")}-${String(txSeq).padStart(4, "0")}`,
					date: `${cal}-${String(calMonth).padStart(2, "0")}-${String(5 + Math.floor(rand() * 20)).padStart(2, "0")}`,
					fiscalYear: FY,
					fiscalMonth: m,
					categoryId: catId,
					ownerCostCenterId: cc.id,
					consumerCostCenterId: pickConsumer(cat, cc.id),
					txType: "COMMITMENT",
					currency: cur.code,
					fxRate: cur.rate,
					amountOrig: Math.round((amt / cur.rate) * 100) / 100,
					amountThb: amt,
					createdBy: `${24100 + Math.floor(rand() * 50)}`,
					ytdWarning: ytdUsed > sumYtd(line.y0, m),
				});
			}
		});
	});

	return {
		schemaVersion: MOCK_SCHEMA_VERSION,
		asOf: MOCK_AS_OF,
		org: clone(ORG),
		glAccounts: clone(GL_ACCOUNTS),
		categories,
		cycles,
		plans,
		forms,
		actuals,
		transactions,
		priorSpillover,
		seq: { runno, tx: txSeq, category: 0 },
	};
}
