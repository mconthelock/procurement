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

export function renderQuotationStatusBadge(status) {
	const map = {
		DRAFT: "badge-neutral",
		PENDING: "badge-warning",
		APPROVED: "badge-success",
		REJECTED: "badge-error",
		EXPIRED: "badge-outline",
	};
	const cls = map[status] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono uppercase">${escapeHtml(status || "DRAFT")}</span>`;
}

export function renderValidityCountdown(validFrom, validTo, status) {
	const fromStr = String(validFrom || "").slice(0, 10);
	const toStr = String(validTo || "").slice(0, 10);
	if (!toStr) return `<span class="text-mute">-</span>`;

	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const endDate = new Date(`${toStr}T00:00:00`);
	const diffDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));

	let indicator = "";
	if (status === "EXPIRED" || diffDays < 0) {
		indicator = `<span class="badge badge-sm badge-error font-mono">Expired (${Math.abs(diffDays)}d ago)</span>`;
	} else if (diffDays <= 14) {
		indicator = `<span class="badge badge-sm badge-warning font-mono">${diffDays}d left</span>`;
	} else {
		indicator = `<span class="text-xs text-mute font-mono">${diffDays}d remaining</span>`;
	}

	return `
		<div class="flex flex-col gap-0.5">
			<span class="font-mono text-sm text-primary">${escapeHtml(fromStr)} &rarr; ${escapeHtml(toStr)}</span>
			<div>${indicator}</div>
		</div>
	`;
}

export async function initVendorSelect2({
	selector,
	vendors = [],
	selectedValue = "",
	placeholder = "All Vendors",
	allowTags = false,
}) {
	const $el = $(selector);
	if (!$el.length) return;

	if ($el.hasClass("select2-hidden-accessible")) {
		destroySelect2(selector);
	}

	$el.empty();
	$el.append(`<option value="">${escapeHtml(placeholder)}</option>`);

	const seen = new Set();
	vendors.forEach((v) => {
		const code = String(v.code || "").trim();
		if (!code || seen.has(code)) return;
		seen.add(code);
		const label = v.name ? `${code} — ${v.name}` : code;
		$el.append(
			`<option value="${escapeHtml(code)}" data-vendor-name="${escapeHtml(v.name || "")}">${escapeHtml(label)}</option>`,
		);
	});

	if (selectedValue && !seen.has(String(selectedValue))) {
		$el.append(
			`<option value="${escapeHtml(selectedValue)}">${escapeHtml(selectedValue)}</option>`,
		);
	}

	await setSelect2({
		element: $el,
		placeholder,
		allowClear: true,
		tags: allowTags,
		width: "100%",
	});

	$el.val(selectedValue ? String(selectedValue) : "").trigger("change.select2");
}
