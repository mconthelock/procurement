import $ from "jquery";
import select2 from "select2";
import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { escapeHtml } from "../utils.js";

select2();

export function getAppEnv() {
	return $("#app-env").val() || "";
}

export function extractApiError(error, fallback = "Operation failed") {
	if (!error) return fallback;
	if (typeof error === "string") return error;
	const data = error?.response?.data || error?.data;
	if (Array.isArray(data?.errors) && data.errors.length > 0) {
		return data.errors.join("; ");
	}
	const msg = data?.message || error?.message;
	if (Array.isArray(msg)) return msg.join(", ");
	return msg || fallback;
}

export function formatPrice(value, currency = "Bt.") {
	if (value === null || value === undefined || value === "") return "-";
	const num = Number(value);
	if (!Number.isFinite(num)) return "-";
	const formatted = num.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 4,
	});
	return currency ? `${formatted} ${currency}` : formatted;
}

export function renderProductTypeBadge(type) {
	const map = {
		GOODS: "badge-primary",
		SERVICE: "badge-info",
		RENTAL: "badge-warning",
	};
	const cls = map[type] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono uppercase">${escapeHtml(type || "-")}</span>`;
}

export function renderProductStatusBadge(status) {
	const map = {
		ACTIVE: "badge-success",
		INACTIVE: "badge-neutral",
		DISCONTINUED: "badge-error",
	};
	const cls = map[status] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono uppercase">${escapeHtml(status || "-")}</span>`;
}

export async function initCategorySelect2({
	selector,
	flatCategories = [],
	selectedValue = "",
	placeholder = "All Categories",
	dropdownParent = null,
}) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	$el.empty();
	$el.append(`<option value="">${escapeHtml(placeholder)}</option>`);
	flatCategories.forEach((cat) => {
		const label = `${"— ".repeat(cat.DEPTH)}${cat.CATEGORY_NAME}`;
		$el.append(
			`<option value="${escapeHtml(cat.CATEGORY_ID)}">${escapeHtml(label)}</option>`,
		);
	});

	const config = {
		element: $el,
		placeholder,
		allowClear: true,
		width: "100%",
	};
	if (dropdownParent) {
		config.dropdownParent = $(dropdownParent);
	}
	await setSelect2(config);
	$el.val(selectedValue ? String(selectedValue) : "").trigger("change.select2");
}

export async function initVendorFilterSelect2(selector, vendorCodes = []) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	const uniqueCodes = Array.from(
		new Set(vendorCodes.filter((v) => v && String(v).trim() !== "")),
	).sort();

	$el.empty();
	$el.append(`<option value="">All Vendors</option>`);
	uniqueCodes.forEach((code) => {
		$el.append(
			`<option value="${escapeHtml(code)}">${escapeHtml(code)}</option>`,
		);
	});

	await setSelect2({
		element: $el,
		placeholder: "All Vendors",
		allowClear: true,
		width: "100%",
	});
}
