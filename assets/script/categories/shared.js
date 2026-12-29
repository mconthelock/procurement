import $ from "jquery";
import select2 from "select2";
import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import {
	currentUser,
	getAllDivision,
	getAllDepartment,
	getAllSection,
} from "@amec/webasset/api/amec";
import { escapeHtml } from "../utils.js";

select2();

let cachedOrgOwnerOptions = null;

export function getAppEnv() {
	return $("#app-env").val() || "";
}

/**
 * Resolve current logged-in user's multi-level org codes: [SDIVCODE, SDEPCODE, SSECCODE].
 */
export async function getCurrentUserOrgCodes() {
	try {
		const user = await currentUser();
		const info = user?.info || {};
		return Array.from(
			new Set(
				[info.SDIVCODE, info.SDEPCODE, info.SSECCODE]
					.map((c) => String(c || "").trim())
					.filter(Boolean),
			),
		);
	} catch {
		return [];
	}
}

/**
 * Load Division / Department / Section options for Category OWNERS multi-select (cached).
 */
export async function loadOrgOwnerOptions() {
	if (cachedOrgOwnerOptions) return cachedOrgOwnerOptions;
	const [divs, depts, secs] = await Promise.all([
		getAllDivision().catch(() => []),
		getAllDepartment().catch(() => []),
		getAllSection().catch(() => []),
	]);

	const map = new Map();
	map.set("ALL", "ALL — ทุกหน่วยงาน (หมวดกลาง)");

	const groups = [
		{
			label: "Shared / All Organizations",
			items: [{ id: "ALL", text: "ALL — ทุกหน่วยงาน (หมวดกลาง)" }],
		},
		{
			label: "Divisions (ฝ่าย)",
			items: (Array.isArray(divs) ? divs : [])
				.filter((d) => d?.SDIVCODE)
				.map((d) => {
					const code = String(d.SDIVCODE).trim();
					const label = `[DIV] ${code} — ${d.SDIV || d.SDIVISION || code}`;
					map.set(code, label);
					return { id: code, text: label };
				}),
		},
		{
			label: "Departments (แผนก)",
			items: (Array.isArray(depts) ? depts : [])
				.filter((d) => d?.SDEPCODE)
				.map((d) => {
					const code = String(d.SDEPCODE).trim();
					const label = `[DEPT] ${code} — ${d.SDEPT || d.SDEPARTMENT || code}`;
					map.set(code, label);
					return { id: code, text: label };
				}),
		},
		{
			label: "Sections (ส่วนงาน)",
			items: (Array.isArray(secs) ? secs : [])
				.filter((s) => s?.SSECCODE)
				.map((s) => {
					const code = String(s.SSECCODE).trim();
					const label = `[SEC] ${code} — ${s.SSEC || s.SSECTION || code}`;
					map.set(code, label);
					return { id: code, text: label };
				}),
		},
	];

	cachedOrgOwnerOptions = { groups, labelMap: map };
	return cachedOrgOwnerOptions;
}

export function renderOwnersBadges(owners, effectiveOwners = ["ALL"]) {
	const explicit = Array.isArray(owners) && owners.length > 0;
	const list = explicit
		? owners
		: Array.isArray(effectiveOwners) && effectiveOwners.length > 0
			? effectiveOwners
			: ["ALL"];

	return list
		.slice(0, 3)
		.map((code) => {
			const isAll = String(code).toUpperCase() === "ALL";
			const badgeCls = isAll
				? "badge-success"
				: explicit
					? "badge-primary"
					: "badge-outline";
			const title = explicit
				? `Owner: ${code}`
				: `Inherited from parent: ${code}`;
			return `<span class="badge badge-sm ${badgeCls} font-mono" title="${escapeHtml(title)}">${escapeHtml(code)}</span>`;
		})
		.join(" ")
		.concat(
			list.length > 3
				? ` <span class="text-xs text-mute font-mono">+${list.length - 3}</span>`
				: "",
		);
}

export async function initCategoryOwnersSelect2({
	selector,
	selectedValues = [],
	dropdownParent = null,
	disabled = false,
}) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	const { groups } = await loadOrgOwnerOptions();
	const normalizedSelected = Array.isArray(selectedValues)
		? selectedValues.map((v) => String(v).trim()).filter(Boolean)
		: [];

	$el.empty();
	const knownIds = new Set();
	groups.forEach((grp) => {
		const $optGroup = $(`<optgroup label="${escapeHtml(grp.label)}"></optgroup>`);
		grp.items.forEach((item) => {
			knownIds.add(item.id);
			$optGroup.append(
				`<option value="${escapeHtml(item.id)}">${escapeHtml(item.text)}</option>`,
			);
		});
		$el.append($optGroup);
	});

	// Preserve any custom/legacy org code already saved on the category
	normalizedSelected.forEach((code) => {
		if (!knownIds.has(code)) {
			$el.append(
				`<option value="${escapeHtml(code)}">${escapeHtml(code)}</option>`,
			);
		}
	});

	const config = {
		element: $el,
		placeholder: "เลือก ALL หรือหน่วยงานเจ้าของ (เว้นว่างเพื่อสืบทอดจากหมวดแม่)",
		allowClear: true,
		width: "100%",
	};
	if (dropdownParent) {
		config.dropdownParent = $(dropdownParent);
	}

	await setSelect2(config);
	$el.val(normalizedSelected).trigger("change");
	$el.prop("disabled", Boolean(disabled));
}

export function extractApiError(error, fallback = "Operation failed") {
	if (!error) return fallback;
	if (typeof error === "string") return error;
	const msg =
		error?.response?.data?.message ||
		error?.data?.message ||
		error?.message;
	if (Array.isArray(msg)) return msg.join(", ");
	return msg || fallback;
}

export function renderDataTypeBadge(dataType) {
	const map = {
		text: "badge-neutral",
		number: "badge-info",
		option: "badge-primary",
	};
	const cls = map[dataType] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono uppercase">${escapeHtml(dataType)}</span>`;
}

export function renderOptionSourceBadge(source) {
	const map = {
		none: "badge-outline",
		fixed: "badge-secondary",
		function: "badge-accent",
	};
	const cls = map[source] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono uppercase">${escapeHtml(source)}</span>`;
}

export async function initParentCategorySelect2({
	selector,
	flatCategories = [],
	excludeIds = [],
	selectedValue = "",
	dropdownParent = null,
	allowRoot = true,
}) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	const excluded = new Set(excludeIds.map((id) => Number(id)));
	const options = [
		...(allowRoot
			? [{ id: "", text: "-- Root Category (No Parent) --" }]
			: [{ id: "", text: "-- Select Parent Category --" }]),
		...flatCategories
			.filter((cat) => !excluded.has(Number(cat.CATEGORY_ID)))
			.map((cat) => ({
				id: String(cat.CATEGORY_ID),
				text: `${"— ".repeat(cat.DEPTH)}${cat.CATEGORY_NAME} (#${cat.CATEGORY_ID})`,
			})),
	];

	$el.empty();
	options.forEach((opt) => {
		$el.append(
			`<option value="${escapeHtml(opt.id)}">${escapeHtml(opt.text)}</option>`,
		);
	});

	const config = {
		element: $el,
		placeholder: allowRoot
			? "-- Root Category (No Parent) --"
			: "-- Select Parent Category --",
		allowClear: Boolean(allowRoot),
		width: "100%",
	};
	if (dropdownParent) {
		config.dropdownParent = $(dropdownParent);
	}

	await setSelect2(config);
	$el.val(selectedValue ? String(selectedValue) : "").trigger("change");
}
