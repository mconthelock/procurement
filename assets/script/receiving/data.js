import { formatDate, isValidDate } from "@amec/webasset/dayjs";
import { escapeHtml } from "../utils.js";

export const HANDOVER_META = {
	ARRIVED_AT_WH: {
		label: "Arrived at WH",
		badgeClass: "badge-warning",
	},
	READY_FOR_ISSUE: {
		label: "Ready for Issue",
		badgeClass: "badge-info",
	},
	ISSUED_TO_DEPT: {
		label: "Issued to Dept",
		badgeClass: "badge-success",
	},
};

export const SOURCE_META = {
	AS400_ITH: {
		label: "AS400 (ITH)",
		badgeClass: "badge-primary",
	},
	WH_SYSTEM: {
		label: "WH System",
		badgeClass: "badge-secondary",
	},
};

export const PO_STATUS_META = {
	1: { label: "ISSUED", badgeClass: "badge-outline" },
	2: { label: "READ", badgeClass: "badge-outline" },
	3: { label: "ACKNOWLEDGED", badgeClass: "badge-info" },
	4: { label: "PARTIAL", badgeClass: "badge-warning" },
	5: { label: "SHIPPED", badgeClass: "badge-info" },
	6: { label: "CLOSED 100%", badgeClass: "badge-success" },
};

export function formatDateTime(val) {
	if (!val) return "-";
	return isValidDate(val) ? formatDate(val, "YYYY-MM-DD HH:mm") : String(val);
}

export function formatQty(val, unit = "") {
	const num = Number(val ?? 0);
	const formatted = num.toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 4,
	});
	return unit ? `${formatted} ${unit}` : formatted;
}

export function renderSourceBadge(source) {
	const meta = SOURCE_META[source] || {
		label: source || "-",
		badgeClass: "badge-ghost",
	};
	return `<span class="badge badge-sm ${meta.badgeClass} font-mono font-bold">${escapeHtml(meta.label)}</span>`;
}

export function renderHandoverBadge(status) {
	const meta = HANDOVER_META[status] || {
		label: status || "-",
		badgeClass: "badge-ghost",
	};
	return `<span class="badge badge-sm ${meta.badgeClass} font-mono font-bold">${escapeHtml(meta.label)}</span>`;
}

export function renderPoStatusBadge(poStatus) {
	const code = Number(poStatus);
	const meta = PO_STATUS_META[code] || {
		label: poStatus ? `STATUS ${poStatus}` : "OPEN",
		badgeClass: "badge-ghost",
	};
	return `<span class="badge badge-sm ${meta.badgeClass} font-mono font-bold">${escapeHtml(meta.label)}</span>`;
}

export function getPoDetailUrl(ordIdOrPoNo) {
	const base = (process.env.APP_ENV || "").replace(/\/$/, "");
	return `${base}/orders/detail/${encodeURIComponent(ordIdOrPoNo)}`;
}
