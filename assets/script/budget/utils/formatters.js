import { formatNumber } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";

/** ฿1,234,567.00 — THB is the only planning currency (spec §6.1). */
export const formatTHB = (value, { digit = 2, symbol = true } = {}) =>
	`${symbol ? "฿" : ""}${formatNumber({ value: Number(value) || 0, digit })}`;

/** Compact THB for KPI cards: ฿12.35M / ฿850.0K */
export function formatTHBCompact(value) {
	const v = Number(value) || 0;
	const abs = Math.abs(v);
	if (abs >= 1e9) return `฿${(v / 1e9).toFixed(2)}B`;
	if (abs >= 1e6) return `฿${(v / 1e6).toFixed(2)}M`;
	if (abs >= 1e3) return `฿${(v / 1e3).toFixed(1)}K`;
	return formatTHB(v, { digit: 0 });
}

export const formatAmount = (value, digit = 0) => formatNumber({ value: Number(value) || 0, digit });

/** Variance % of `actual` against `base`. Returns null when base is 0. */
export const variancePct = (actual, base) => (Number(base) ? ((Number(actual) - Number(base)) / Math.abs(Number(base))) * 100 : null);

export const formatPercent = (value, digit = 1) =>
	value === null || value === undefined || Number.isNaN(Number(value)) ? "—" : `${Number(value).toFixed(digit)}%`;

/** Signed variance text with color class: over budget = error, under = success. */
export function varianceCell(diff, pct = null, { higherIsBad = true } = {}) {
	const d = Number(diff) || 0;
	const cls = d === 0 ? "text-mute" : (d > 0) === higherIsBad ? "text-error" : "text-success";
	const sign = d > 0 ? "+" : "";
	const pctTxt = pct === null ? "" : ` <span class="text-xs">(${sign}${formatPercent(pct)})</span>`;
	return `<span class="font-mono ${cls}">${sign}${formatAmount(d)}${pctTxt}</span>`;
}

export const STATUS_META = {
	DRAFT: { label: "Draft", cls: "badge-ghost" },
	IN_REVIEW: { label: "In Review", cls: "badge-warning" },
	APPROVED: { label: "Approved", cls: "badge-success" },
	REJECTED: { label: "Rejected", cls: "badge-error" },
	PENDING: { label: "Pending Approval", cls: "badge-warning badge-outline" },
	OPEN: { label: "Open", cls: "badge-info" },
	CLOSED: { label: "Closed", cls: "badge-neutral" },
	COMMITMENT: { label: "Commitment", cls: "badge-info badge-outline" },
	ACTUAL: { label: "Actual", cls: "badge-primary" },
};

export function statusBadge(status, { size = "badge-sm" } = {}) {
	const meta = STATUS_META[status] || { label: status || "-", cls: "badge-ghost" };
	return `<span class="badge ${size} ${meta.cls} font-mono font-bold whitespace-nowrap">${escapeHtml(meta.label)}</span>`;
}

export const SCOPE_META = {
	DEPT: { label: "DEPT", cls: "badge-ghost" },
	SHARED_DEF: { label: "SHARED_DEF", cls: "badge-info badge-outline" },
	SHARED_POOL: { label: "SHARED_POOL", cls: "badge-accent badge-outline" },
};

export function scopeBadge(scope) {
	const meta = SCOPE_META[scope] || { label: scope || "-", cls: "badge-ghost" };
	return `<span class="badge badge-sm ${meta.cls} font-mono">${escapeHtml(meta.label)}</span>`;
}

export const CYCLE_META = {
	OB: { label: "Original Budget", cls: "badge-primary" },
	MYR: { label: "Mid-Year Review", cls: "badge-info" },
	FYR: { label: "Full-Year Review", cls: "badge-secondary" },
};

export const cycleBadge = (cycleType) =>
	`<span class="badge badge-sm ${CYCLE_META[cycleType]?.cls || "badge-ghost"} font-mono font-bold">${escapeHtml(cycleType || "-")}</span>`;

/** `[Pending Approval]` tag for IEBGP IN_REVIEW overlay rows in reports (spec §7.1). */
export const pendingTag = () => `<span class="badge badge-sm badge-warning badge-outline font-mono">[Pending Approval]</span>`;

/** 5-field IEBGP composite key → "27/000101/26/2026/0003" */
export const formKeyText = (k) => (k ? [k.nno, k.vorgno, k.cyear, k.cyear2, String(k.runno).padStart(4, "0")].join("/") : "—");

/** 5-field IEBGP composite key → `/budget/form_view/:nno/:vorgno/:cyear/:cyear2/:runno` */
export const formKeyPath = (k) =>
	k ? ["form_view", k.nno, k.vorgno, k.cyear, k.cyear2, k.runno].map(encodeURIComponent).join("/") : "";

export const formatDateTime = (iso) => {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return escapeHtml(iso);
	const p = (n) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
