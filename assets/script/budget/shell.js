/**
 * Shared Budget Module Shell:
 * - Renders 5-section grouped navigation filtered by role
 * - Renders Mock Role Switcher & Reset Mock button (only when USE_MOCK === true)
 * - Enforces page-level role guard (#budget-access-denied vs #budget-page-content)
 */
import { showMessage, showConfirm } from "@amec/webasset/utils";
import { escapeHtml } from "../utils.js";
import { initSelect2 } from "../select2.js";
import { USE_MOCK, getOrg, getMe, resetMockData } from "./services/budgetApi.js";
import {
	PAGES,
	SECTIONS,
	getCurrentUser,
	setCurrentUser,
	canAccessPage,
	scopeLabel,
	renderRoleSwitcher,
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
		$("#budget-denied-role").text(user.role);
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
	const pageKey = $("#budget-page-key").val() || "dashboard";
	const org = await getOrg();

	if (!USE_MOCK) {
		const me = await getMe();
		if (me) setCurrentUser(me, { persist: false });
	}

	const refresh = (user) => {
		renderModuleNav(user, pageKey);
		const allowed = applyGuardAndScope(user, org, pageKey);
		onRoleChange?.({ user, org, allowed });
		return allowed;
	};

	const initialUser = getCurrentUser();

	if (USE_MOCK) {
		const $switcher = $("#budget-role-switcher");
		if ($switcher.length) {
			$switcher.removeClass("hidden").addClass("flex");
			renderRoleSwitcher($switcher[0], {
				org,
				onScopeUpdate: ($scope) => {
					initSelect2($scope, { width: "16rem" });
				},
				onChange: (nextUser) => {
					showMessage(`Switched mock role to ${nextUser.role}`, "info");
					refresh(nextUser);
				},
			});
			await initSelect2($switcher.find("select").eq(0), { width: "11rem" });
			await initSelect2($switcher.find("select").eq(1), { width: "16rem" });
		}
		const $reset = $("#budget-mock-reset");
		if ($reset.length) {
			$reset.removeClass("hidden").off("click.budgetReset").on("click.budgetReset", async () => {
				const ok = await showConfirm({
					title: "Reset Mock Data?",
					message: "Restore all budget mock plans, categories, forms, and transactions to initial seed state.",
					acceptText: "Reset",
					cancelText: "Cancel",
				});
				if (!ok) return;
				resetMockData();
				showMessage("Mock data restored to seed state.", "success");
				refresh(getCurrentUser());
			});
		}
	}

	const allowed = refresh(initialUser);
	return { user: initialUser, org, pageKey, allowed };
}
