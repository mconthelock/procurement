/**
 * Role & page access rules for the Budget module (spec §6.2 Roles Matrix, §9 Sitemap).
 * Pure module (no imports) — the Mock Role Switcher widget uses the global jQuery `$` lazily.
 */

export const ROLES = {
	DEPT: { label: "Department / Cost Center", short: "DEPT" },
	DIVISION: { label: "Division", short: "DIVISION" },
	ACCOUNTING: { label: "Accounting", short: "ACCOUNTING" },
	MANAGEMENT: { label: "Management", short: "MANAGEMENT" },
	ADMIN: { label: "System Admin", short: "ADMIN" },
};

const ALL = Object.keys(ROLES);

/** Page registry: key → section, route path (relative to /budget), allowed roles. */
export const PAGES = {
	dashboard: { section: "overview", path: "", title: "Budget Dashboard", icon: "space_dashboard", roles: ALL },
	categories: { section: "master", path: "categories", title: "Category Tree Manager", icon: "account_tree", roles: ["DEPT", "ACCOUNTING", "ADMIN"] },
	"gl-mapping": { section: "master", path: "gl-mapping", title: "GL Account Mapping", icon: "link", roles: ["ACCOUNTING", "ADMIN"] },
	cycles: { section: "master", path: "cycles", title: "Budget Cycle & Roll-over", icon: "event_repeat", roles: ["ACCOUNTING", "ADMIN"] },
	plans: { section: "planning", path: "plans", title: "Budget Plan List", icon: "list_alt", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"] },
	"plan-edit": { section: "planning", path: "plans", title: "5-Year Budget & Payment Workspace", icon: "table_chart", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"], hidden: true },
	forms: { section: "planning", path: "plans", title: "Approval Form (IEBGP_)", icon: "approval", roles: ALL, hidden: true },
	"shared-pools": { section: "tracking", path: "shared-pools", title: "Shared Pool Monitor", icon: "groups", roles: ALL },
	transactions: { section: "tracking", path: "transactions", title: "Budget Ledger (PR/PO)", icon: "receipt_long", roles: ["DEPT", "DIVISION", "ACCOUNTING", "ADMIN"] },
	"report-actual-vs-budget": { section: "reports", path: "reports/actual-vs-budget", title: "Budget vs. Actual", icon: "bar_chart", roles: ALL },
	"report-variance": { section: "reports", path: "reports/variance", title: "Variance Analysis", icon: "compare_arrows", roles: ["DEPT", "DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"] },
	"report-five-year": { section: "reports", path: "reports/five-year", title: "5-Year Plan Overview", icon: "timeline", roles: ["DEPT", "DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"] },
	"report-cash-flow": { section: "reports", path: "reports/cash-flow", title: "Cash Flow / Payment Plan", icon: "payments", roles: ["ACCOUNTING", "MANAGEMENT", "ADMIN"] },
};

export const SECTIONS = {
	overview: "Overview",
	master: "Master Setup",
	planning: "Planning",
	tracking: "Tracking",
	reports: "Reports",
};

/** Fine-grained capabilities used by views to show/hide actions. */
export const CAPABILITIES = {
	manageDeptCategories: ["DEPT", "ADMIN"],
	manageMainTypes: ["ACCOUNTING", "ADMIN"],
	manageSharedCategories: ["ACCOUNTING", "ADMIN"],
	manageGlMapping: ["ACCOUNTING", "ADMIN"],
	manageCycles: ["ACCOUNTING", "ADMIN"],
	editPlan: ["DEPT"],
	submitPlan: ["DEPT"],
	approveForm: ["DIVISION", "ACCOUNTING", "MANAGEMENT", "ADMIN"],
	previewInReview: ["ACCOUNTING", "MANAGEMENT"],
	viewCashFlow: ["ACCOUNTING", "MANAGEMENT", "ADMIN"],
};

const STORAGE_KEY = "budget_mock_user";

/** Default mock user when nothing is stored yet. */
export const DEFAULT_MOCK_USER = {
	empno: "24008",
	name: "Somchai R&D",
	role: "DEPT",
	divisionId: "DIV-ENG",
	deptId: "D-RND",
	costCenterId: "CC1101",
};

let currentUser = null;

/** Current user (mock: localStorage; real: set via `setCurrentUser()` from `budgetApi.getMe()`). */
export function getCurrentUser() {
	if (currentUser) return currentUser;
	try {
		const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
		currentUser = raw ? { ...DEFAULT_MOCK_USER, ...JSON.parse(raw) } : { ...DEFAULT_MOCK_USER };
	} catch {
		currentUser = { ...DEFAULT_MOCK_USER };
	}
	return currentUser;
}

export function setCurrentUser(user, { persist = false } = {}) {
	currentUser = { ...user };
	if (persist) {
		try {
			globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(currentUser));
		} catch {
			// ignore storage errors (private mode / quota)
		}
	}
	return currentUser;
}

export const hasRole = (user, ...roles) => roles.flat().includes(user?.role);
export const can = (user, capability) => hasRole(user, CAPABILITIES[capability] || []);
export const canAccessPage = (user, pageKey) => hasRole(user, PAGES[pageKey]?.roles || []);
export const isCompanyWide = (user) => hasRole(user, "ACCOUNTING", "MANAGEMENT", "ADMIN");

/**
 * Org scope rule (spec §6.2): DEPT → own department, DIVISION → own division, others → company-wide.
 * @param {{ divisionId?:string, deptId?:string }} row
 */
export function inScope(user, row = {}) {
	if (!user) return false;
	if (isCompanyWide(user)) return true;
	if (user.role === "DIVISION") return row.divisionId === user.divisionId;
	if (user.role === "DEPT") return row.deptId === user.deptId;
	return false;
}

export const scopeLabel = (user, org) => {
	if (isCompanyWide(user)) return "Company-wide";
	if (user.role === "DIVISION") return org?.divisions?.find((d) => d.id === user.divisionId)?.name || user.divisionId;
	const cc = org?.costCenters?.find((c) => c.id === user.costCenterId);
	return cc ? `${cc.id} · ${cc.name}` : user.deptId;
};

/**
 * Mock Role Switcher widget (only rendered when `USE_MOCK = true`).
 * @param {HTMLElement|string} container
 * @param {{ org:{divisions:any[],departments:any[],costCenters:any[]}, onChange?:(user)=>void }} opt
 */
export function renderRoleSwitcher(container, { org, onChange, onScopeUpdate } = {}) {
	const user = getCurrentUser();
	const $box = $(container).empty();
	const $role = $('<select class="select select-sm w-44 font-mono" aria-label="Mock role"></select>');
	Object.entries(ROLES).forEach(([k, r]) => $role.append(new Option(`${k} — ${r.label}`, k, false, k === user.role)));

	const $scope = $('<select class="select select-sm w-64 font-mono" aria-label="Mock scope"></select>');
	const fillScope = (role) => {
		$scope.empty();
		if (role === "DEPT") {
			org.costCenters.forEach((cc) =>
				$scope.append(new Option(`${cc.id} · ${cc.name}`, cc.id, false, cc.id === user.costCenterId)),
			);
			$scope.prop("disabled", false);
		} else if (role === "DIVISION") {
			org.divisions.forEach((d) => $scope.append(new Option(`${d.id} · ${d.name}`, d.id, false, d.id === user.divisionId)));
			$scope.prop("disabled", false);
		} else {
			$scope.append(new Option("Company-wide", "", true, true)).prop("disabled", true);
		}
	};
	fillScope(user.role);

	const apply = () => {
		const role = $role.val();
		const next = { ...user, role };
		if (role === "DEPT") {
			const cc = org.costCenters.find((c) => c.id === $scope.val()) || org.costCenters[0];
			Object.assign(next, { costCenterId: cc.id, deptId: cc.deptId, divisionId: cc.divisionId });
		} else if (role === "DIVISION") {
			Object.assign(next, { divisionId: $scope.val() || org.divisions[0].id, deptId: null, costCenterId: null });
		} else {
			Object.assign(next, { deptId: null, costCenterId: null });
		}
		next.name = `Mock ${role}`;
		setCurrentUser(next, { persist: true });
		onChange?.(next);
	};

	$role.on("change", () => {
		fillScope($role.val());
		onScopeUpdate?.($scope);
		apply();
	});
	$scope.on("change", apply);

	$box.append(
		$('<span class="badge badge-sm badge-warning font-mono font-bold">MOCK</span>'),
		$('<span class="text-sm font-bold text-mute">View as</span>'),
		$role,
		$scope,
	);
}
