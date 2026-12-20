/**
 * MOCK ONLY — In-memory/localStorage implementation of the Budget REST API.
 * Every route mirrors the planned backend endpoint (method + path + response DTO), see
 * ACTION_PLAN appendix. On real-API cutover delete this folder and set `USE_MOCK = false`
 * in `services/budgetApi.js` — no view changes needed.
 *
 * Response envelope (same as planned NestJS API): `{ status: true, data }`; errors throw
 * `{ status:false, code, message, httpStatus }`.
 */
import { buildSeed, applicableLeaves, leafIds, MOCK_SCHEMA_VERSION, IEBGP_FORM_NO } from "./budgetMockData.js";
import { getCurrentUser, inScope, can } from "../utils/roleGuard.js";
import { sum, sumYtd, effectivePaymentPlan, HORIZON_KEYS } from "../utils/fiscalCalendar.js";

const STORAGE_KEY = "budget_mock_db";
const LATENCY_MS = [120, 320];
let db = null;

// ---------------------------------------------------------------- store
function load() {
	if (db) return db;
	try {
		const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : null;
		db = parsed?.schemaVersion === MOCK_SCHEMA_VERSION ? parsed : buildSeed();
	} catch {
		db = buildSeed();
	}
	persist();
	return db;
}

function persist() {
	try {
		globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(db));
	} catch {
		// quota exceeded → keep working in memory
	}
}

/** Reset the mock database to the original seed (used by the Role Switcher "Reset" button). */
export function resetMockDb() {
	db = buildSeed();
	persist();
	return db;
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const nowIso = () => new Date().toISOString();

class MockHttpError extends Error {
	constructor(httpStatus, code, message, extra = {}) {
		super(message);
		Object.assign(this, { status: false, httpStatus, code, ...extra });
	}
}
const fail = (httpStatus, code, message, extra) => {
	throw new MockHttpError(httpStatus, code, message, extra);
};
const requireCap = (user, cap) => {
	if (!can(user, cap)) fail(403, "FORBIDDEN", `Role ${user.role} is not allowed to perform this action.`);
};

// ---------------------------------------------------------------- domain helpers
const ccById = (id) => db.org.costCenters.find((c) => c.id === id);
const catById = (id) => db.categories.find((c) => c.id === id);
const glName = (code) => db.glAccounts.find((g) => g.code === code)?.name || null;
const sameKey = (a, b) =>
	a && b && String(a.nno) === String(b.nno) && String(a.vorgno) === String(b.vorgno) && String(a.cyear) === String(b.cyear) && String(a.cyear2) === String(b.cyear2) && Number(a.runno) === Number(b.runno);

const totalsOf = (lines = []) => ({
	y0: sum(lines.map((l) => sum(l.y0))),
	y1: sum(lines.map((l) => sum(l.y1))),
	y2: sum(lines.map((l) => l.y2)),
	y3: sum(lines.map((l) => l.y3)),
	y4: sum(lines.map((l) => l.y4)),
});

/** Apply org filters (divisionId/deptId/costCenterId) + role scope to rows carrying org ids. */
function orgFilter(user, q = {}) {
	return (row) =>
		inScope(user, row) &&
		(!q.divisionId || row.divisionId === q.divisionId) &&
		(!q.deptId || row.deptId === q.deptId) &&
		(!q.costCenterId || row.costCenterId === q.costCenterId);
}

const CYCLE_ORDER = { OB: 1, MYR: 2, FYR: 3 };

/** Active (published) BUDGET_PLAN per CC for a FY = latest APPROVED cycle. */
function activePlans(fy) {
	const map = new Map();
	db.plans
		.filter((p) => p.fiscalYear === fy && p.status === "APPROVED")
		.forEach((p) => {
			const cur = map.get(p.costCenterId);
			if (!cur || CYCLE_ORDER[p.cycleType] > CYCLE_ORDER[cur.cycleType]) map.set(p.costCenterId, p);
		});
	return [...map.values()];
}

/** IEBGP_* IN_REVIEW forms (never DRAFT/REJECTED) — for the `Include In Review` preview (spec §7.1). */
const inReviewForms = (fy) => db.forms.filter((f) => f.fiscalYear === fy && f.status === "IN_REVIEW");

const txOf = (fy) => db.transactions.filter((t) => t.fiscalYear === fy);

function monthlyTx(txs, type) {
	const arr = Array(12).fill(0);
	txs.filter((t) => t.txType === type).forEach((t) => (arr[t.fiscalMonth - 1] += t.amountThb));
	return arr;
}

function lineMeta(costCenterId, categoryId) {
	const cc = ccById(costCenterId) || {};
	const cat = catById(categoryId) || {};
	return {
		costCenterId,
		costCenterName: cc.name,
		deptId: cc.deptId,
		divisionId: cc.divisionId,
		categoryId,
		categoryCode: cat.code,
		categoryName: cat.name,
		mainTypeCode: cat.mainTypeCode,
		scope: cat.scope,
		glAccountCode: cat.glAccountCode || null,
	};
}

function openCycle() {
	return db.cycles.find((c) => c.status === "OPEN") || null;
}

function categoryTreeWithMeta() {
	const leaves = leafIds(db.categories);
	const usage = {};
	db.plans.forEach((p) => p.lines.forEach((l) => (usage[l.categoryId] = (usage[l.categoryId] || 0) + 1)));
	return db.categories.map((c) => ({
		...c,
		isLeaf: leaves.has(c.id),
		isMainType: !c.parentId,
		glAccountName: glName(c.glAccountCode),
		budgetLineCount: usage[c.id] || 0,
	}));
}

// ---------------------------------------------------------------- handlers
const H = {};

H["GET /budget/me"] = ({ user }) => user;

H["GET /budget/org"] = () => db.org;

H["GET /budget/gl-accounts"] = () => db.glAccounts;

// ---- Dashboard
H["GET /budget/dashboard"] = ({ user, query }) => {
	const fy = Number(query.fiscalYear) || db.asOf.fiscalYear;
	const asOfMonth = fy === db.asOf.fiscalYear ? db.asOf.fiscalMonth : 12;
	const filt = orgFilter(user, query);
	const plans = activePlans(fy).filter(filt);
	const ccIds = new Set(plans.map((p) => p.costCenterId));
	const txs = txOf(fy).filter((t) => ccIds.has(t.ownerCostCenterId));

	const budgetMonthly = Array(12).fill(0);
	const rows = [];
	plans.forEach((p) =>
		p.lines.forEach((l) => {
			l.y0.forEach((v, i) => (budgetMonthly[i] += v));
			const lt = txs.filter((t) => t.ownerCostCenterId === p.costCenterId && t.categoryId === l.categoryId);
			const commitment = sum(lt.filter((t) => t.txType === "COMMITMENT" && t.fiscalMonth <= asOfMonth).map((t) => t.amountThb));
			const actual = sum(lt.filter((t) => t.txType === "ACTUAL" && t.fiscalMonth <= asOfMonth).map((t) => t.amountThb));
			const ytdBudget = sumYtd(l.y0, asOfMonth);
			if (commitment + actual > ytdBudget) {
				rows.push({ ...lineMeta(p.costCenterId, l.categoryId), ytdBudget, commitment, actual, overAmount: commitment + actual - ytdBudget });
			}
		}),
	);
	const commitmentMonthly = monthlyTx(txs, "COMMITMENT");
	const actualMonthly = monthlyTx(txs, "ACTUAL");
	const annualBudget = sum(budgetMonthly);
	const ytdBudget = sumYtd(budgetMonthly, asOfMonth);
	const commitment = sum(commitmentMonthly);
	const actual = sum(actualMonthly);
	return {
		fiscalYear: fy,
		asOfMonth,
		kpi: {
			annualBudget,
			ytdBudget,
			commitment,
			actual,
			available: annualBudget - commitment - actual,
			ytdAvailable: ytdBudget - commitment - actual,
			utilizationPct: ytdBudget ? ((commitment + actual) / ytdBudget) * 100 : 0,
		},
		monthly: { budget: budgetMonthly, commitment: commitmentMonthly, actual: actualMonthly },
		ytdWarnings: rows.sort((a, b) => b.overAmount - a.overAmount),
		activeCycle: openCycle(),
		planCount: plans.length,
	};
};

// ---- Categories
H["GET /budget/categories"] = ({ query }) => {
	const list = categoryTreeWithMeta();
	return query.includeInactive ? list : list.filter((c) => c.isActive);
};

function assertCategoryPermission(user, cat, parent) {
	if (!parent) return requireCap(user, "manageMainTypes");
	if (cat.scope === "DEPT") {
		if (user.role === "ADMIN") return;
		if (user.role !== "DEPT") fail(403, "FORBIDDEN", "Only departments manage DEPT sub-categories.");
		if (cat.ownerDeptId !== user.deptId) fail(403, "FORBIDDEN", "You can only manage categories of your own department.");
		if (parent.scope === "SHARED_POOL") fail(422, "INVALID_PARENT", "Cannot add department categories under a Shared Pool.");
		if (parent.scope === "DEPT" && parent.ownerDeptId !== user.deptId) fail(403, "FORBIDDEN", "Parent belongs to another department.");
		return;
	}
	requireCap(user, "manageSharedCategories");
	if (cat.scope === "SHARED_POOL" && !cat.poolOwnerCostCenterId && leafCandidate(cat))
		fail(422, "POOL_OWNER_REQUIRED", "Shared Pool requires a Pool Owner cost center.");
}
const leafCandidate = (cat) => !db.categories.some((c) => c.isActive && c.parentId === cat.id);

H["POST /budget/categories"] = ({ user, body }) => {
	const parent = body.parentId ? catById(body.parentId) : null;
	if (body.parentId && !parent) fail(404, "NOT_FOUND", "Parent category not found.");
	const name = String(body.name || "").trim();
	if (!name) fail(422, "VALIDATION", "Category name is required.");

	let code;
	if (!parent) {
		code = String(body.code || "").trim().toUpperCase();
		if (!/^[A-Z0-9]{2}$/.test(code)) fail(422, "VALIDATION", "Main Type code must be exactly 2 characters.");
		if (db.categories.some((c) => c.code === code)) fail(409, "DUPLICATE", `Main Type ${code} already exists.`);
	} else {
		const siblings = db.categories.filter((c) => c.parentId === parent.id);
		const next = Math.max(0, ...siblings.map((s) => Number(s.code.split("-").pop()) || 0)) + 1;
		code = `${parent.code}-${String(next).padStart(2, "0")}`;
	}
	const scope = parent ? body.scope || (user.role === "DEPT" ? "DEPT" : parent.scope) : "SHARED_DEF";
	const cat = {
		id: `CAT-${code}`,
		code,
		name,
		parentId: parent?.id || null,
		mainTypeCode: code.slice(0, 2),
		scope,
		ownerDeptId: scope === "DEPT" ? body.ownerDeptId || user.deptId : scope === "SHARED_POOL" ? ccById(body.poolOwnerCostCenterId)?.deptId || null : null,
		poolOwnerCostCenterId: scope === "SHARED_POOL" ? body.poolOwnerCostCenterId || null : null,
		glAccountCode: null,
		isActive: true,
		createdBy: user.empno,
		updatedAt: nowIso(),
	};
	assertCategoryPermission(user, cat, parent);

	// Guardrail: adding a child turns a Leaf with budget lines into a parent node.
	if (parent && leafCandidate(parent)) {
		const used = db.plans.some((p) => p.lines.some((l) => l.categoryId === parent.id));
		if (used && !body.confirmConvertLeaf) {
			fail(409, "LEAF_HAS_BUDGET", `"${parent.name}" is a Leaf with existing budget lines. Confirm to convert it into a parent.`);
		}
	}
	db.categories.push(cat);
	persist();
	return categoryTreeWithMeta().find((c) => c.id === cat.id);
};

H["PUT /budget/categories/:id"] = ({ user, params, body }) => {
	const cat = catById(params.id);
	if (!cat) fail(404, "NOT_FOUND", "Category not found.");
	const parent = cat.parentId ? catById(cat.parentId) : null;
	assertCategoryPermission(user, { ...cat, ...body }, parent);
	if (body.isActive === false && db.categories.some((c) => c.isActive && c.parentId === cat.id)) {
		fail(422, "HAS_CHILDREN", "Deactivate child categories first.");
	}
	["name", "isActive", "poolOwnerCostCenterId"].forEach((k) => {
		if (body[k] !== undefined) cat[k] = typeof body[k] === "string" ? body[k].trim() : body[k];
	});
	if (cat.scope === "SHARED_POOL" && body.poolOwnerCostCenterId) cat.ownerDeptId = ccById(body.poolOwnerCostCenterId)?.deptId || null;
	cat.updatedAt = nowIso();
	persist();
	return categoryTreeWithMeta().find((c) => c.id === cat.id);
};

// ---- GL mapping (Accounting only, N:1, leaf only)
H["GET /budget/gl-mapping"] = ({ user, query }) => {
	requireCap(user, "manageGlMapping");
	const ownerDivision = (c) => (c.ownerDeptId ? db.org.departments.find((d) => d.id === c.ownerDeptId)?.divisionId : null);
	return categoryTreeWithMeta()
		.filter((c) => c.isActive && c.isLeaf)
		.map((c) => ({ ...c, ownerDivisionId: ownerDivision(c), path: pathOf(c) }))
		.filter((c) => !query.mainTypeCode || c.mainTypeCode === query.mainTypeCode)
		.filter((c) => !query.deptId || c.ownerDeptId === query.deptId)
		.filter((c) => !query.divisionId || c.ownerDivisionId === query.divisionId)
		.filter((c) => !query.status || query.status === "ALL" || (query.status === "MAPPED" ? !!c.glAccountCode : !c.glAccountCode));
};

function pathOf(cat) {
	const names = [];
	let cur = cat;
	while (cur) {
		names.unshift(cur.name);
		cur = cur.parentId ? catById(cur.parentId) : null;
	}
	return names.join(" › ");
}

H["PUT /budget/gl-mapping"] = ({ user, body }) => {
	requireCap(user, "manageGlMapping");
	const ids = Array.isArray(body.categoryIds) ? body.categoryIds : [];
	if (!ids.length) fail(422, "VALIDATION", "Select at least one category.");
	const code = body.glAccountCode || null;
	if (code && !db.glAccounts.some((g) => g.code === code)) fail(422, "VALIDATION", `GL Account ${code} not found.`);
	const leaves = leafIds(db.categories);
	const notLeaf = ids.filter((id) => !leaves.has(id));
	if (notLeaf.length) fail(422, "NOT_LEAF", `Only Leaf categories can be mapped: ${notLeaf.join(", ")}`);
	ids.forEach((id) => {
		const c = catById(id);
		c.glAccountCode = code;
		c.updatedAt = nowIso();
	});
	persist();
	return { updated: ids.length, glAccountCode: code };
};

// ---- Cycles
H["GET /budget/cycles"] = () => [...db.cycles].sort((a, b) => b.fiscalYear - a.fiscalYear || CYCLE_ORDER[a.cycleType] - CYCLE_ORDER[b.cycleType]);

H["POST /budget/cycles"] = ({ user, body }) => {
	requireCap(user, "manageCycles");
	const fy = Number(body.fiscalYear);
	const type = body.cycleType;
	if (!fy || !CYCLE_ORDER[type]) fail(422, "VALIDATION", "fiscalYear and cycleType (OB|MYR|FYR) are required.");
	const locked = Number(body.lockedUntilMonth) || 0;
	if (type !== "OB" && (locked < 1 || locked > 11)) fail(422, "VALIDATION", "locked_until_month (1–11) is required for MYR / FYR.");
	const status = body.status === "OPEN" ? "OPEN" : "CLOSED";
	const id = `FY${fy}-${type}`;
	if (status === "OPEN" && db.cycles.some((c) => c.status === "OPEN" && c.id !== id)) {
		fail(409, "CYCLE_ALREADY_OPEN", "Another cycle is still OPEN. Close it first.");
	}
	let cycle = db.cycles.find((c) => c.id === id);
	if (!cycle) {
		cycle = { id, fiscalYear: fy, cycleType: type };
		db.cycles.push(cycle);
	}
	Object.assign(cycle, {
		status,
		lockedUntilMonth: type === "OB" ? 0 : locked,
		windowStart: body.windowStart || cycle.windowStart || null,
		windowEnd: body.windowEnd || cycle.windowEnd || null,
		updatedBy: user.empno,
		updatedAt: nowIso(),
	});
	persist();
	return cycle;
};

/** OB Annual Roll-over (spec §2.4). `body.preview = true` returns the summary without writing. */
H["POST /budget/cycles/:fy/rollover"] = ({ user, params, body }) => {
	requireCap(user, "manageCycles");
	const fy = Number(params.fy);
	const prevOb = db.plans.filter((p) => p.fiscalYear === fy - 1 && p.cycleType === "OB" && p.status === "APPROVED");
	if (!prevOb.length) fail(422, "NO_SOURCE", `No approved OB plans found for FY${fy - 1}.`);
	if (!body.preview && db.plans.some((p) => p.fiscalYear === fy && p.cycleType === "OB")) {
		fail(409, "ALREADY_ROLLED", `OB FY${fy} plans already exist.`);
	}
	const rolled = prevOb.map((src) => {
		const lines = src.lines.map((l) => ({
			categoryId: l.categoryId,
			y0: [...l.y1],
			y1: Array(12).fill(0),
			y1RefTotal: l.y2,
			y2: l.y3,
			y3: l.y4,
			y4: 0,
			paymentOffset: l.paymentOffset,
			paymentOverrides: null,
		}));
		return {
			id: `PLN-${fy}-OB-${src.costCenterId}`,
			fiscalYear: fy,
			cycleType: "OB",
			costCenterId: src.costCenterId,
			deptId: src.deptId,
			divisionId: src.divisionId,
			status: "DRAFT",
			isSnapshot: false,
			lockedUntilMonth: 0,
			formKey: null,
			rolledFrom: src.id,
			createdBy: user.empno,
			updatedAt: nowIso(),
			lines,
			totals: totalsOf(lines),
		};
	});
	const summary = {
		fiscalYear: fy,
		sourceFiscalYear: fy - 1,
		planCount: rolled.length,
		mapping: [
			{ to: "Y0 (monthly)", from: `Y1 of OB FY${fy - 1}`, amount: sum(rolled.map((p) => p.totals.y0)) },
			{ to: "Y1 (Reference Total only)", from: `Y2 of OB FY${fy - 1}`, amount: sum(rolled.flatMap((p) => p.lines.map((l) => l.y1RefTotal))) },
			{ to: "Y2", from: `Y3 of OB FY${fy - 1}`, amount: sum(rolled.map((p) => p.totals.y2)) },
			{ to: "Y3", from: `Y4 of OB FY${fy - 1}`, amount: sum(rolled.map((p) => p.totals.y3)) },
			{ to: "Y4", from: "— (blank)", amount: 0 },
		],
	};
	if (body.preview) return { preview: true, ...summary };

	db.plans.push(...rolled);
	if (!db.cycles.some((c) => c.id === `FY${fy}-OB`)) {
		db.cycles.push({ id: `FY${fy}-OB`, fiscalYear: fy, cycleType: "OB", status: "CLOSED", lockedUntilMonth: 0, windowStart: `${fy}-01-05`, windowEnd: `${fy}-03-31`, updatedBy: user.empno, updatedAt: nowIso() });
	}
	persist();
	return { preview: false, ...summary };
};

// ---- Plans
const planSummary = (p) => {
	const { lines, ...rest } = p;
	const cc = ccById(p.costCenterId);
	return { ...rest, costCenterName: cc?.name, lineCount: lines.length, totals: totalsOf(lines) };
};

H["GET /budget/plans"] = ({ user, query }) =>
	db.plans
		.filter(orgFilter(user, query))
		.filter((p) => !query.fiscalYear || p.fiscalYear === Number(query.fiscalYear))
		.filter((p) => !query.cycleType || p.cycleType === query.cycleType)
		.filter((p) => !query.status || p.status === query.status)
		.map(planSummary)
		.sort((a, b) => b.fiscalYear - a.fiscalYear || CYCLE_ORDER[b.cycleType] - CYCLE_ORDER[a.cycleType] || a.costCenterId.localeCompare(b.costCenterId));

function previousApproved(plan) {
	const prevType = plan.cycleType === "FYR" ? "MYR" : plan.cycleType === "MYR" ? "OB" : null;
	if (!prevType) return db.plans.find((p) => p.fiscalYear === plan.fiscalYear - 1 && p.cycleType === "OB" && p.costCenterId === plan.costCenterId && p.status === "APPROVED") || null;
	return db.plans.find((p) => p.fiscalYear === plan.fiscalYear && p.cycleType === prevType && p.costCenterId === plan.costCenterId && p.status === "APPROVED") || null;
}

function planEditable(user, plan) {
	const cycle = db.cycles.find((c) => c.id === `FY${plan.fiscalYear}-${plan.cycleType}`);
	return (
		can(user, "editPlan") &&
		user.costCenterId === plan.costCenterId &&
		["DRAFT", "REJECTED"].includes(plan.status) &&
		cycle?.status === "OPEN"
	);
}

H["GET /budget/plans/:id"] = ({ user, params }) => {
	const plan = db.plans.find((p) => p.id === params.id);
	if (!plan) fail(404, "NOT_FOUND", "Plan not found.");
	if (!inScope(user, plan)) fail(403, "FORBIDDEN", "Plan is outside your scope.");
	const cycle = db.cycles.find((c) => c.id === `FY${plan.fiscalYear}-${plan.cycleType}`) || null;
	const tree = categoryTreeWithMeta();
	const used = new Set(plan.lines.map((l) => l.categoryId));
	const needed = new Set();
	used.forEach((id) => {
		let cur = tree.find((c) => c.id === id);
		while (cur) {
			needed.add(cur.id);
			cur = cur.parentId ? tree.find((c) => c.id === cur.parentId) : null;
		}
	});
	const prev = previousApproved(plan);
	return {
		plan: { ...clone(plan), costCenterName: ccById(plan.costCenterId)?.name, totals: totalsOf(plan.lines) },
		cycle,
		categories: tree.filter((c) => needed.has(c.id)),
		actuals: clone(db.actuals[plan.costCenterId] || {}),
		editable: planEditable(user, plan),
		editableYears: plan.cycleType === "OB" ? HORIZON_KEYS : ["Y0"],
		previousApproved: prev ? { id: prev.id, cycleType: prev.cycleType, fiscalYear: prev.fiscalYear, lines: clone(prev.lines), totals: totalsOf(prev.lines) } : null,
	};
};

H["POST /budget/plans"] = ({ user, body }) => {
	requireCap(user, "editPlan");
	const fy = Number(body.fiscalYear);
	const type = body.cycleType;
	const ccId = body.costCenterId || user.costCenterId;
	if (ccId !== user.costCenterId) fail(403, "FORBIDDEN", "You can only create plans for your own cost center.");
	const cycle = db.cycles.find((c) => c.id === `FY${fy}-${type}` && c.status === "OPEN");
	if (!cycle) fail(422, "CYCLE_NOT_OPEN", `Cycle ${type} FY${fy} is not open.`);
	const id = `PLN-${fy}-${type}-${ccId}`;
	if (db.plans.some((p) => p.id === id)) fail(409, "DUPLICATE", "A plan for this cycle already exists.");
	const cc = ccById(ccId);
	const prevType = type === "FYR" ? "MYR" : type === "MYR" ? "OB" : null;
	const base = prevType ? db.plans.find((p) => p.fiscalYear === fy && p.cycleType === prevType && p.costCenterId === ccId && p.status === "APPROVED") : null;
	const act = db.actuals[ccId] || {};
	const lines = base
		? clone(base.lines).map((l) => ({ ...l, y0: l.y0.map((v, i) => (i < cycle.lockedUntilMonth ? act[l.categoryId]?.[i] || 0 : v)) }))
		: applicableLeaves(db.categories, cc).map((c) => ({ categoryId: c.id, y0: Array(12).fill(0), y1: Array(12).fill(0), y2: 0, y3: 0, y4: 0, y1RefTotal: null, paymentOffset: 1, paymentOverrides: null }));
	const plan = {
		id,
		fiscalYear: fy,
		cycleType: type,
		costCenterId: ccId,
		deptId: cc.deptId,
		divisionId: cc.divisionId,
		status: "DRAFT",
		isSnapshot: false,
		lockedUntilMonth: cycle.lockedUntilMonth,
		formKey: null,
		createdBy: user.empno,
		updatedAt: nowIso(),
		lines,
	};
	plan.totals = totalsOf(lines);
	db.plans.push(plan);
	persist();
	return planSummary(plan);
};

/** Server-side validation shared by Save Draft and Excel import. Returns { errors, lines } with locked months enforced. */
function validateLines(plan, inputLines) {
	const errors = [];
	const leaves = leafIds(db.categories);
	const act = db.actuals[plan.costCenterId] || {};
	const existing = new Map(plan.lines.map((l) => [l.categoryId, l]));
	const yearsEditable = plan.cycleType === "OB" ? HORIZON_KEYS : ["Y0"];
	const num = (v) => (v === "" || v === null || v === undefined ? 0 : Number(v));
	const out = (inputLines || []).map((l, idx) => {
		const row = idx + 1;
		if (!leaves.has(l.categoryId)) errors.push({ row, categoryId: l.categoryId, message: "Not a Leaf category (input allowed on Leaf only)." });
		const prev = existing.get(l.categoryId);
		const clean = {
			categoryId: l.categoryId,
			y0: Array.from({ length: 12 }, (_, i) => num(l.y0?.[i])),
			y1: Array.from({ length: 12 }, (_, i) => num(l.y1?.[i])),
			y2: num(l.y2),
			y3: num(l.y3),
			y4: num(l.y4),
			y1RefTotal: prev?.y1RefTotal ?? l.y1RefTotal ?? null,
			paymentOffset: [0, 1, 2, 3].includes(Number(l.paymentOffset)) ? Number(l.paymentOffset) : 1,
			paymentOverrides: Array.isArray(l.paymentOverrides) && l.paymentOverrides.length ? l.paymentOverrides : null,
		};
		const allNums = [...clean.y0, ...clean.y1, clean.y2, clean.y3, clean.y4];
		if (allNums.some((v) => Number.isNaN(v))) errors.push({ row, categoryId: l.categoryId, message: "Non-numeric value." });
		if (allNums.some((v) => v < 0)) errors.push({ row, categoryId: l.categoryId, message: "Negative value." });
		for (let m = 1; m <= plan.lockedUntilMonth; m++) {
			const a = act[l.categoryId]?.[m - 1] || 0;
			if (l.y0?.[m - 1] !== undefined && num(l.y0[m - 1]) !== a) errors.push({ row, categoryId: l.categoryId, month: m, message: `Month ${m} is locked to Actual.` });
			clean.y0[m - 1] = a;
		}
		if (!yearsEditable.includes("Y1") && prev) {
			Object.assign(clean, { y1: [...prev.y1], y2: prev.y2, y3: prev.y3, y4: prev.y4 });
		}
		return clean;
	});
	return { errors, lines: out };
}

H["PUT /budget/plans/:id"] = ({ user, params, body }) => {
	const plan = db.plans.find((p) => p.id === params.id);
	if (!plan) fail(404, "NOT_FOUND", "Plan not found.");
	if (!planEditable(user, plan)) fail(403, "NOT_EDITABLE", "Plan is not editable (status/cycle/role).");
	const { errors, lines } = validateLines(plan, body.lines);
	const blocking = errors.filter((e) => !e.month); // locked months are silently enforced
	if (blocking.length) fail(422, "VALIDATION", "Plan contains invalid rows.", { errors: blocking });
	plan.lines = lines;
	plan.status = "DRAFT";
	plan.updatedAt = nowIso();
	plan.totals = totalsOf(lines);
	persist();
	return planSummary(plan);
};

H["GET /budget/plans/:id/export"] = (ctx) => H["GET /budget/plans/:id"](ctx);

H["POST /budget/plans/:id/import"] = ({ user, params, body }) => {
	const plan = db.plans.find((p) => p.id === params.id);
	if (!plan) fail(404, "NOT_FOUND", "Plan not found.");
	if (!planEditable(user, plan)) fail(403, "NOT_EDITABLE", "Plan is not editable.");
	const { errors, lines } = validateLines(plan, body.lines);
	return { valid: errors.length === 0, errors, lines };
};

// ---- IEBGP_ approval forms
H["POST /budget/forms/iebgp"] = ({ user, body }) => {
	requireCap(user, "submitPlan");
	const plan = db.plans.find((p) => p.id === body.planId);
	if (!plan) fail(404, "NOT_FOUND", "Plan not found.");
	if (!planEditable(user, plan)) fail(403, "NOT_EDITABLE", "Plan cannot be submitted.");
	db.seq.runno += 1;
	const key = body.key || { nno: IEBGP_FORM_NO, vorgno: "000101", cyear: String(plan.fiscalYear).slice(-2), cyear2: String(plan.fiscalYear), runno: db.seq.runno };
	const form = {
		key,
		planId: plan.id,
		fiscalYear: plan.fiscalYear,
		cycleType: plan.cycleType,
		costCenterId: plan.costCenterId,
		deptId: plan.deptId,
		divisionId: plan.divisionId,
		status: "IN_REVIEW",
		requester: user.empno,
		remarks: body.remarks || "",
		attachments: body.attachments || [],
		submittedAt: nowIso(),
		approvalSteps: ["Dept Manager", "Division Director", "Accounting Manager"],
		currentStep: 0,
		history: [{ action: "SUBMIT", by: user.empno, role: user.role, at: nowIso(), comment: body.remarks || "" }],
		header: body.header || null,
		lines: clone(body.lines || plan.lines),
		paymentPlans: body.paymentPlans || null,
	};
	db.forms.push(form);
	plan.status = "IN_REVIEW";
	plan.formKey = key;
	plan.updatedAt = nowIso();
	persist();
	return { key, status: form.status };
};

const findForm = (p) => db.forms.find((f) => sameKey(f.key, p));

H["GET /budget/forms/iebgp/:nno/:vorgno/:cyear/:cyear2/:runno"] = ({ user, params }) => {
	const form = findForm(params);
	if (!form) fail(404, "NOT_FOUND", "IEBGP form not found.");
	if (!inScope(user, form)) fail(403, "FORBIDDEN", "Form is outside your scope.");
	const plan = db.plans.find((p) => p.id === form.planId);
	const prev = plan ? previousApproved(plan) : null;
	const tree = categoryTreeWithMeta();
	return {
		form: { ...clone(form), costCenterName: ccById(form.costCenterId)?.name, totals: totalsOf(form.lines) },
		categories: tree,
		previousApproved: prev ? { id: prev.id, cycleType: prev.cycleType, lines: clone(prev.lines), totals: totalsOf(prev.lines) } : null,
		canAct: form.status === "IN_REVIEW" && can(user, "approveForm"),
	};
};

H["POST /budget/forms/iebgp/:nno/:vorgno/:cyear/:cyear2/:runno"] = ({ user, params, body }) => {
	const form = findForm(params);
	if (!form) fail(404, "NOT_FOUND", "IEBGP form not found.");
	requireCap(user, "approveForm");
	if (form.status !== "IN_REVIEW") fail(409, "INVALID_STATE", `Form is ${form.status}.`);
	const plan = db.plans.find((p) => p.id === form.planId);
	const action = body.action;
	if (["REJECT", "RETURN"].includes(action) && !String(body.comment || "").trim()) fail(422, "VALIDATION", "Reason is required.");
	form.history.push({ action, by: user.empno, role: user.role, at: nowIso(), comment: body.comment || "" });

	if (action === "APPROVE") {
		form.currentStep += 1;
		if (form.currentStep >= form.approvalSteps.length || body.final) {
			// Publish IEBGP_* → BUDGET_PLAN / BUDGET_LINE / BUDGET_PAYMENT_PLAN + snapshot (spec §4).
			form.status = "APPROVED";
			if (plan) {
				Object.assign(plan, { status: "APPROVED", isSnapshot: true, lines: clone(form.lines), publishedAt: nowIso(), updatedAt: nowIso() });
				plan.totals = totalsOf(plan.lines);
			}
		}
	} else if (action === "REJECT") {
		form.status = "REJECTED";
		if (plan) Object.assign(plan, { status: "REJECTED", updatedAt: nowIso() });
	} else if (action === "RETURN") {
		form.status = "DRAFT";
		if (plan) Object.assign(plan, { status: "DRAFT", formKey: null, updatedAt: nowIso() });
	} else {
		fail(422, "VALIDATION", "action must be APPROVE | REJECT | RETURN.");
	}
	persist();
	return { key: form.key, status: form.status, currentStep: form.currentStep };
};

// ---- Shared pools & ledger
function poolRows(fy) {
	const asOf = fy === db.asOf.fiscalYear ? db.asOf.fiscalMonth : 12;
	const active = activePlans(fy);
	const txs = txOf(fy);
	return categoryTreeWithMeta()
		.filter((c) => c.scope === "SHARED_POOL" && c.isLeaf && c.isActive)
		.map((c) => {
			const ownerPlan = active.find((p) => p.costCenterId === c.poolOwnerCostCenterId);
			const line = ownerPlan?.lines.find((l) => l.categoryId === c.id);
			const t = txs.filter((x) => x.categoryId === c.id);
			const commitment = sum(t.filter((x) => x.txType === "COMMITMENT").map((x) => x.amountThb));
			const actual = sum(t.filter((x) => x.txType === "ACTUAL").map((x) => x.amountThb));
			const budget = line ? sum(line.y0) : 0;
			return {
				categoryId: c.id,
				categoryCode: c.code,
				categoryName: c.name,
				glAccountCode: c.glAccountCode,
				poolOwnerCostCenterId: c.poolOwnerCostCenterId,
				poolOwnerName: ccById(c.poolOwnerCostCenterId)?.name,
				budget,
				ytdBudget: line ? sumYtd(line.y0, asOf) : 0,
				commitment,
				actual,
				remaining: budget - commitment - actual,
				usedPct: budget ? ((commitment + actual) / budget) * 100 : 0,
				consumerCount: new Set(t.map((x) => x.consumerCostCenterId)).size,
			};
		});
}

H["GET /budget/shared-pools"] = ({ query }) => poolRows(Number(query.fiscalYear) || db.asOf.fiscalYear);

H["GET /budget/shared-pools/:categoryId/consumers"] = ({ params, query }) => {
	const fy = Number(query.fiscalYear) || db.asOf.fiscalYear;
	const groups = new Map();
	txOf(fy)
		.filter((t) => t.categoryId === params.categoryId)
		.forEach((t) => {
			const cc = ccById(t.consumerCostCenterId) || {};
			const g = groups.get(cc.id) || { costCenterId: cc.id, costCenterName: cc.name, deptId: cc.deptId, divisionId: cc.divisionId, commitment: 0, actual: 0, txCount: 0 };
			g[t.txType === "ACTUAL" ? "actual" : "commitment"] += t.amountThb;
			g.txCount += 1;
			groups.set(cc.id, g);
		});
	return [...groups.values()].sort((a, b) => b.actual + b.commitment - (a.actual + a.commitment));
};

H["GET /budget/transactions"] = ({ user, query }) => {
	const fy = Number(query.fiscalYear) || db.asOf.fiscalYear;
	const meta = (id) => ccById(id) || {};
	return txOf(fy)
		.map((t) => {
			const owner = meta(t.ownerCostCenterId);
			const consumer = meta(t.consumerCostCenterId);
			const cat = catById(t.categoryId) || {};
			return {
				...t,
				ownerDeptId: owner.deptId,
				ownerDivisionId: owner.divisionId,
				consumerDeptId: consumer.deptId,
				consumerDivisionId: consumer.divisionId,
				categoryCode: cat.code,
				categoryName: cat.name,
				isSharedPool: cat.scope === "SHARED_POOL",
			};
		})
		.filter((t) => inScope(user, { divisionId: t.ownerDivisionId, deptId: t.ownerDeptId }) || inScope(user, { divisionId: t.consumerDivisionId, deptId: t.consumerDeptId }))
		.filter((t) => !query.fiscalMonth || t.fiscalMonth === Number(query.fiscalMonth))
		.filter((t) => !query.categoryId || t.categoryId === query.categoryId)
		.filter((t) => !query.costCenterId || t.ownerCostCenterId === query.costCenterId || t.consumerCostCenterId === query.costCenterId)
		.filter((t) => !query.sharedPoolOnly || t.isSharedPool)
		.filter((t) => !query.warningOnly || t.ytdWarning)
		.sort((a, b) => b.date.localeCompare(a.date));
};

// ---- Reports (default Approved only; includeInReview overlays IEBGP_ IN_REVIEW for ACCOUNTING/MANAGEMENT)
function reportBase(user, query) {
	const fy = Number(query.fiscalYear) || db.asOf.fiscalYear;
	const includeInReview = !!query.includeInReview && can(user, "previewInReview");
	const filt = (row) =>
		orgFilter(user, query)(row) &&
		(!query.mainTypeCode || row.mainTypeCode === query.mainTypeCode) &&
		(!query.glAccountCode || row.glAccountCode === query.glAccountCode);
	return { fy, includeInReview, filt };
}

H["GET /budget/reports/actual-vs-budget"] = ({ user, query }) => {
	const { fy, includeInReview, filt } = reportBase(user, query);
	const txs = txOf(fy);
	const rows = [];
	activePlans(fy).forEach((p) =>
		p.lines.forEach((l) => {
			const meta = lineMeta(p.costCenterId, l.categoryId);
			if (!filt(meta)) return;
			const lt = txs.filter((t) => t.ownerCostCenterId === p.costCenterId && t.categoryId === l.categoryId);
			rows.push({ ...meta, source: "APPROVED", cycleType: p.cycleType, pending: false, budget: [...l.y0], commitment: monthlyTx(lt, "COMMITMENT"), actual: monthlyTx(lt, "ACTUAL") });
		}),
	);
	if (includeInReview) {
		inReviewForms(fy).forEach((f) =>
			f.lines.forEach((l) => {
				const meta = lineMeta(f.costCenterId, l.categoryId);
				if (!filt(meta)) return;
				rows.push({ ...meta, source: "IEBGP_IN_REVIEW", cycleType: f.cycleType, formKey: f.key, pending: true, budget: [...l.y0], commitment: Array(12).fill(0), actual: Array(12).fill(0) });
			}),
		);
	}
	return { fiscalYear: fy, asOfMonth: fy === db.asOf.fiscalYear ? db.asOf.fiscalMonth : 12, includeInReview, rows };
};

H["GET /budget/reports/variance"] = ({ user, query }) => {
	const { fy, includeInReview, filt } = reportBase(user, query);
	const txs = txOf(fy);
	const key = (cc, cat) => `${cc}|${cat}`;
	const map = new Map();
	const touch = (cc, cat) => {
		const k = key(cc, cat);
		if (!map.has(k)) map.set(k, { ...lineMeta(cc, cat), OB: null, MYR: null, FYR: null, actual: 0, pending: {} });
		return map.get(k);
	};
	db.plans
		.filter((p) => p.fiscalYear === fy && p.status === "APPROVED")
		.forEach((p) => p.lines.forEach((l) => (touch(p.costCenterId, l.categoryId)[p.cycleType] = sum(l.y0))));
	if (includeInReview) {
		inReviewForms(fy).forEach((f) => f.lines.forEach((l) => (touch(f.costCenterId, l.categoryId).pending[f.cycleType] = sum(l.y0))));
	}
	txs.filter((t) => t.txType === "ACTUAL").forEach((t) => (touch(t.ownerCostCenterId, t.categoryId).actual += t.amountThb));
	return { fiscalYear: fy, includeInReview, rows: [...map.values()].filter(filt) };
};

H["GET /budget/reports/five-year"] = ({ user, query }) => {
	const { fy, includeInReview, filt } = reportBase(user, query);
	const rows = [];
	const push = (cc, l, extra) => {
		const meta = lineMeta(cc, l.categoryId);
		if (filt(meta)) rows.push({ ...meta, ...extra, Y0: sum(l.y0), Y1: sum(l.y1), Y2: l.y2, Y3: l.y3, Y4: l.y4 });
	};
	activePlans(fy).forEach((p) => p.lines.forEach((l) => push(p.costCenterId, l, { pending: false, cycleType: p.cycleType })));
	if (includeInReview) inReviewForms(fy).forEach((f) => f.lines.forEach((l) => push(f.costCenterId, l, { pending: true, cycleType: f.cycleType, formKey: f.key })));
	return { fiscalYear: fy, includeInReview, years: HORIZON_KEYS.map((k, i) => ({ key: k, fiscalYear: fy + i })), rows };
};

H["GET /budget/reports/cash-flow"] = ({ user, query }) => {
	requireCap(user, "viewCashFlow");
	const { fy, includeInReview, filt } = reportBase(user, query);
	const rows = [];
	const pushLine = (cc, l, pending, formKey) => {
		const meta = lineMeta(cc, l.categoryId);
		if (!filt(meta)) return;
		effectivePaymentPlan(fy, l.y0, l.paymentOffset, l.paymentOverrides).forEach((p) =>
			rows.push({ ...meta, usageFiscalYear: fy, paymentFiscalYear: p.fiscalYear, paymentFiscalMonth: p.fiscalMonth, amount: p.amount, isManualOverride: p.isManualOverride, pending, formKey }),
		);
		effectivePaymentPlan(fy + 1, l.y1, l.paymentOffset, null).forEach((p) =>
			rows.push({ ...meta, usageFiscalYear: fy + 1, paymentFiscalYear: p.fiscalYear, paymentFiscalMonth: p.fiscalMonth, amount: p.amount, isManualOverride: false, pending, formKey }),
		);
	};
	activePlans(fy).forEach((p) => p.lines.forEach((l) => pushLine(p.costCenterId, l, false)));
	if (includeInReview) inReviewForms(fy).forEach((f) => f.lines.forEach((l) => pushLine(f.costCenterId, l, true, f.key)));
	db.priorSpillover
		.filter((s) => s.fiscalYear === fy)
		.forEach((s) => {
			const meta = lineMeta(s.costCenterId, s.categoryId);
			if (filt(meta)) rows.push({ ...meta, usageFiscalYear: s.sourceFiscalYear, paymentFiscalYear: s.fiscalYear, paymentFiscalMonth: s.fiscalMonth, amount: s.amount, isManualOverride: false, pending: false, spillover: true });
		});
	return { fiscalYear: fy, includeInReview, rows };
};

// ---------------------------------------------------------------- router
const ROUTES = Object.entries(H).map(([sig, fn]) => {
	const [method, path] = sig.split(" ");
	const names = [];
	const re = new RegExp(`^${path.replace(/:([a-zA-Z0-9_]+)/g, (_, n) => (names.push(n), "([^/]+)"))}$`);
	return { method, re, names, fn };
});

/**
 * Dispatch a mock request. Mirrors `fetchUtils` semantics used by `budgetApi.js`.
 * @param {string} method
 * @param {string} path e.g. `/budget/plans/PLN-2026-FYR-CC1101`
 * @param {{ query?:object, body?:object, latency?:boolean }} opt
 */
export async function mockRequest(method, path, { query = {}, body = {}, latency = true } = {}) {
	load();
	if (latency) await new Promise((r) => setTimeout(r, LATENCY_MS[0] + Math.random() * (LATENCY_MS[1] - LATENCY_MS[0])));
	const route = ROUTES.find((r) => r.method === method && r.re.test(path));
	if (!route) throw new MockHttpError(404, "NO_ROUTE", `Mock route not found: ${method} ${path}`);
	const m = path.match(route.re);
	const params = Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
	const user = getCurrentUser();
	const data = await route.fn({ user, params, query: query || {}, body: body || {} });
	return { status: true, data: clone(data) };
}

/** Test/debug helper. */
export const __mockDb = () => load();
