import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.sessionStorage = {
	getItem: (k) => (store.has(k) ? store.get(k) : null),
	setItem: (k, v) => store.set(k, String(v)),
	removeItem: (k) => store.delete(k),
};
globalThis.process = globalThis.process || { env: {} };

const {
	setPermissions,
	getPermissions,
	clearPermissions,
	can,
	canAll,
	scopeOf,
	setPermissionPolicy,
	applyPagePolicy,
	loadUserPermissions,
} = await import("../../assets/script/service/permission.js");

function makeFakeElement() {
	const classes = new Set();
	return {
		disabled: false,
		classList: {
			toggle: (cls, force) => (force ? classes.add(cls) : classes.delete(cls)),
			contains: (cls) => classes.has(cls),
		},
		getAttribute: () => null,
	};
}

test("permission service: stores permissions, checks can/canAll/scopeOf, and clears cleanly", () => {
	clearPermissions();
	setPermissions({ "vendor:read_basic": "ALL", "pr:read": "DEPT", "pr:create": "DEPT" });

	assert.equal(can("pr:create"), true);
	assert.equal(can("vendor:read_full"), false);
	assert.equal(can("vendor:read_full", "vendor:read_basic"), true);
	assert.equal(canAll("pr:read", "pr:create"), true);
	assert.equal(canAll("pr:read", "vendor:read_full"), false);
	assert.equal(scopeOf("pr:create"), "DEPT");
	assert.equal(scopeOf("vendor:read_full"), null);

	clearPermissions();
	assert.deepEqual(getPermissions(), {});
});

test("JSON policy: applies hide & disable rules per page without recompiling JS", () => {
	clearPermissions();
	setPermissions({ "vendor:read_basic": "ALL", "pr:read": "DEPT" });
	setPermissionPolicy({
		global: {},
		pages: {
			vendors: {
				"#tab-bank": ["vendor:read_full"],
				"#btn-edit": { all: ["vendor:read_basic", "vendor:write"], mode: "disable" },
			},
		},
	});

	const tabBank = makeFakeElement();
	const btnEdit = makeFakeElement();
	const fakeRoot = {
		querySelectorAll: (sel) => {
			if (sel === "#tab-bank") return [tabBank];
			if (sel === "#btn-edit") return [btnEdit];
			return [];
		},
	};

	applyPagePolicy("vendors", fakeRoot);
	assert.equal(tabBank.classList.contains("hidden"), true);
	assert.equal(btnEdit.disabled, true);

	// Grant permissions -> re-applying reveals & enables
	setPermissions({ "vendor:read_basic": "ALL", "vendor:read_full": "ALL", "vendor:write": "ALL" });
	applyPagePolicy("vendors", fakeRoot);
	assert.equal(tabBank.classList.contains("hidden"), false);
	assert.equal(btnEdit.disabled, false);
});

test("loadUserPermissions (Option 1): caches API call by program:group:user and loads JSON policy", async () => {
	clearPermissions();
	let apiCalls = 0;
	const fetcher = async () => {
		apiCalls += 1;
		return { "vendor:read_full": "ALL", "pr:create": "DEPT" };
	};
	const policyFetcher = async () => ({
		ok: true,
		json: async () => ({ global: {}, pages: { pr: { "#btn-create-pr": ["pr:create"] } } }),
	});

	const first = await loadUserPermissions({ program: 12, groupId: 2, userId: "24008", fetcher, policyFetcher });
	assert.equal(apiCalls, 1);
	assert.equal(first["vendor:read_full"], "ALL");

	await loadUserPermissions({ program: 12, groupId: 2, userId: "24008", fetcher, policyFetcher });
	assert.equal(apiCalls, 1);
});

test("PO permissions policy: hides price, revise, and report elements for warehouse (wh) role and reveals for buyer (pur)", async () => {
	const fs = await import("node:fs/promises");
	const raw = await fs.readFile(
		new URL("../../assets/config/permissions-policy.json", import.meta.url),
		"utf8",
	);
	const policy = JSON.parse(raw);

	clearPermissions();
	setPermissionPolicy(policy);

	const priceEl = makeFakeElement();
	const writeEl = makeFakeElement();
	const reportEl = makeFakeElement();
	const exportEl = makeFakeElement();
	const createPrEl = makeFakeElement();

	const fakeRoot = {
		querySelectorAll: (sel) => {
			if (sel === ".po-price-only") return [priceEl];
			if (sel === ".po-write-only") return [writeEl];
			if (sel === ".po-report-only") return [reportEl];
			if (sel === "#export-po-list") return [exportEl];
			if (sel === ".po-create-pr-only") return [createPrEl];
			return [];
		},
	};

	// Warehouse role: po:read (ALL) + pr:write, no price/write/report
	setPermissions({ "po:read": "ALL", "pr:write": "DEPT" });
	applyPagePolicy("nav-orders", fakeRoot);
	assert.equal(priceEl.classList.contains("hidden"), true);
	assert.equal(writeEl.classList.contains("hidden"), true);
	assert.equal(reportEl.classList.contains("hidden"), true);
	assert.equal(exportEl.classList.contains("hidden"), true);
	assert.equal(createPrEl.classList.contains("hidden"), false);

	// Buyer role: full PO permissions
	setPermissions({
		"po:read": "ALL",
		"po:read_price": "ALL",
		"po:write": "ALL",
		"po:report": "ALL",
		"pr:write": "ALL",
	});
	applyPagePolicy("nav-orders", fakeRoot);
	assert.equal(priceEl.classList.contains("hidden"), false);
	assert.equal(writeEl.classList.contains("hidden"), false);
	assert.equal(reportEl.classList.contains("hidden"), false);
	assert.equal(exportEl.classList.contains("hidden"), false);
	assert.equal(createPrEl.classList.contains("hidden"), false);
});
