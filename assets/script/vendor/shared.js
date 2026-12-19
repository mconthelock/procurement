import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import select2 from "select2";
import { formatDate as webassetFormatDate, isValidDate } from "@amec/webasset/dayjs";
import { formatNumber as webassetFormatNumber } from "@amec/webasset/utils";
import { setSelect2 } from "@amec/webasset/select2";
import { escapeHtml, escapeAttribute } from "../utils.js";

select2();

export function normalizeArray(res) {
	return Array.isArray(res) ? res : res?.data || [];
}

export function isActiveStatus(status) {
	if (status === 1 || status === "1") return true;
	const s = String(status || "")
		.toUpperCase()
		.trim();
	return s === "ACTIVE" || s === "A" || s === "";
}

export function isDomesticVendor(row) {
	const code = String(row.VND_CODE || "").trim();
	return ["3", "4", "5", "7"].includes(code.charAt(0));
}

export function isOverseaVendor(row) {
	const code = String(row.VND_CODE || "").trim();
	return (
		code.startsWith("1") || code.startsWith("2") || code.startsWith("69")
	);
}

export function isIndirectVendor(row) {
	const code = String(row.VND_CODE || "").trim();
	const type1 = String(row.VND_TYPE1 || "")
		.toUpperCase()
		.trim();
	return code.startsWith("6") || type1 === "INDIRECT";
}

export function isSubconVendor(row) {
	const code = String(row.VND_CODE || "").trim();
	const type1 = String(row.VND_TYPE1 || "")
		.toUpperCase()
		.trim();
	return code.startsWith("8") || type1 === "SUBCON";
}

export function getVendorStatusBadge(status, { includeCreating = false } = {}) {
	const s = String(status ?? "")
		.toUpperCase()
		.trim();
	if (s === "1" || s === "ACTIVE" || s === "") {
		return '<span class="badge badge-sm badge-success font-mono font-bold uppercase">Active</span>';
	}
	if (includeCreating && (s === "0" || s === "CREATING" || s === "PENDING")) {
		return '<span class="badge badge-sm badge-warning font-mono font-bold uppercase">Creating</span>';
	}
	if (s === "HOLD") {
		return '<span class="badge badge-sm badge-warning font-mono font-bold uppercase">Hold</span>';
	}
	return '<span class="badge badge-sm badge-error font-mono font-bold uppercase">Inactive</span>';
}

export function toggleTabButtons(selector, $activeTab) {
	$(selector).each(function () {
		const $btn = $(this);
		const isActive = $btn.is($activeTab);
		$btn.attr("aria-selected", String(isActive))
			.toggleClass("text-primary font-bold border-primary", isActive)
			.toggleClass("text-mute font-semibold border-transparent", !isActive);
	});
}

export function formatDateSafe(value, format = "DD/MM/YYYY HH:mm") {
	if (!value) return "-";
	if (!isValidDate(value)) return String(value);
	return webassetFormatDate(value, format) || "-";
}

export function formatNumberSafe(value, digit = 2) {
	if (value === undefined || value === null || value === "") return "-";
	const num = Number(value);
	if (Number.isNaN(num)) return String(value);
	return webassetFormatNumber({ value: num, digit });
}

export async function initVendorSelect2(selector, options = {}) {
	return setSelect2({
		element: selector,
		size: "sm",
		width: "100%",
		clear: true,
		emptyValue: false,
		...options,
	});
}

export function populateSelectOptions($select, values, { mapOption } = {}) {
	$select.find("option:not(:first)").remove();
	values.forEach((item) => {
		const { value, label } = mapOption
			? mapOption(item)
			: { value: item, label: item };
		$select.append(
			`<option value="${escapeAttribute(value)}">${escapeHtml(label)}</option>`,
		);
	});
}

export function exportCsv(filename, headers, rows) {
	const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
	const lines = [
		headers.map(escapeCell).join(","),
		...rows.map((r) => r.map(escapeCell).join(",")),
	];
	const blob = new Blob(["\uFEFF" + lines.join("\n")], {
		type: "text/csv;charset=utf-8;",
	});
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	URL.revokeObjectURL(url);
}
