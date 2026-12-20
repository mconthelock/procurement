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
}) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	const excluded = new Set(excludeIds.map((id) => Number(id)));
	const options = [
		{ id: "", text: "-- Root Category (No Parent) --" },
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
		placeholder: "-- Root Category (No Parent) --",
		allowClear: true,
		width: "100%",
	};
	if (dropdownParent) {
		config.dropdownParent = $(dropdownParent);
	}

	await setSelect2(config);
	$el.val(selectedValue ? String(selectedValue) : "").trigger("change");
}
