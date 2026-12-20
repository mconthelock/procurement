/**
 * Budget API facade — the ONLY entry point views use for data (Mock-First, API-Swappable).
 *
 * Swap to real API:
 *   1. Set `USE_MOCK = false` (or env `BUDGET_USE_MOCK=false`).
 *   2. Remove the `mockRequest` import below and delete `assets/script/budget/mocks/`.
 *   3. Verify endpoint paths against the NestJS API (`${process.env.APP_API}/budget/...`).
 * No view changes are required — every method keeps the same signature and DTO.
 */
import { fetchUtils } from "@amec/webasset/api/fetch-utils";
import { mockRequest, resetMockDb } from "../mocks/budgetMockHandlers.js"; // TODO(API): remove on cutover

export const USE_MOCK = process.env.BUDGET_USE_MOCK !== "false";

const BASE = `${process.env.APP_API}`;

/**
 * @typedef {{ nno:number|string, vorgno:string, cyear:string, cyear2:string, runno:number|string }} IeibrKey
 * @typedef {{ fiscalYear?:number, divisionId?:string, deptId?:string, costCenterId?:string }} OrgQuery
 * @typedef {{ categoryId:string, y0:number[], y1:number[], y2:number, y3:number, y4:number,
 *   y1RefTotal:number|null, paymentOffset:0|1|2|3,
 *   paymentOverrides:{fiscalYear:number, fiscalMonth:number, amount:number}[]|null }} BudgetLineDto
 */

const qs = (query = {}) => {
	const p = new URLSearchParams();
	Object.entries(query).forEach(([k, v]) => {
		if (v !== undefined && v !== null && v !== "" && v !== false) p.append(k, v);
	});
	const s = p.toString();
	return s ? `?${s}` : "";
};

/** Normalize API errors into `Error` with `code`, `httpStatus`, and optional `errors[]`. */
function toError(e) {
	const err = new Error(e?.message || "Request failed");
	Object.assign(err, { code: e?.code, httpStatus: e?.httpStatus, errors: e?.errors });
	return err;
}

async function request(method, path, { query, data } = {}) {
	try {
		if (USE_MOCK) {
			const res = await mockRequest(method, path, { query, body: data });
			return res.data;
		}
		const res = await fetchUtils({ url: `${BASE}${path}${qs(query)}`, method, data: method === "GET" ? null : data });
		if (res && res.status === false) throw res;
		return res?.data ?? res;
	} catch (e) {
		throw toError(e);
	}
}

const keyPath = (k) => [k.nno, k.vorgno, k.cyear, k.cyear2, k.runno].map(encodeURIComponent).join("/");

// ---- Session / master lookups
/** `GET /budget/me` → current user `{ empno, name, role, divisionId, deptId, costCenterId }` */
export const getMe = () => request("GET", "/budget/me");
/** `GET /budget/org` → `{ divisions[], departments[], costCenters[] }` */
export const getOrg = () => request("GET", "/budget/org");
/** `GET /budget/gl-accounts` → `{ code, name }[]` */
export const getGlAccounts = () => request("GET", "/budget/gl-accounts");

// ---- Dashboard
/** `GET /budget/dashboard` @param {OrgQuery} params */
export const getDashboard = (params = {}) => request("GET", "/budget/dashboard", { query: params });

// ---- Categories & GL mapping
/** `GET /budget/categories` @param {{ includeInactive?:boolean }} params */
export const getCategories = (params = {}) => request("GET", "/budget/categories", { query: params });
/**
 * `POST /budget/categories` (create) | `PUT /budget/categories/:id` (update / deactivate)
 * @param {{ id?:string, parentId?:string|null, code?:string, name:string, scope?:'DEPT'|'SHARED_DEF'|'SHARED_POOL',
 *   poolOwnerCostCenterId?:string, isActive?:boolean, confirmConvertLeaf?:boolean }} dto
 */
export const saveCategory = (dto) =>
	dto.id ? request("PUT", `/budget/categories/${encodeURIComponent(dto.id)}`, { data: dto }) : request("POST", "/budget/categories", { data: dto });
/** `GET /budget/gl-mapping` @param {{ divisionId?:string, deptId?:string, mainTypeCode?:string, status?:'ALL'|'MAPPED'|'UNMAPPED' }} params */
export const getGlMappings = (params = {}) => request("GET", "/budget/gl-mapping", { query: params });
/** `PUT /budget/gl-mapping` (N:1, bulk) @param {{ categoryIds:string[], glAccountCode:string|null }} dto */
export const saveGlMapping = (dto) => request("PUT", "/budget/gl-mapping", { data: dto });

// ---- Cycles
/** `GET /budget/cycles` */
export const getCycles = () => request("GET", "/budget/cycles");
/** `POST /budget/cycles` @param {{ fiscalYear:number, cycleType:'OB'|'MYR'|'FYR', status:'OPEN'|'CLOSED', lockedUntilMonth?:number, windowStart?:string, windowEnd?:string }} dto */
export const saveCycle = (dto) => request("POST", "/budget/cycles", { data: dto });
/** `POST /budget/cycles/:fy/rollover` @param {number} fy new fiscal year @param {{ preview?:boolean }} opt */
export const triggerRollover = (fy, opt = {}) => request("POST", `/budget/cycles/${fy}/rollover`, { data: opt });

// ---- Plans
/** `GET /budget/plans` @param {OrgQuery & { cycleType?:string, status?:string }} params */
export const getPlans = (params = {}) => request("GET", "/budget/plans", { query: params });
/** `GET /budget/plans/:id` → `{ plan, cycle, categories, actuals, editable, editableYears, previousApproved }` */
export const getPlanDetail = (id) => request("GET", `/budget/plans/${encodeURIComponent(id)}`);
/** `POST /budget/plans` @param {{ fiscalYear:number, cycleType:string, costCenterId:string }} dto */
export const createPlan = (dto) => request("POST", "/budget/plans", { data: dto });
/** `PUT /budget/plans/:id` @param {string} id @param {{ lines:BudgetLineDto[] }} dto */
export const savePlanDraft = (id, dto) => request("PUT", `/budget/plans/${encodeURIComponent(id)}`, { data: dto });
/** `GET /budget/plans/:id/export` → template source data (workbook is built client-side) */
export const exportPlanExcel = (id) => request("GET", `/budget/plans/${encodeURIComponent(id)}/export`);
/** `POST /budget/plans/:id/import` → `{ valid, errors[], lines[] }` (server-side validation) */
export const importPlanExcel = (id, dto) => request("POST", `/budget/plans/${encodeURIComponent(id)}/import`, { data: dto });

// ---- IEIBR_ approval forms (Documents Form)
/** `POST /budget/forms/ieibr` @param {{ planId:string, key?:IeibrKey, header?:object, lines:BudgetLineDto[], paymentPlans?:object[], remarks?:string }} payload */
export const createApprovalForm = (payload) => request("POST", "/budget/forms/ieibr", { data: payload });
/** `GET /budget/forms/ieibr/:nno/:vorgno/:cyear/:cyear2/:runno` @param {IeibrKey} keys */
export const getApprovalForm = (keys) => request("GET", `/budget/forms/ieibr/${keyPath(keys)}`);
/** `POST /budget/forms/ieibr/:nno/:vorgno/:cyear/:cyear2/:runno` @param {IeibrKey} keys @param {{ action:'APPROVE'|'REJECT'|'RETURN', comment?:string }} dto */
export const submitApprovalAction = (keys, dto) => request("POST", `/budget/forms/ieibr/${keyPath(keys)}`, { data: dto });

// ---- Tracking
/** `GET /budget/shared-pools` */
export const getSharedPools = (params = {}) => request("GET", "/budget/shared-pools", { query: params });
/** `GET /budget/shared-pools/:categoryId/consumers` */
export const getSharedPoolConsumers = (categoryId, params = {}) =>
	request("GET", `/budget/shared-pools/${encodeURIComponent(categoryId)}/consumers`, { query: params });
/** `GET /budget/transactions` @param {{ fiscalYear?:number, fiscalMonth?:number, categoryId?:string, costCenterId?:string, sharedPoolOnly?:boolean, warningOnly?:boolean }} params */
export const getTransactions = (params = {}) => request("GET", "/budget/transactions", { query: params });

// ---- Reports (`includeInReview` honored only for ACCOUNTING / MANAGEMENT)
/** @typedef {OrgQuery & { mainTypeCode?:string, glAccountCode?:string, includeInReview?:boolean }} ReportQuery */
/** `GET /budget/reports/actual-vs-budget` @param {ReportQuery} params */
export const getReportActualVsBudget = (params = {}) => request("GET", "/budget/reports/actual-vs-budget", { query: params });
/** `GET /budget/reports/variance` @param {ReportQuery} params */
export const getReportVariance = (params = {}) => request("GET", "/budget/reports/variance", { query: params });
/** `GET /budget/reports/five-year` @param {ReportQuery} params */
export const getReportFiveYear = (params = {}) => request("GET", "/budget/reports/five-year", { query: params });
/** `GET /budget/reports/cash-flow` @param {ReportQuery} params */
export const getReportCashFlow = (params = {}) => request("GET", "/budget/reports/cash-flow", { query: params });

/** Mock-only helper: reset in-memory/localStorage seed data. No-op when USE_MOCK is false. */
export const resetMockData = () => (USE_MOCK ? resetMockDb() : null);

