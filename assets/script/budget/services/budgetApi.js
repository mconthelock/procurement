/**
 * Budget API facade — single service entry point connecting the Budget UI
 * to the real NestJS API (`${process.env.APP_API}/budget/...` & `/webform/ieform/ie-bgp/...`)
 * and `@amec/webasset/api/amec` organization endpoints.
 */
import { fetchUtils } from "@amec/webasset/api/fetch-utils";
import { getAllDivision, getDepartment, getSection } from "@amec/webasset/api/amec";
import { getCurrentUser, toApiBudgetRole } from "../utils/roleGuard.js";

const BASE = `${process.env.APP_API}`;

let orgCachePromise = null;

/**
 * @typedef {{ nno:number|string, vorgno:string, cyear:string, cyear2:string, runno:number|string }} IebgpKey
 * @typedef {{ fiscalYear?:number, divisionId?:string, deptId?:string, costCenterId?:string }} OrgQuery
 */

const qs = (query = {}) => {
	const p = new URLSearchParams();
	Object.entries(query).forEach(([k, v]) => {
		if (v !== undefined && v !== null && v !== "" && v !== false) {
			p.append(k, String(v));
		}
	});
	const s = p.toString();
	return s ? `?${s}` : "";
};

function toError(e) {
	const rawMsg = Array.isArray(e?.message)
		? e.message.map((m) => (typeof m === "string" ? m : m?.message?.join(", ") || JSON.stringify(m))).join("; ")
		: e?.message;
	const err = new Error(rawMsg || "Request failed");
	Object.assign(err, { code: e?.code, httpStatus: e?.httpStatus ?? e?.statusCode, errors: e?.errors });
	return err;
}

function buildHeaders(data) {
	const user = getCurrentUser();
	const headers = {
		"x-budget-role": toApiBudgetRole(user),
	};
	if (user?.deptId) headers["x-user-dept"] = String(user.deptId);
	if (user?.empno) headers["x-user-id"] = String(user.empno);
	if (data && !(data instanceof FormData) && !(data instanceof URLSearchParams) && typeof data === "object") {
		headers["Content-Type"] = "application/json";
	}
	return headers;
}

async function request(method, path, { query, data, blob = false } = {}) {
	try {
		const isBodyless = method === "GET" || method === "DELETE";
		const payload = isBodyless ? null : data;
		const res = await fetchUtils({
			url: `${BASE}${path}${qs(query)}`,
			method,
			data: payload,
			options: { headers: buildHeaders(payload) },
			blob,
		});
		if (blob) return res;
		if (res && res.status === false) throw res;
		return res?.data !== undefined ? res.data : res;
	} catch (e) {
		throw toError(e);
	}
}

const keyPath = (k) => [k.nno, k.vorgno, k.cyear, k.cyear2, k.runno].map(encodeURIComponent).join("/");

const mapOrgQuery = (params = {}) => ({
	fiscalYear: params.fiscalYear,
	cycleType: params.cycleType,
	divId: params.divisionId || params.divId,
	deptId: params.deptId,
	costCenterId: params.costCenterId,
});

function dateToFiscalMonth(dateStr) {
	if (!dateStr) return 1;
	const parts = String(dateStr).split("-");
	const calMonth = Number(parts[1]) || 4;
	return calMonth >= 4 ? calMonth - 3 : calMonth + 9;
}

// ---- Organization Master (`@amec/webasset/api/amec`)

export function clearOrgCache() {
	orgCachePromise = null;
}

/** Fetch divisions, departments, and cost centers (sections) from AMEC HR API. */
export async function getOrg() {
	if (!orgCachePromise) {
		orgCachePromise = Promise.all([
			getAllDivision().catch(() => []),
			getDepartment({
				fields: ["SDIVCODE", "SDIVISION", "SDIV", "SDEPCODE", "SDEPARTMENT", "SDEPT"],
			}).catch(() => []),
			getSection({
				fields: ["SDIVCODE", "SDEPCODE", "SSECCODE", "SSECTION", "SSEC"],
			}).catch(() => []),
		]).then(([rawDivs, rawDepts, rawSecs]) => {
			const divisions = (Array.isArray(rawDivs) ? rawDivs : [])
				.filter((d) => d?.SDIVCODE)
				.map((d) => ({
					id: String(d.SDIVCODE).trim(),
					name: String(d.SDIVISION || d.SDIV || d.SDIVCODE).trim(),
				}));

			const departments = (Array.isArray(rawDepts) ? rawDepts : [])
				.filter((d) => d?.SDEPCODE)
				.map((d) => ({
					id: String(d.SDEPCODE).trim(),
					name: String(d.SDEPARTMENT || d.SDEPT || d.SDEPCODE).trim(),
					divisionId: d.SDIVCODE ? String(d.SDIVCODE).trim() : null,
				}));

			const secList = (Array.isArray(rawSecs) ? rawSecs : [])
				.filter((s) => s?.SSECCODE)
				.map((s) => ({
					id: String(s.SSECCODE).trim(),
					name: String(s.SSECTION || s.SSEC || s.SSECCODE).trim(),
					deptId: s.SDEPCODE ? String(s.SDEPCODE).trim() : null,
					divisionId: s.SDIVCODE ? String(s.SDIVCODE).trim() : null,
				}));

			const costCenters = secList.length
				? secList
				: departments.map((d) => ({
						id: d.id,
						name: d.name,
						deptId: d.id,
						divisionId: d.divisionId,
					}));

			return { divisions, departments, costCenters };
		});
	}
	return orgCachePromise;
}

/** Derive distinct GL Accounts from existing GL mappings (gracefully empty for non-Accounting). */
export async function getGlAccounts() {
	try {
		const mappings = await request("GET", "/budget/gl-mapping");
		const codes = [
			...new Set(
				(Array.isArray(mappings) ? mappings : [])
					.map((m) => m?.GL_ACCOUNT_CODE?.trim())
					.filter(Boolean),
			),
		].sort();
		return codes.map((code) => ({ code, name: code }));
	} catch {
		return [];
	}
}

// ---- Dashboard

/** `GET /budget/dashboard` @param {OrgQuery} params */
export async function getDashboard(params = {}) {
	const res = await request("GET", "/budget/dashboard", {
		query: {
			...mapOrgQuery(params),
			asOfMonth: params.asOfMonth,
			includeInReview: params.includeInReview,
		},
	});

	const k = res?.kpis || {};
	const trend = Array.isArray(res?.monthlyTrend) ? res.monthlyTrend : [];
	const budget = Array(12).fill(0);
	const commitment = Array(12).fill(0);
	const actual = Array(12).fill(0);
	trend.forEach((m) => {
		const idx = Number(m.fiscalMonth) - 1;
		if (idx >= 0 && idx < 12) {
			budget[idx] = Number(m.budgetThb) || 0;
			commitment[idx] = Number(m.committedThb) || 0;
			actual[idx] = Number(m.actualThb) || 0;
		}
	});

	const ytdWarnings = (Array.isArray(res?.overBudgetWarnings) ? res.overBudgetWarnings : []).map((w) => ({
		costCenterId: w.costCenterId || "",
		costCenterName: "",
		categoryId: w.categoryId,
		categoryCode: w.categoryCode || "",
		categoryName: w.categoryNameTh || w.categoryNameEn || w.categoryCode || "",
		scope: "DEPT",
		ytdBudget: Number(w.ytdBudgetThb) || 0,
		commitment: Number(w.ytdCommittedThb) || 0,
		actual: Number(w.ytdActualThb) || 0,
		overAmount: Number(w.overBudgetByThb) || 0,
	}));

	return {
		fiscalYear: res?.fiscalYear ?? params.fiscalYear ?? new Date().getFullYear(),
		asOfMonth: res?.asOfMonth ?? 12,
		activeCycle: res?.activeCycle || null,
		planCount: Array.isArray(res?.byMainType) ? res.byMainType.length : 0,
		kpi: {
			annualBudget: Number(k.fullYearBudgetThb) || 0,
			ytdBudget: Number(k.ytdBudgetThb) || 0,
			commitment: Number(k.fullYearCommittedThb) || 0,
			actual: Number(k.fullYearActualThb) || 0,
			available: Number(k.fullYearAvailableThb) || 0,
			ytdAvailable: Number(k.ytdAvailableThb) || 0,
			utilizationPct: Number(k.ytdUtilizationPct) || 0,
		},
		monthly: { budget, commitment, actual },
		ytdWarnings,
	};
}

// ---- Categories & GL Mapping

function flattenCategoryTreeNodes(nodes = [], out = []) {
	for (const c of nodes) {
		out.push({
			id: String(c.ID),
			numericId: Number(c.ID),
			parentId: c.PARENT_ID ? String(c.PARENT_ID) : `MT-${c.MAIN_TYPE_CODE}`,
			mainTypeCode: c.MAIN_TYPE_CODE,
			code: c.CODE,
			name: c.NAME_TH || c.NAME_EN || c.CODE,
			nameEn: c.NAME_EN || null,
			scope: c.SCOPE || "DEPT",
			ownerDeptId: c.OWNER_DEPT_ID || null,
			poolOwnerCostCenterId: c.SCOPE === "SHARED_POOL" ? c.OWNER_DEPT_ID || null : null,
			isLeaf: Boolean(c.IS_LEAF),
			glAccountCode: c.GL_ACCOUNT_CODE || null,
			glAccountName: c.GL_ACCOUNT_CODE || null,
			isActive: Boolean(c.IS_ACTIVE),
			isMainType: false,
			budgetLineCount: 0,
		});
		if (Array.isArray(c.children) && c.children.length) {
			flattenCategoryTreeNodes(c.children, out);
		}
	}
	return out;
}

/** `GET /budget/main-types` + `GET /budget/categories/tree` → unified flat list with Main Type root nodes */
export async function getCategories(params = {}) {
	const query = params.includeInactive ? { includeInactive: "true" } : {};
	const [mainTypes, tree] = await Promise.all([
		request("GET", "/budget/main-types", { query }),
		request("GET", "/budget/categories/tree", { query }),
	]);

	const roots = (Array.isArray(mainTypes) ? mainTypes : []).map((mt) => ({
		id: `MT-${mt.CODE}`,
		parentId: null,
		mainTypeCode: mt.CODE,
		code: mt.CODE,
		name: mt.NAME_TH || mt.NAME_EN || mt.CODE,
		nameEn: mt.NAME_EN || null,
		scope: "SHARED_DEF",
		ownerDeptId: null,
		poolOwnerCostCenterId: null,
		isLeaf: false,
		glAccountCode: null,
		glAccountName: null,
		isActive: Boolean(mt.IS_ACTIVE),
		isMainType: true,
		budgetLineCount: 0,
	}));

	const children = flattenCategoryTreeNodes(Array.isArray(tree) ? tree : []);
	return [...roots, ...children];
}

/**
 * Create / Update / Toggle Main Type or Category:
 * - Main Types: `POST /budget/main-types`, `PATCH /budget/main-types/:code`
 * - Categories: `POST /budget/categories`, `PATCH /budget/categories/:id`, `PATCH /budget/categories/:id/status`
 */
export async function saveCategory(dto) {
	const idStr = dto.id ? String(dto.id) : "";

	// Update / toggle Main Type
	if (idStr.startsWith("MT-")) {
		const code = idStr.slice(3);
		const body = {};
		if (dto.name !== undefined) body.NAME_TH = dto.name;
		if (dto.isActive !== undefined) body.IS_ACTIVE = Boolean(dto.isActive);
		return request("PATCH", `/budget/main-types/${encodeURIComponent(code)}`, { data: body });
	}

	// Create Main Type
	if (!idStr && !dto.parentId) {
		return request("POST", "/budget/main-types", {
			data: {
				CODE: dto.code,
				NAME_TH: dto.name,
				IS_ACTIVE: true,
			},
		});
	}

	// Toggle Category status
	if (idStr && dto.isActive !== undefined && dto.name === undefined) {
		return request("PATCH", `/budget/categories/${encodeURIComponent(idStr)}/status`, {
			data: { IS_ACTIVE: Boolean(dto.isActive) },
		});
	}

	// Update Category
	if (idStr) {
		const body = { NAME_TH: dto.name };
		if (dto.poolOwnerCostCenterId !== undefined) {
			body.OWNER_DEPT_ID = dto.poolOwnerCostCenterId || null;
		}
		return request("PATCH", `/budget/categories/${encodeURIComponent(idStr)}`, { data: body });
	}

	// Create Sub-Category
	const parentStr = String(dto.parentId || "");
	const isUnderMain = parentStr.startsWith("MT-");
	const mainTypeCode = isUnderMain ? parentStr.slice(3) : dto.mainTypeCode;
	const parentId = isUnderMain ? null : Number(parentStr);
	const user = getCurrentUser();
	const scope = dto.scope || "DEPT";
	const ownerDeptId =
		scope === "SHARED_POOL"
			? dto.poolOwnerCostCenterId || null
			: scope === "DEPT"
				? user?.deptId || null
				: null;

	const generatedCode =
		dto.code || `${mainTypeCode}-${Date.now().toString(36).toUpperCase().slice(-4)}`;

	return request("POST", "/budget/categories", {
		data: {
			MAIN_TYPE_CODE: mainTypeCode,
			PARENT_ID: parentId,
			CODE: generatedCode,
			NAME_TH: dto.name,
			SCOPE: scope,
			OWNER_DEPT_ID: ownerDeptId,
		},
	});
}

/** `GET /budget/gl-mapping` */
export async function getGlMappings(params = {}) {
	const list = await request("GET", "/budget/gl-mapping", {
		query: {
			mainTypeCode: params.mainTypeCode,
			scope: params.scope,
			glAccountCode: params.glAccountCode,
			unmappedOnly: params.status === "UNMAPPED" ? "true" : undefined,
		},
	});

	let rows = (Array.isArray(list) ? list : []).map((c) => ({
		id: Number(c.ID),
		mainTypeCode: c.MAIN_TYPE_CODE,
		code: c.CODE,
		name: c.NAME_TH || c.NAME_EN || c.CODE,
		path: c.MAIN_TYPE_CODE,
		scope: c.SCOPE || "DEPT",
		ownerDeptId: c.OWNER_DEPT_ID || null,
		glAccountCode: c.GL_ACCOUNT_CODE || null,
	}));

	if (params.status === "MAPPED") {
		rows = rows.filter((r) => Boolean(r.glAccountCode));
	}
	if (params.deptId) {
		rows = rows.filter((r) => r.ownerDeptId === params.deptId);
	}
	return rows;
}

/** `PATCH /budget/gl-mapping/:categoryId` (single) or `POST /budget/gl-mapping/bulk` (bulk) */
export async function saveGlMapping({ categoryIds = [], glAccountCode = null }) {
	if (!categoryIds.length) return [];
	if (categoryIds.length === 1) {
		return request("PATCH", `/budget/gl-mapping/${encodeURIComponent(Number(categoryIds[0]))}`, {
			data: { GL_ACCOUNT_CODE: glAccountCode || null },
		});
	}
	return request("POST", "/budget/gl-mapping/bulk", {
		data: {
			items: categoryIds.map((id) => ({
				CATEGORY_ID: Number(id),
				GL_ACCOUNT_CODE: glAccountCode || null,
			})),
		},
	});
}

// ---- Cycles

/** `GET /budget/cycles` */
export async function getCycles(fiscalYear) {
	const list = await request("GET", "/budget/cycles", {
		query: fiscalYear ? { fiscalYear } : {},
	});
	return (Array.isArray(list) ? list : []).map((c) => ({
		id: Number(c.ID),
		fiscalYear: Number(c.FISCAL_YEAR),
		cycleType: c.CYCLE_TYPE,
		status: c.STATUS,
		lockedUntilMonth: Number(c.LOCKED_UNTIL_MONTH) || 0,
		windowStart: null,
		windowEnd: null,
		updatedBy: c.CREATED_BY || "",
		updatedAt: c.CREATED_AT || null,
	}));
}

/** `POST /budget/cycles` (create) or `PATCH /budget/cycles/:id` (update) */
export async function saveCycle(dto) {
	if (dto.id) {
		return request("PATCH", `/budget/cycles/${encodeURIComponent(Number(dto.id))}`, {
			data: {
				STATUS: dto.status,
				LOCKED_UNTIL_MONTH: Number(dto.lockedUntilMonth) || 0,
			},
		});
	}
	return request("POST", "/budget/cycles", {
		data: {
			FISCAL_YEAR: Number(dto.fiscalYear),
			CYCLE_TYPE: dto.cycleType,
			STATUS: dto.status || "OPEN",
			LOCKED_UNTIL_MONTH: Number(dto.lockedUntilMonth) || 0,
		},
	});
}

/** `POST /budget/cycles/:id/rollover` */
export async function triggerRollover(targetCycleId, opt = {}) {
	const res = await request("POST", `/budget/cycles/${encodeURIComponent(Number(targetCycleId))}/rollover`, {
		data: opt.sourceCycleId ? { sourceCycleId: Number(opt.sourceCycleId) } : {},
	});
	return {
		sourceCycleId: res?.sourceCycleId,
		targetCycleId: res?.targetCycleId,
		sourceFiscalYear: res?.sourceFiscalYear,
		fiscalYear: res?.targetFiscalYear,
		planCount: res?.plansCreated ?? 0,
		linesCreated: res?.linesCreated ?? 0,
	};
}

// ---- Plans & Workspace

function normalizePlanRow(p) {
	const hasKey = p.SRC_NFRMNO && p.SRC_VORGNO && p.SRC_CYEAR && p.SRC_CYEAR2 && p.SRC_NRUNNO;
	const lines = Array.isArray(p.lines) ? p.lines : [];
	const y0 = lines
		.filter((l) => Number(l.TARGET_YEAR) === Number(p.FISCAL_YEAR))
		.reduce((acc, l) => acc + (Number(l.AMOUNT_THB) || 0), 0);
	const y1 = lines
		.filter((l) => Number(l.TARGET_YEAR) === Number(p.FISCAL_YEAR) + 1)
		.reduce((acc, l) => acc + (Number(l.AMOUNT_THB) || 0), 0);

	return {
		id: String(p.ID),
		numericId: Number(p.ID),
		cycleId: Number(p.CYCLE_ID),
		fiscalYear: Number(p.FISCAL_YEAR),
		cycleType: p.CYCLE_TYPE,
		divisionId: p.DIV_ID || null,
		deptId: p.DEPT_ID || null,
		costCenterId: p.COST_CENTER_ID || "",
		costCenterName: "",
		status: p.IS_SNAPSHOT ? "APPROVED" : "DRAFT",
		isSnapshot: Boolean(p.IS_SNAPSHOT),
		formKey: hasKey
			? {
					nno: p.SRC_NFRMNO,
					vorgno: p.SRC_VORGNO,
					cyear: p.SRC_CYEAR,
					cyear2: p.SRC_CYEAR2,
					runno: p.SRC_NRUNNO,
				}
			: null,
		lineCount: lines.length,
		totals: { y0, y1 },
		updatedAt: p.APPROVED_AT || p.CREATED_AT || null,
	};
}

/** `GET /budget/plans` */
export async function getPlans(params = {}) {
	const list = await request("GET", "/budget/plans", {
		query: mapOrgQuery(params),
	});
	let rows = (Array.isArray(list) ? list : []).map(normalizePlanRow);
	if (params.status) {
		rows = rows.filter((r) => r.status === params.status);
	}
	return rows;
}

function flattenWorkspaceCategories(mainTypes = []) {
	const categories = [];
	const lines = [];

	const walkNode = (node, mainTypeCode, parentId) => {
		const id = String(node.id);
		categories.push({
			id,
			numericId: Number(node.id),
			parentId,
			mainTypeCode,
			code: node.code,
			name: node.nameTh || node.nameEn || node.code,
			scope: node.scope || "DEPT",
			ownerDeptId: node.ownerDeptId || null,
			isLeaf: Boolean(node.isLeaf),
			glAccountCode: node.glAccountCode || null,
			isActive: Boolean(node.isActive),
			isMainType: false,
		});

		if (node.isLeaf) {
			const y0Months = Array(12).fill(0);
			const y1Months = Array(12).fill(0);
			let paymentOffset = 1;
			const overrides = [];

			(node.Y0?.months || []).forEach((m) => {
				const idx = Number(m.fiscalMonth) - 1;
				if (idx >= 0 && idx < 12) y0Months[idx] = Number(m.amountThb) || 0;
				if (m.paymentOffsetMonths !== undefined) paymentOffset = Number(m.paymentOffsetMonths);
				(m.paymentPlans || []).forEach((pp) => {
					if (pp.isManualOverride) {
						overrides.push({
							fiscalYear: Number(pp.paymentFiscalYear),
							fiscalMonth: Number(pp.paymentFiscalMonth),
							amount: Number(pp.paymentAmountThb) || 0,
						});
					}
				});
			});

			(node.Y1?.months || []).forEach((m) => {
				const idx = Number(m.fiscalMonth) - 1;
				if (idx >= 0 && idx < 12) y1Months[idx] = Number(m.amountThb) || 0;
			});

			lines.push({
				categoryId: id,
				numericCategoryId: Number(node.id),
				y0: y0Months,
				y1: y1Months,
				y2: Number(node.Y2?.amountThb) || 0,
				y3: Number(node.Y3?.amountThb) || 0,
				y4: Number(node.Y4?.amountThb) || 0,
				y1RefTotal: node.Y1?.referenceTotalThb ?? null,
				paymentOffset,
				paymentOverrides: overrides.length ? overrides : null,
			});
		}

		(node.children || []).forEach((child) => walkNode(child, mainTypeCode, id));
	};

	for (const mt of mainTypes) {
		const mtId = `MT-${mt.code}`;
		categories.push({
			id: mtId,
			parentId: null,
			mainTypeCode: mt.code,
			code: mt.code,
			name: mt.nameTh || mt.nameEn || mt.code,
			scope: "SHARED_DEF",
			isLeaf: false,
			isActive: true,
			isMainType: true,
		});
		(mt.categories || []).forEach((cat) => walkNode(cat, mt.code, mtId));
	}

	return { categories, lines };
}

/** `GET /budget/plans/:id` */
export async function getPlanDetail(id) {
	const res = await request("GET", `/budget/plans/${encodeURIComponent(Number(id))}`);
	const p = res?.plan || {};
	const { categories, lines } = flattenWorkspaceCategories(res?.mainTypes || []);
	const isOpen = p.cycleStatus === "OPEN";
	const editable = isOpen && !p.isSnapshot;

	return {
		plan: {
			id: String(p.id),
			numericId: Number(p.id),
			cycleId: Number(p.cycleId),
			fiscalYear: Number(p.fiscalYear),
			cycleType: p.cycleType,
			costCenterId: p.costCenterId || "",
			costCenterName: "",
			divId: p.divId || null,
			deptId: p.deptId || null,
			status: p.isSnapshot ? "APPROVED" : "DRAFT",
			isSnapshot: Boolean(p.isSnapshot),
			lockedUntilMonth: Number(res?.lockedUntilMonth) || 0,
			lines,
		},
		cycle: {
			id: Number(p.cycleId),
			fiscalYear: Number(p.fiscalYear),
			cycleType: p.cycleType,
			status: p.cycleStatus,
			lockedUntilMonth: Number(res?.lockedUntilMonth) || 0,
		},
		categories,
		actuals: {},
		editable,
		editableYears: res?.editableYears || ["Y0"],
		previousApproved: null,
	};
}

/** Create a new draft budget plan via `POST /webform/ieform/ie-bgp/draft` */
export async function createPlan({ cycleId, fiscalYear, cycleType, costCenterId, divId, deptId }) {
	const user = getCurrentUser();
	const res = await request("POST", "/webform/ieform/ie-bgp/draft", {
		data: {
			cycleId: Number(cycleId),
			fiscalYear: Number(fiscalYear),
			cycleType,
			divId: divId || user?.divisionId || null,
			deptId: deptId || user?.deptId || null,
			costCenterId: costCenterId || user?.costCenterId || user?.deptId,
			reqBy: user?.empno || undefined,
			inputBy: user?.empno || undefined,
			details: [],
		},
	});
	return {
		id: res?.ID ? String(res.ID) : `${res?.NFRMNO}-${res?.NRUNNO}`,
		key: res?.NFRMNO
			? {
					nno: res.NFRMNO,
					vorgno: res.VORGNO,
					cyear: res.CYEAR,
					cyear2: res.CYEAR2,
					runno: res.NRUNNO,
				}
			: null,
	};
}

/** Save draft via `POST /webform/ieform/ie-bgp/draft` */
export async function savePlanDraft(plan, { lines = [], remark = "" } = {}) {
	const user = getCurrentUser();
	const fy = Number(plan.fiscalYear);
	const details = [];

	lines.forEach((line) => {
		const catId = Number(line.numericCategoryId ?? line.categoryId);
		const offset = Number(line.paymentOffset) || 0;
		(line.y0 || []).forEach((amt, idx) => {
			details.push({
				categoryId: catId,
				targetYear: fy,
				fiscalMonth: idx + 1,
				budgetAmountThb: Number(amt) || 0,
				paymentOffsetMonths: offset,
			});
		});
		(line.y1 || []).forEach((amt, idx) => {
			details.push({
				categoryId: catId,
				targetYear: fy + 1,
				fiscalMonth: idx + 1,
				budgetAmountThb: Number(amt) || 0,
				paymentOffsetMonths: offset,
				referenceTotalThb: line.y1RefTotal ?? null,
			});
		});
		[
			[fy + 2, line.y2],
			[fy + 3, line.y3],
			[fy + 4, line.y4],
		].forEach(([yr, amt]) => {
			details.push({
				categoryId: catId,
				targetYear: yr,
				fiscalMonth: null,
				budgetAmountThb: Number(amt) || 0,
				paymentOffsetMonths: offset,
			});
		});
	});

	return request("POST", "/webform/ieform/ie-bgp/draft", {
		data: {
			cycleId: Number(plan.cycleId),
			fiscalYear: fy,
			cycleType: plan.cycleType,
			divId: plan.divId || user?.divisionId || null,
			deptId: plan.deptId || user?.deptId || null,
			costCenterId: plan.costCenterId,
			remark: remark || null,
			reqBy: user?.empno || undefined,
			inputBy: user?.empno || undefined,
			details,
		},
	});
}

/** `GET /budget/plans/:id/excel-template` → downloads `.xlsx` blob */
export async function exportPlanExcel(id) {
	return request("GET", `/budget/plans/${encodeURIComponent(Number(id))}/excel-template`, {
		blob: true,
	});
}

/** `POST /budget/plans/:id/excel-import/validate` (multipart file upload) */
export async function validatePlanExcel(id, file) {
	const fd = new FormData();
	fd.append("file", file);
	return request("POST", `/budget/plans/${encodeURIComponent(Number(id))}/excel-import/validate`, {
		data: fd,
	});
}

/** `POST /budget/plans/:id/excel-import` (multipart file upload) */
export async function importPlanExcel(id, file) {
	const fd = new FormData();
	fd.append("file", file);
	return request("POST", `/budget/plans/${encodeURIComponent(Number(id))}/excel-import`, {
		data: fd,
	});
}

// ---- IEBGP_ Approval Forms (`/webform/ieform/ie-bgp`)

function toIeBgpDraftBody(payload) {
	const user = getCurrentUser();
	const key = payload.key || {};
	const h = payload.header || {};
	const fy = Number(h.fiscal_year || payload.fiscalYear);

	const yearMap = { Y0: fy, Y1: fy + 1, Y2: fy + 2, Y3: fy + 3, Y4: fy + 4 };
	const details = (payload.details || []).map((d) => ({
		categoryId: Number(d.category_id ?? d.categoryId),
		targetYear: typeof d.target_year === "string" ? yearMap[d.target_year] ?? fy : Number(d.target_year ?? d.targetYear),
		fiscalMonth: d.fiscal_month ?? d.fiscalMonth ?? null,
		budgetAmountThb: Number(d.budget_amount_thb ?? d.budgetAmountThb) || 0,
		paymentOffsetMonths: Number(d.payment_offset_months ?? d.paymentOffsetMonths) || 0,
	}));

	return {
		...(key.nno !== undefined ? { nfrmno: Number(key.nno) } : {}),
		...(key.vorgno !== undefined ? { vorgno: String(key.vorgno) } : {}),
		...(key.cyear !== undefined ? { cyear: String(key.cyear) } : {}),
		...(key.cyear2 !== undefined ? { cyear2: String(key.cyear2) } : {}),
		...(key.runno !== undefined ? { nrunno: Number(key.runno) } : {}),
		cycleId: Number(h.cycle_id || payload.cycleId),
		fiscalYear: fy,
		cycleType: h.cycle_type || payload.cycleType,
		divId: h.div_id || user?.divisionId || null,
		deptId: h.dept_id || user?.deptId || null,
		costCenterId: h.cost_center_id || payload.costCenterId,
		remark: payload.remarks || h.remarks || null,
		reqBy: user?.empno || undefined,
		inputBy: user?.empno || undefined,
		details,
	};
}

/** Save IEBGP draft & submit (`POST /webform/ieform/ie-bgp/draft` + `/submit`) */
export async function createApprovalForm(payload) {
	const draftRes = await request("POST", "/webform/ieform/ie-bgp/draft", {
		data: toIeBgpDraftBody(payload),
	});
	const key = payload.key || {
		nno: draftRes?.NFRMNO,
		vorgno: draftRes?.VORGNO,
		cyear: draftRes?.CYEAR,
		cyear2: draftRes?.CYEAR2,
		runno: draftRes?.NRUNNO,
	};
	await request("POST", `/webform/ieform/ie-bgp/${keyPath(key)}/submit`, {
		data: { remark: payload.remarks || "" },
	});
	return { key, status: "IN_REVIEW" };
}

/** `GET /webform/ieform/ie-bgp/:nfrmno/:vorgno/:cyear/:cyear2/:nrunno` */
export const getApprovalForm = (keys) =>
	request("GET", `/webform/ieform/ie-bgp/${keyPath(keys)}`);

/** `POST /webform/ieform/ie-bgp/:nfrmno/:vorgno/:cyear/:cyear2/:nrunno/(approve|reject)` */
export const submitApprovalAction = (keys, dto) => {
	const action = String(dto?.action || "APPROVE").toUpperCase() === "REJECT" ? "reject" : "approve";
	return request("POST", `/webform/ieform/ie-bgp/${keyPath(keys)}/${action}`, {
		data: { remark: dto?.comment || dto?.remark || "" },
	});
};

// ---- Tracking

/** `GET /budget/shared-pools` */
export async function getSharedPools(params = {}) {
	const list = await request("GET", "/budget/shared-pools", {
		query: {
			fiscalYear: params.fiscalYear,
			cycleType: params.cycleType,
			mainTypeCode: params.mainTypeCode,
		},
	});
	return (Array.isArray(list) ? list : []).map((p) => ({
		categoryId: String(p.categoryId),
		categoryCode: p.code || "",
		categoryName: p.nameTh || p.nameEn || p.code || "",
		poolOwnerCostCenterId: p.ownerDeptId || "—",
		poolOwnerName: "",
		glAccountCode: p.glAccountCode || null,
		budget: Number(p.totalBudgetThb) || 0,
		commitment: Number(p.committedThb) || 0,
		actual: Number(p.actualThb) || 0,
		remaining: Number(p.availableThb) || 0,
		usedPct: Number(p.utilizationPct) || 0,
		consumerCount: Number(p.consumerCount) || 0,
	}));
}

/** `GET /budget/shared-pools/:categoryId/consumers` */
export async function getSharedPoolConsumers(categoryId, params = {}) {
	const res = await request("GET", `/budget/shared-pools/${encodeURIComponent(Number(categoryId))}/consumers`, {
		query: { fiscalYear: params.fiscalYear },
	});
	const consumers = Array.isArray(res?.consumers) ? res.consumers : [];
	return consumers.map((c) => ({
		divisionId: c.consumerDivId || null,
		deptId: c.consumerDeptId || null,
		costCenterId: c.consumerCostCenterId || "",
		costCenterName: "",
		commitment: Number(c.committedThb) || 0,
		actual: Number(c.actualThb) || 0,
		txCount: Number(c.txCount) || 0,
	}));
}

/** `GET /budget/transactions` */
export async function getTransactions(params = {}) {
	const list = await request("GET", "/budget/transactions", {
		query: {
			fiscalYear: params.fiscalYear,
			categoryId: params.categoryId ? Number(params.categoryId) : undefined,
			consumerCostCenterId: params.costCenterId,
			overBudgetWarnOnly: params.warningOnly ? "true" : undefined,
		},
	});

	let rows = (Array.isArray(list) ? list : []).map((t) => {
		const line = t.budgetLine || {};
		const cat = line.category || {};
		const plan = line.plan || {};
		const fiscalMonth = line.FISCAL_MONTH ? Number(line.FISCAL_MONTH) : dateToFiscalMonth(t.TX_DATE);
		return {
			id: t.ID,
			refDocType: t.REF_DOC_TYPE || "",
			refDocNo: t.REF_DOC_NO || "",
			date: t.TX_DATE ? String(t.TX_DATE).slice(0, 10) : "",
			fiscalMonth,
			categoryId: line.CATEGORY_ID ? String(line.CATEGORY_ID) : "",
			categoryCode: cat.CODE || "",
			categoryName: cat.NAME_TH || cat.NAME_EN || "",
			ownerCostCenterId: plan.COST_CENTER_ID || "",
			consumerCostCenterId: t.CONSUMER_COST_CENTER_ID || "",
			isSharedPool: cat.SCOPE === "SHARED_POOL",
			currency: t.ORIG_CURRENCY || "THB",
			amountOrig: Number(t.ORIG_AMOUNT) || 0,
			fxRate: Number(t.EXCHANGE_RATE) || 1,
			amountThb: Number(t.AMOUNT_THB) || 0,
			txType: t.TX_TYPE || "ACTUAL",
			ytdWarning: Boolean(t.IS_OVER_BUDGET_WARN),
		};
	});

	if (params.fiscalMonth) {
		rows = rows.filter((r) => r.fiscalMonth === Number(params.fiscalMonth));
	}
	if (params.sharedPoolOnly) {
		rows = rows.filter((r) => r.isSharedPool);
	}
	return rows;
}

// ---- Reports

const mapReportQuery = (params = {}) => ({
	...mapOrgQuery(params),
	mainTypeCode: params.mainTypeCode,
	glAccountCode: params.glAccountCode,
	includeInReview: params.includeInReview ? "true" : undefined,
});

/** `GET /budget/reports/actual-vs-budget` */
export async function getReportActualVsBudget(params = {}) {
	const res = await request("GET", "/budget/reports/actual-vs-budget", {
		query: mapReportQuery(params),
	});
	const rows = (Array.isArray(res?.rows) ? res.rows : []).map((r) => {
		const budget = Array(12).fill(0);
		const commitment = Array(12).fill(0);
		const actual = Array(12).fill(0);
		(r.months || []).forEach((m) => {
			const idx = Number(m.fiscalMonth) - 1;
			if (idx >= 0 && idx < 12) {
				budget[idx] = Number(m.budgetThb) || 0;
				commitment[idx] = Number(m.committedThb) || 0;
				actual[idx] = Number(m.actualThb) || 0;
			}
		});
		return {
			costCenterId: r.costCenterId || "",
			costCenterName: "",
			categoryId: r.categoryId,
			categoryCode: r.categoryCode || "",
			categoryName: r.categoryNameTh || r.categoryNameEn || "",
			glAccountCode: r.glAccountCode || null,
			cycleType: r.cycleType || "OB",
			pending: Boolean(r.isPendingApproval),
			budget,
			commitment,
			actual,
		};
	});

	return {
		fiscalYear: res?.fiscalYear ?? params.fiscalYear ?? new Date().getFullYear(),
		asOfMonth: res?.upToMonth ?? 12,
		rows,
	};
}

/** `GET /budget/reports/variance` */
export async function getReportVariance(params = {}) {
	const res = await request("GET", "/budget/reports/variance", {
		query: mapReportQuery(params),
	});
	const rows = (Array.isArray(res?.rows) ? res.rows : []).map((r) => ({
		costCenterId: r.costCenterId || "",
		costCenterName: "",
		categoryId: r.categoryId,
		categoryCode: r.categoryCode || "",
		categoryName: r.categoryNameTh || r.categoryNameEn || "",
		glAccountCode: r.glAccountCode || null,
		OB: r.hasOb && !r.obPendingApproval ? Number(r.obBudgetThb) || 0 : null,
		MYR: r.hasMyr && !r.myrPendingApproval ? Number(r.myrBudgetThb) || 0 : null,
		FYR: r.hasFyr && !r.fyrPendingApproval ? Number(r.fyrBudgetThb) || 0 : null,
		pending: {
			OB: r.obPendingApproval ? Number(r.obBudgetThb) || 0 : null,
			MYR: r.myrPendingApproval ? Number(r.myrBudgetThb) || 0 : null,
			FYR: r.fyrPendingApproval ? Number(r.fyrBudgetThb) || 0 : null,
		},
		actual: Number(r.actualThb) || 0,
	}));

	return {
		fiscalYear: res?.fiscalYear ?? params.fiscalYear ?? new Date().getFullYear(),
		rows,
	};
}

/** `GET /budget/reports/five-year` */
export async function getReportFiveYear(params = {}) {
	const res = await request("GET", "/budget/reports/five-year", {
		query: mapReportQuery(params),
	});
	const baseFy = res?.baseFiscalYear ?? params.fiscalYear ?? new Date().getFullYear();
	const years = [0, 1, 2, 3, 4].map((offset) => ({
		key: `Y${offset}`,
		fiscalYear: res?.horizon?.[`Y${offset}`] ?? baseFy + offset,
	}));
	const rows = (Array.isArray(res?.rows) ? res.rows : []).map((r) => ({
		divisionId: r.divId || "OTHER",
		deptId: r.deptId || "OTHER",
		costCenterId: r.costCenterId || "",
		mainTypeCode: r.mainTypeCode || "",
		pending: Boolean(r.isPendingApproval),
		Y0: Number(r.Y0) || 0,
		Y1: Number(r.Y1) || 0,
		Y2: Number(r.Y2) || 0,
		Y3: Number(r.Y3) || 0,
		Y4: Number(r.Y4) || 0,
	}));

	return {
		fiscalYear: baseFy,
		years,
		rows,
	};
}

/** `GET /budget/reports/cash-flow` */
export async function getReportCashFlow(params = {}) {
	const res = await request("GET", "/budget/reports/cash-flow", {
		query: mapReportQuery(params),
	});
	const fy = params.fiscalYear || res?.fiscalYearFilter || new Date().getFullYear();
	const monthlyForecast = Array.isArray(res?.monthlyForecast) ? res.monthlyForecast : [];
	const byOrganization = Array.isArray(res?.byOrganization) ? res.byOrganization : [];
	const byGlAccount = Array.isArray(res?.byGlAccount) ? res.byGlAccount : [];

	return {
		fiscalYear: fy,
		summary: res?.summary || {},
		monthlyForecast,
		byOrganization,
		byGlAccount,
	};
}
