import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const store = new Map();
globalThis.sessionStorage = {
	getItem: (k) => (store.has(k) ? store.get(k) : null),
	setItem: (k, v) => store.set(k, String(v)),
	removeItem: (k) => store.delete(k),
};
globalThis.process = globalThis.process || { env: {} };

const {
	parseOriginType,
	parseOriginCountryPayload,
	mapOriginUploadRows,
	normalizeIimRecord,
} = await import("../../assets/script/item-master/shared.js");

const {
	clearPermissions,
	setPermissions,
	setPermissionPolicy,
	applyPagePolicy,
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

test("parseOriginType accepts numeric codes and both label variants", () => {
	assert.equal(parseOriginType(1), 1);
	assert.equal(parseOriginType("Trading"), 1);
	assert.equal(parseOriginType("process"), 2);
	assert.equal(parseOriginType("Processing"), 2);
	assert.equal(parseOriginType("Manufacturer"), 3);
	assert.equal(parseOriginType("Manufacturing"), 3);
	assert.equal(parseOriginType(""), null);
	assert.equal(parseOriginType("Unknown"), null);
});

test("parseOriginCountryPayload formats single string and group array", () => {
	const single = parseOriginCountryPayload(" thailand ", 0);
	assert.deepEqual(single, {
		valid: true,
		country: "THAILAND",
		display: "THAILAND",
		mode: 0,
	});

	const group = parseOriginCountryPayload("japan / thailand, japan", 1);
	assert.deepEqual(group, {
		valid: true,
		country: ["JAPAN", "THAILAND"],
		display: "JAPAN/THAILAND",
		mode: 1,
	});

	const empty = parseOriginCountryPayload("   ", 0);
	assert.equal(empty.valid, false);
});

test("mapOriginUploadRows maps valid rows, detects multi-country, and skips invalid rows", () => {
	const rows = [
		{
			BULKCODE: "KA517B647G04",
			ORIGIN_TYPE: "Manufacturing",
			COUNTRY: "Thailand",
			MFG_NAME: "Siam Precision",
			MFG_ADDRESS: "Chonburi",
		},
		{
			BULKCODE: "YE201C088H02",
			ORIGIN_TYPE: "Processing",
			COUNTRY: "Japan/Thailand",
			MFG_NAME: "MELCO",
			MFG_ADDRESS: "Aichi",
		},
		{
			BULKCODE: "MISSING-TYPE",
			ORIGIN_TYPE: "",
			COUNTRY: "THAILAND",
		},
		{
			BULKCODE: "",
			ORIGIN_TYPE: "Trading",
			COUNTRY: "JAPAN",
		},
	];

	const { valid, skipped } = mapOriginUploadRows(rows, "24008");
	assert.equal(skipped, 2);
	assert.equal(valid.length, 2);
	assert.deepEqual(valid[0], {
		BULKCODE: "KA517B647G04",
		ORIGIN_TYPE: 3,
		COUNTRY_MODE: 0,
		COUNTRY: "THAILAND",
		MFG_NAME: "Siam Precision",
		MFG_ADDRESS: "Chonburi",
		CREATEBY: "24008",
	});
	assert.deepEqual(valid[1], {
		BULKCODE: "YE201C088H02",
		ORIGIN_TYPE: 2,
		COUNTRY_MODE: 1,
		COUNTRY: ["JAPAN", "THAILAND"],
		MFG_NAME: "MELCO",
		MFG_ADDRESS: "Aichi",
		CREATEBY: "24008",
	});
});

test("normalizeIimRecord exposes both MATERIAL_STATUS_INQUIRY_VIEW and IIM keys", () => {
	const normalized = normalizeIimRecord({
		IPROD: "KA517B647G04",
		IDRAW: "KA517B647G04-C",
		IDESC: "CAR FRAME",
		IITYP: "1",
		IBUYC: "P04",
		IID: "IM",
		ISCST: 8500,
	});
	assert.equal(normalized.ITEM, "KA517B647G04");
	assert.equal(normalized.DRAW_FORMULA, "KA517B647G04-C");
	assert.equal(normalized.PARTNAME, "CAR FRAME");
	assert.equal(normalized.TYPE, "1");
	assert.equal(normalized.PLANNER_CODE, "P04");
	assert.equal(normalized.STATUS, "IM");
	assert.equal(normalized.STANDARD_COST, 8500);
});

test("item-master permissions policy hides write controls for read-only users and reveals for writers", async () => {
	const raw = await fs.readFile(
		new URL("../../assets/config/permissions-policy.json", import.meta.url),
		"utf8",
	);
	const policy = JSON.parse(raw);

	clearPermissions();
	setPermissionPolicy(policy);

	const importBtn = makeFakeElement();
	const headerEditBtn = makeFakeElement();
	const inlineEditBtn = makeFakeElement();
	const fakeRoot = {
		querySelectorAll: (sel) => {
			if (sel === "#import-excel") return [importBtn];
			if (sel === "#detail-btn-edit-origin") return [headerEditBtn];
			if (sel === "#btn-edit-origin-inline") return [inlineEditBtn];
			return [];
		},
	};

	setPermissions({ "item_master:read": "ALL" });
	applyPagePolicy("item-master", fakeRoot);
	assert.equal(importBtn.classList.contains("hidden"), true);
	assert.equal(headerEditBtn.classList.contains("hidden"), true);
	assert.equal(inlineEditBtn.classList.contains("hidden"), true);

	setPermissions({ "item_master:read": "ALL", "item_master:write": "ALL" });
	applyPagePolicy("item-master", fakeRoot);
	assert.equal(importBtn.classList.contains("hidden"), false);
	assert.equal(headerEditBtn.classList.contains("hidden"), false);
	assert.equal(inlineEditBtn.classList.contains("hidden"), false);
});
