/**
 * Shared Budget Module Shell:
 * - Hydrates authenticated session user & App Permissions RBAC
 * - Loads organization hierarchy (divisions, departments, cost centers) from AMEC API
 * - Renders 5-section grouped navigation filtered by permissions
 * - Enforces page-level access guard (#budget-access-denied vs #budget-page-content)
 */
import { currentUser as getSessionUser } from "@amec/webasset/api/amec";
import { escapeHtml } from "../utils.js";
import { getPermissions, applyPagePolicy } from "../service/permission.js";
import { getOrg } from "./services/budgetApi.js";
import {
	PAGES,
	SECTIONS,
	setCurrentUser,
	canAccessPage,
	scopeLabel,
	deriveRoleFromPermissions,
} from "./utils/roleGuard.js";

export function budgetBaseUrl() {
	const env = $("#app-env").val() || process.env.APP_ENV || "";
	return `${String(env).replace(/\/$/, "")}/budget`;
}

export function budgetUrl(subpath = "") {
	const base = budgetBaseUrl();
	const clean = String(subpath || "").replace(/^\//, "");
	return clean ? `${base}/${clean}` : base;
}

function renderModuleNav(user, activePageKey) {
	const $nav = $("#budget-module-nav");
	if (!$nav.length) return;
	const base = budgetBaseUrl();
	const groupsHtml = Object.entries(SECTIONS)
		.map(([sectionKey, sectionTitle]) => {
			const items = Object.entries(PAGES).filter(
				([key, p]) => p.section === sectionKey && !p.hidden && canAccessPage(user, key),
			);
			if (!items.length) return "";
			const links = items
				.map(([key, p]) => {
					const href = p.path ? `${base}/${p.path}` : base;
					const isActive = key === activePageKey;
					const cls = isActive
						? "bg-primary text-white font-bold"
						: "text-base-content hover:bg-base-200 hover:text-primary";
					return `<a href="${escapeHtml(href)}" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm transition-colors ${cls}">
						<span class="material-symbols-outlined text-[18px]">${escapeHtml(p.icon)}</span>
						<span>${escapeHtml(p.title)}</span>
					</a>`;
				})
				.join("");
			return `<div class="flex flex-wrap items-center gap-1">
				<span class="text-xs font-bold uppercase tracking-wider text-mute mr-1">${escapeHtml(sectionTitle)}:</span>
				${links}
			</div>`;
		})
		.filter(Boolean)
		.join('<span class="text-base-300 hidden xl:inline">|</span>');

	$nav.html(groupsHtml);
}

function applyGuardAndScope(user, org, pageKey) {
	const allowed = canAccessPage(user, pageKey);
	$("#budget-scope-badge").text(`SCOPE: ${scopeLabel(user, org)}`);
	if (allowed) {
		$("#budget-access-denied").addClass("hidden");
		$("#budget-page-content").removeClass("hidden");
	} else {
		$("#budget-denied-role").text(user?.role || "UNAUTHORIZED");
		$("#budget-access-denied").removeClass("hidden");
		$("#budget-page-content").addClass("hidden");
	}
	return allowed;
}

/**
 * Initialize the Budget shell on any `/budget/*` page.
 * @param {{ onRoleChange?: (ctx: { user:object, org:object, allowed:boolean }) => void }} opt
 */
export async function initBudgetShell({ onRoleChange } = {}) {
	if (window.appReady) {
		await window.appReady;
	}
	const pageKey = $("#budget-page-key").val() || "dashboard";
	const rbacPerms = getPermissions();
	const hasRbac = rbacPerms && Object.keys(rbacPerms).length > 0;

	const [sessionUser, org] = await Promise.all([
		getSessionUser().catch(() => null),
		getOrg().catch(() => ({ divisions: [], departments: [], costCenters: [] })),
	]);

	const info = sessionUser?.info || {};
	const user = setCurrentUser({
		empno: sessionUser?.empno || info.SEMPNO || "",
		name: sessionUser?.username || info.SNAME || "",
		role: deriveRoleFromPermissions(hasRbac ? rbacPerms : {}),
		divisionId: info.SDIVCODE || null,
		deptId: info.SDEPCODE || null,
		costCenterId: info.SSECCODE || info.SDEPCODE || null,
		...(hasRbac ? { permissions: rbacPerms } : {}),
	});

	renderModuleNav(user, pageKey);
	const allowed = applyGuardAndScope(user, org, pageKey);
	applyPagePolicy();
	await onRoleChange?.({ user, org, allowed });

	return { user, org, pageKey, allowed };
}
