/**
 * Client-side App Permissions Service (Option 1 — no `@amec/webasset` or API capability changes needed).
 * - Loads effective permissions once per session from `GET /docinv/app-permissions/effective/:program/:groupId/:userId`
 * - Loads runtime UI policy from static JSON (`assets/config/permissions-policy.json`) — editable without rebuilding JS!
 * - Exposes `can()`, `canAll()`, `scopeOf()`, `loadPermissionPolicy()`, `applyPagePolicy()`, and `applyPermissionUi()`
 */
import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const PERM_STORAGE_KEY = "amec_app_permissions";
const PERM_META_KEY = "amec_app_permissions_meta";

let cachedPolicy = null;

const effectiveUrl = (program, groupId, userId) =>
	`${process.env.APP_API}/docinv/app-permissions/effective/${encodeURIComponent(program)}/${encodeURIComponent(groupId)}/${encodeURIComponent(userId)}`;

const defaultPolicyUrl = () => {
	const base = (typeof globalThis.document !== "undefined" && globalThis.document.querySelector('meta[name="base_url"]')?.getAttribute("content")) || process.env.APP_ENV || "";
	return `${String(base).replace(/\/$/, "")}/assets/config/permissions-policy.json`;
};

export function setPermissions(perms = {}, meta = null) {
	try {
		globalThis.sessionStorage?.setItem(PERM_STORAGE_KEY, JSON.stringify(perms || {}));
		if (meta !== null) {
			globalThis.sessionStorage?.setItem(PERM_META_KEY, String(meta));
		}
	} catch {
		// ignore storage errors (private mode / quota)
	}
}

export function getPermissions() {
	try {
		const raw = globalThis.sessionStorage?.getItem(PERM_STORAGE_KEY);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
}

export function clearPermissions() {
	cachedPolicy = null;
	try {
		globalThis.sessionStorage?.removeItem(PERM_STORAGE_KEY);
		globalThis.sessionStorage?.removeItem(PERM_META_KEY);
	} catch {
		// ignore storage errors
	}
}

/** Check if user holds at least ONE of the given permission keys. */
export function can(...keys) {
	const perms = getPermissions();
	return keys.flat().some((k) => Boolean(perms[k]));
}

/** Check if user holds ALL of the given permission keys. */
export function canAll(...keys) {
	const perms = getPermissions();
	return keys.flat().every((k) => Boolean(perms[k]));
}

/** Return DataScope (`OWN` | `DEPT` | `DIV` | `ALL`) for a permission key, or `null`. */
export function scopeOf(key) {
	return getPermissions()[key] || null;
}

/**
 * Evaluate a policy rule from `permissions-policy.json`:
 * - `["pr:create"]` → any-of keys, mode = "hide"
 * - `{ all: ["pr:read", "pr:create"], mode: "disable" }` → all-of keys, mode = "disable"
 * - `{ any: ["vendor:read_full"], mode: "hide" }` → any-of keys, mode = "hide"
 */
export function evaluatePolicyRule(rule) {
	if (Array.isArray(rule)) {
		return { allowed: can(rule), mode: "hide" };
	}
	if (rule && typeof rule === "object") {
		const mode = rule.mode === "disable" ? "disable" : "hide";
		const allowed = Array.isArray(rule.all)
			? canAll(rule.all)
			: Array.isArray(rule.any)
				? can(rule.any)
				: true;
		return { allowed, mode };
	}
	return { allowed: true, mode: "hide" };
}

/**
 * Load runtime JSON policy (`assets/config/permissions-policy.json`) without bundling it in Rspack.
 */
export async function loadPermissionPolicy({ url = defaultPolicyUrl(), force = false, fetcher = globalThis.fetch } = {}) {
	if (cachedPolicy && !force) return cachedPolicy;
	try {
		const res = await fetcher(url, { cache: "no-cache" });
		if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
		const json = await res.json();
		cachedPolicy = {
			global: json?.global || {},
			pages: json?.pages || {},
		};
	} catch (err) {
		console.warn("Unable to load permissions-policy.json:", err?.message || err);
		cachedPolicy = { global: {}, pages: {} };
	}
	return cachedPolicy;
}

export function setPermissionPolicy(policy) {
	cachedPolicy = {
		global: policy?.global || {},
		pages: policy?.pages || {},
	};
}

function applyRuleMap(ruleMap = {}, root = globalThis.document) {
	if (!root?.querySelectorAll || !ruleMap) return;
	Object.entries(ruleMap).forEach(([selector, rule]) => {
		const { allowed, mode } = evaluatePolicyRule(rule);
		root.querySelectorAll(selector).forEach((el) => {
			if (mode === "disable") {
				el.disabled = !allowed;
				el.classList.toggle("opacity-50", !allowed);
			} else {
				el.classList.toggle("hidden", !allowed);
			}
		});
	});
}

/**
 * Apply JSON policy rules for `pageKey` (defaults to `<body menuTitle="...">`) + `global` rules + `[data-perm]`.
 */
export function applyPagePolicy(pageKey, root = globalThis.document) {
	if (!root?.querySelectorAll) return;
	const resolvedKey =
		pageKey ??
		(typeof globalThis.document !== "undefined" ? globalThis.document.body?.getAttribute("menuTitle") : "") ??
		"";
	if (cachedPolicy) {
		applyRuleMap(cachedPolicy.global, root);
		if (resolvedKey && cachedPolicy.pages?.[resolvedKey]) {
			applyRuleMap(cachedPolicy.pages[resolvedKey], root);
		}
	}
	applyPermissionUi(root);
}

/**
 * Toggle visibility of any element carrying `data-perm="key1,key2"` (any-of)
 * or `data-perm-all="key1,key2"` (all-of).
 */
export function applyPermissionUi(root = globalThis.document) {
	if (!root?.querySelectorAll) return;
	root.querySelectorAll("[data-perm]").forEach((el) => {
		const keys = (el.getAttribute("data-perm") || "")
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
		el.classList.toggle("hidden", !can(keys));
	});
	root.querySelectorAll("[data-perm-all]").forEach((el) => {
		const keys = (el.getAttribute("data-perm-all") || "")
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
		el.classList.toggle("hidden", !canAll(keys));
	});
}

export const getEffectivePermissions = (program, groupId, userId) =>
	fetchUtils({ url: effectiveUrl(program, groupId, userId), method: "GET" });

/**
 * Hydrate effective permissions once per session + load runtime JSON policy, then apply to current page.
 */
export async function loadUserPermissions({
	program,
	groupId,
	userId,
	force = false,
	fetcher = getEffectivePermissions,
	policyFetcher = globalThis.fetch,
} = {}) {
	if (!program || groupId === undefined || groupId === null || !userId) {
		return getPermissions();
	}

	const metaKey = `${program}:${groupId}:${userId}`;
	const cachedMeta = globalThis.sessionStorage?.getItem(PERM_META_KEY);

	const policyPromise = loadPermissionPolicy({ fetcher: policyFetcher });

	if (force || cachedMeta !== metaKey) {
		try {
			const res = await fetcher(program, groupId, userId);
			const perms =
				res && typeof res === "object" && "data" in res && res.data && typeof res.data === "object"
					? res.data
					: res && typeof res === "object"
						? res
						: {};
			setPermissions(perms, metaKey);
		} catch (err) {
			console.warn("Unable to fetch app permissions (falling back to empty):", err?.message || err);
			setPermissions({}, metaKey);
		}
	}

	await policyPromise;
	applyPagePolicy();
	return getPermissions();
}
