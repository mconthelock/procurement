/**
 * Role & page access rules for the Budget module (spec §6.2 Roles Matrix, §9 Sitemap).
 * Pure module (no DOM or mock dependencies) — hydrated from real session & App Permissions API.
 */

export const ROLES = {
	DEPT: { label: "Department / Cost Center", short: "DEPT" },
	DIVISION: { label: "Division", short: "DIVISION" },
	ACCOUNTING: { label: "Accounting", short: "ACCOUNTING" },
	MANAGEMENT: { label: "Management", short: "MANAGEMENT" },
	ADMIN: { label: "System Admin", short: "ADMIN" },
};

const ALL = Object.keys(ROLES);

/** Page registry: key → section, route path (relative to /budget), allowed roles & RBAC perm keys. */
export const PAGES = {
	dashboard: { section: "overview", path: "", title: "Budget Dashboard", icon: "space_dashboard", roles: ALL, perms: ["budget:read"] },
	categories: { section: "master", path: "categories", title: "Category Tree Manager", icon: "account_tree", roles: ["DEPT", "ACCOUNTING", "ADMIN"], perms: ["budget:category_root", "budget:category_sub", "budget:read"] },
	"approval-rules": { section: "master", path: "approval_rules", title: "Approval Rules", icon: "rule", roles: ["ADMIN"], perms: ["budget:rule_manage"] },
	"gl-mapping": { section: "master", path: "gl_mapping", title: "GL Account Mapping", icon: "link", roles: ["ACCOUNTING", "ADMIN"], perms: ["budget:gl_map"] },
	cycles: { section: "master", path: "cycles", title: "Budget Cycle & Roll-over", icon: "event_repeat", roles: ["ACCOUNTING", "ADMIN"], perms: ["budget:cycle_manage"] },
	plans: { section: "planning", path: "plans", title: "Budget Plan List", icon: "list_alt", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"], perms: ["budget:read", "budget:plan_write"] },
	"plan-edit": { section: "planning", path: "plans", title: "5-Year Budget & Payment Workspace", icon: "table_chart", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"], perms: ["budget:read", "budget:plan_write"], hidden: true },
	forms: { section: "planning", path: "plans", title: "Approval Form (IEBGP_)", icon: "approval", roles: ALL, perms: ["budget:read"], hidden: true },
	"shared-pools": { section: "tracking", path: "shared_pools", title: "Shared Pool Monitor", icon: "groups", roles: ALL, perms: ["budget:read"] },
	transactions: { section: "tracking", path: "transactions", title: "Budget Ledger (PR/PO)", icon: "receipt_long", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"], perms: ["budget:read"] },
	"report-actual-vs-budget": { section: "reports", path: "report_actual_vs_budget", title: "Budget vs. Actual", icon: "bar_chart", roles: ALL, perms: ["budget:read"] },
	"report-variance": { section: "reports", path: "report_variance", title: "Variance Analysis", icon: "compare_arrows", roles: ["DEPT", "DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"], perms: ["budget:read"] },
	"report-five-year": { section: "reports", path: "report_five_year", title: "5-Year Plan Overview", icon: "timeline", roles: ["DEPT", "DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"], perms: ["budget:read"] },
	"report-cash-flow": { section: "reports", path: "report_cash_flow", title: "Cash Flow / Payment Plan", icon: "payments", roles: ALL, perms: ["budget:read"] },
};

export const SECTIONS = {
	overview: "Overview",
	master: "Master Setup",
	planning: "Planning",
	tracking: "Tracking",
	reports: "Reports",
};

/** Fine-grained capabilities used by views to show/hide actions (role-based fallback). */
export const CAPABILITIES = {
	manageDeptCategories: ["DEPT", "ADMIN"],
	manageMainTypes: ["ACCOUNTING", "ADMIN"],
	manageSharedCategories: ["ACCOUNTING", "ADMIN"],
	manageGlMapping: ["ACCOUNTING", "ADMIN"],
	manageCycles: ["ACCOUNTING", "ADMIN"],
	manageApprovalRules: ["ADMIN"],
	editPlan: ["DEPT"],
	submitPlan: ["DEPT"],
	approveForm: ["DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"],
	previewInReview: ["ACCOUNTING", "MANAGEMENT"],
	viewCashFlow: ALL,
};

/** Real RBAC mapping (used whenever `user.permissions` is populated from App Permissions API). */
export const CAPABILITY_PERMS = {
	manageDeptCategories: ["budget:category_root", "budget:category_sub"],
	manageMainTypes: ["budget:category_root"],
	manageSharedCategories: ["budget:category_root"],
	manageGlMapping: ["budget:gl_map"],
	manageCycles: ["budget:cycle_manage"],
	manageApprovalRules: ["budget:rule_manage"],
	editPlan: ["budget:plan_write"],
	submitPlan: ["budget:plan_write"],
	approveForm: ["budget:plan_write", "budget:cycle_manage"],
	viewCashFlow: ["budget:read"],
};

let currentUser = null;

/**
 * Derive a Budget UI role from App Permissions map (`budget:*`).
 * @param {Record<string, string|boolean>} perms
 * @returns {'ADMIN'|'ACCOUNTING'|'MANAGEMENT'|'DIVISION'|'DEPT'}
 */
export function deriveRoleFromPermissions(perms = {}) {
	if (!perms || typeof perms !== "object") return "DEPT";
	if (perms["budget:rule_manage"]) return "ADMIN";
	if (perms["budget:gl_map"] || perms["budget:cycle_manage"] || perms["budget:category_root"]) {
		return "ACCOUNTING";
	}
	const scope = perms["budget:read"] || perms["budget:plan_write"] || null;
	if (scope === "ALL") return "MANAGEMENT";
	if (scope === "DIV") return "DIVISION";
	return "DEPT";
}

/**
 * Map UI/RBAC user to the NestJS `x-budget-role` header (`ACCOUNTING` | `MANAGEMENT` | `DEPARTMENT`).
 * @param {object|null} user
 */
export function toApiBudgetRole(user) {
	if (!user) return "DEPARTMENT";
	if (hasRbacPerms(user)) {
		if (
			user.permissions["budget:rule_manage"] ||
			user.permissions["budget:gl_map"] ||
			user.permissions["budget:cycle_manage"] ||
			user.permissions["budget:category_root"]
		) {
			return "ACCOUNTING";
		}
		if (readScopeOf(user) === "ALL") return "MANAGEMENT";
		return "DEPARTMENT";
	}
	if (user.role === "ADMIN" || user.role === "ACCOUNTING") return "ACCOUNTING";
	if (user.role === "MANAGEMENT") return "MANAGEMENT";
	return "DEPARTMENT";
}

/** Current authenticated user (set via `setCurrentUser()` during shell initialization). */
export function getCurrentUser() {
	return currentUser;
}

export function setCurrentUser(user) {
	if (!user) {
		currentUser = null;
		return null;
	}
	const next = { ...user };
	if (!next.role) {
		next.role = deriveRoleFromPermissions(next.permissions);
	}
	currentUser = next;
	return currentUser;
}

const hasRbacPerms = (user) =>
	Boolean(user?.permissions && typeof user.permissions === "object" && Object.keys(user.permissions).length > 0);

const hasAnyPerm = (user, keys = []) =>
	keys.some((k) => Boolean(user?.permissions?.[k]));

const readScopeOf = (user) =>
	user?.permissions?.["budget:read"] ||
	user?.permissions?.["budget:plan_write"] ||
	null;

export const hasRole = (user, ...roles) => roles.flat().includes(user?.role);

export const can = (user, capability) => {
	if (!user) return false;
	if (hasRbacPerms(user)) {
		if (capability === "previewInReview") {
			return readScopeOf(user) === "ALL";
		}
		const permKeys = CAPABILITY_PERMS[capability];
		if (permKeys) return hasAnyPerm(user, permKeys);
	}
	return hasRole(user, CAPABILITIES[capability] || []);
};

export const canAccessPage = (user, pageKey) => {
	if (!user) return false;
	const page = PAGES[pageKey];
	if (!page) return false;
	if (hasRbacPerms(user) && Array.isArray(page.perms)) {
		return hasAnyPerm(user, page.perms);
	}
	return hasRole(user, page.roles || []);
};

export const isCompanyWide = (user) => {
	if (!user) return false;
	if (hasRbacPerms(user)) {
		return readScopeOf(user) === "ALL";
	}
	return hasRole(user, "ACCOUNTING", "MANAGEMENT", "ADMIN");
};

/**
 * Org scope rule (HR Cost Center hierarchy):
 * - RBAC DATA_SCOPE: `ALL` → company-wide, `DIV` → own division (`SDIVCODE`), `DEPT` / `OWN` → own department (`SDEPCODE`).
 * - Role fallback: `DEPT` → own department, `DIVISION` → own division, others → company-wide.
 * @param {{ divisionId?:string, deptId?:string }} row
 */
export function inScope(user, row = {}) {
	if (!user) return false;
	if (isCompanyWide(user)) return true;
	if (hasRbacPerms(user)) {
		const scope = readScopeOf(user);
		if (scope === "DIV") return row.divisionId === user.divisionId;
		if (scope === "DEPT" || scope === "OWN") return row.deptId === user.deptId;
		return false;
	}
	if (user.role === "DIVISION") return row.divisionId === user.divisionId;
	if (user.role === "DEPT") return row.deptId === user.deptId;
	return false;
}

export const scopeLabel = (user, org) => {
	if (!user) return "-";
	if (isCompanyWide(user)) return "Company-wide (ALL)";
	const isDiv = hasRbacPerms(user)
		? readScopeOf(user) === "DIV"
		: user?.role === "DIVISION";
	if (isDiv) {
		const name = org?.divisions?.find((d) => d.id === user.divisionId)?.name;
		return name ? `${name} (DIV)` : `${user.divisionId || "-"} (DIV)`;
	}
	const cc = org?.costCenters?.find((c) => c.id === user.costCenterId);
	return cc ? `${cc.id} · ${cc.name}` : `${user.deptId || "-"} (DEPT)`;
};
