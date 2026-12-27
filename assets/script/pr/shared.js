export function escapeHtml(val) {
	return String(val ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

export function formatMoney(val) {
	return Number(val ?? 0).toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
}

export function getAppBaseUrl() {
	return document.getElementById("app-env")?.value || "";
}

export function getCurrentEmpno() {
	return (
		document.getElementById("current-empno")?.value?.trim() ||
		document.querySelector('meta[name="empno"]')?.content?.trim() ||
		window.USER_EMPNO ||
		""
	);
}

export function getFiscalYearFromIsoDate(isoDate) {
	const d = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
	const year = d.getFullYear();
	const month = d.getMonth() + 1;
	return month >= 4 ? year : year - 1;
}

export function renderStatusBadge(status) {
	const map = {
		DRAFT: "badge-ghost",
		PENDING_APPROVAL: "badge-info",
		RETURNED: "badge-warning",
		APPROVED: "badge-success",
		REJECTED: "badge-error",
		CANCELLED: "badge-neutral",
		CONVERTED_TO_PO: "badge-primary",
	};
	const cls = map[status] || "badge-outline";
	return `<span class="badge badge-sm ${cls} font-mono font-bold">${escapeHtml(status)}</span>`;
}

export function renderApprovalGroupBadge(group) {
	if (!group) return '<span class="text-xs text-mute">-</span>';
	const labels = {
		REQ_START: { text: "Requester (Return)", cls: "badge-warning" },
		REQ_GRP: { text: "1. Requestor", cls: "badge-outline" },
		BUDGET_GRP: { text: "2. Budget", cls: "badge-info" },
		PUR_GRP: { text: "3. Purchaser", cls: "badge-primary" },
	};
	const cfg = labels[group] || { text: group, cls: "badge-outline" };
	return `<span class="badge badge-sm ${cfg.cls} font-mono">${escapeHtml(cfg.text)}</span>`;
}
