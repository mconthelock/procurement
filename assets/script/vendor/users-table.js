import { formatDate, isValidDate } from "@amec/webasset/dayjs";
import { createTable } from "@amec/webasset/dataTable";
import { destroySelect2, clearSelect2 } from "@amec/webasset/select2";
import { showMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml, escapeAttribute } from "../utils.js";
import {
	getVendors,
	getVendorUsers,
	getVendorUserRequests,
	can,
} from "../service/index.js";
import {
	normalizeArray,
	toggleTabButtons,
	initVendorSelect2,
	populateSelectOptions,
	exportCsv,
} from "./shared.js";

export const STATUS_CONFIG = {
	ACTIVE: { label: "Active", badge: "badge-success" },
	PENDING: { label: "Pending", badge: "badge-warning" },
	INACTIVE: { label: "Inactive", badge: "badge-error" },
};

const REQUEST_STATUS_CONFIG = {
	PENDING_APPROVAL: { label: "Pending Approval", badge: "badge-warning" },
	APPROVED: { label: "Approved & Synced", badge: "badge-success" },
	REJECTED: { label: "Rejected", badge: "badge-error" },
	SYNC_FAILED: { label: "Sync Failed", badge: "badge-error" },
};

const ACTION_TYPE_CONFIG = {
	CREATE: { label: "CREATE", badge: "badge-info" },
	UPDATE: { label: "UPDATE", badge: "badge-warning" },
	DELETE: { label: "DEACTIVATE", badge: "badge-error" },
};

const DEFAULT_POSITIONS = [
	"Sales / Coordinator",
	"Production / Planning",
	"Logistics / Delivery",
	"Quality Assurance (QA)",
	"Accounting / Finance",
	"Management / Director",
];

let table = null;
let usersData = [];
let requestsData = [];
let vendorsList = [];
let activeStatusFilter = "";

export function normalizeUserStatus(status) {
	if (
		status === 1 ||
		status === "1" ||
		String(status).toUpperCase() === "ACTIVE"
	) {
		return "ACTIVE";
	}
	if (
		status === 0 ||
		status === "0" ||
		String(status).toUpperCase() === "PENDING"
	) {
		return "PENDING";
	}
	return "INACTIVE";
}

export function findUserById(id) {
	return usersData.find((u) => String(u.USER_ID) === String(id)) || null;
}

export function getVendorNameByCode(code) {
	if (!code) return "";
	const v = vendorsList.find(
		(item) => String(item.VND_CODE || item.VND_ID) === String(code),
	);
	return v?.VND_NAME || "";
}

function updateSummaryStats(rows) {
	const total = rows.length;
	const active = rows.filter(
		(u) => normalizeUserStatus(u.USER_STATUS) === "ACTIVE",
	).length;
	const pending = rows.filter(
		(u) => normalizeUserStatus(u.USER_STATUS) === "PENDING",
	).length;
	const inactive = rows.filter(
		(u) => normalizeUserStatus(u.USER_STATUS) === "INACTIVE",
	).length;
	const uniqueVendors = new Set(rows.map((u) => u.VND_CODE).filter(Boolean))
		.size;
	const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;

	$("#kpi-total-users").text(total);
	$("#kpi-vendor-count").text(`${uniqueVendors} Vendors`);
	$("#kpi-active-users").text(active);
	$("#kpi-active-rate").text(`${activeRate}%`);
	$("#kpi-pending-users").text(pending);
	$("#kpi-inactive-users").text(inactive);

	$("#tab-count-all").text(total);
	$("#tab-count-active").text(active);
	$("#tab-count-pending").text(pending);
	$("#tab-count-inactive").text(inactive);
}

function renderApprovalRequestsTable(rows) {
	const canManage = can("vendor:manage_users");
	const pendingCount = rows.filter(
		(r) => r.STATUS === "PENDING_APPROVAL",
	).length;
	$("#vusr-req-pending-badge").text(`${pendingCount} Pending`);

	if (!rows.length) {
		$("#vusr-requests-tbody").html(
			`<tr><td colspan="7" class="text-center py-6 text-mute">ยังไม่มีคำขอเปลี่ยนแปลงบัญชีผู้ใช้งานคู่ค้า</td></tr>`,
		);
		return;
	}

	const html = rows
		.slice(0, 30)
		.map((r) => {
			const act = ACTION_TYPE_CONFIG[r.ACTION_TYPE] || {
				label: r.ACTION_TYPE || "-",
				badge: "badge-outline",
			};
			const st = REQUEST_STATUS_CONFIG[r.STATUS] || {
				label: r.STATUS || "-",
				badge: "badge-outline",
			};
			const formLink = r.FORM_URL
				? `<a href="${escapeAttribute(r.FORM_URL)}" target="_blank" rel="noopener noreferrer"
					class="btn btn-sm btn-outline border-primary text-primary font-mono gap-1">
					<span class="material-symbols-outlined text-[16px]">open_in_new</span>
					<span>Open Form</span>
				</a>`
				: `<span class="text-xs text-mute">-</span>`;
			const retryBtn =
				canManage && r.STATUS === "SYNC_FAILED"
					? `<button type="button" class="js-retry-vusr-sync btn btn-sm btn-error text-white gap-1"
						data-id="${escapeAttribute(r.ID)}">
						<span class="material-symbols-outlined text-[16px]">sync</span>
						<span>Retry Sync</span>
					</button>`
					: "";

			return `
				<tr class="border-b border-base-200 hover:bg-base-200/40">
					<td class="font-mono font-bold text-primary">
						${escapeHtml(r.FORM_NO || `#${r.ID}`)}
					</td>
					<td>
						<span class="badge badge-sm ${act.badge} font-mono font-bold">${escapeHtml(act.label)}</span>
					</td>
					<td>
						<div class="font-mono font-bold text-primary">${escapeHtml(r.VND_CODE || "-")}</div>
						<div class="text-xs text-mute">${escapeHtml(r.VND_NAME || "")}</div>
					</td>
					<td>
						<div class="font-bold text-primary">${escapeHtml(r.USER_NAME || "-")}</div>
						<div class="font-mono text-xs text-secondary">${escapeHtml(r.USER_LOGIN || "-")} • ${escapeHtml(r.USER_EMAIL || "-")}</div>
					</td>
					<td class="font-mono text-primary">${escapeHtml(r.REQUESTER_EMPNO || "-")}</td>
					<td>
						<span class="badge badge-sm ${st.badge} font-bold">${escapeHtml(st.label)}</span>
						${r.SYNC_ERROR ? `<div class="text-xs text-error mt-1 max-w-xs truncate" title="${escapeAttribute(r.SYNC_ERROR)}">${escapeHtml(r.SYNC_ERROR)}</div>` : ""}
					</td>
					<td class="text-center">
						<div class="flex flex-wrap items-center justify-center gap-1">
							${formLink}
							${retryBtn}
						</div>
					</td>
				</tr>
			`;
		})
		.join("");

	$("#vusr-requests-tbody").html(html);
}

async function populateVendorSelects() {
	const vendorMap = new Map();
	vendorsList.forEach((v) => {
		const code = v.VND_CODE || v.VND_ID;
		if (code && !vendorMap.has(code)) {
			vendorMap.set(code, v.VND_NAME || code);
		}
	});
	usersData.forEach((u) => {
		if (u.VND_CODE && !vendorMap.has(u.VND_CODE)) {
			vendorMap.set(u.VND_CODE, u.VND_NAME || u.VND_CODE);
		}
	});

	const vendorEntries = [...vendorMap.entries()].map(([code, name]) => ({
		value: code,
		label: `${code} — ${name}`,
	}));

	const positionSet = new Set(DEFAULT_POSITIONS);
	usersData.forEach((u) => {
		const pos = String(
			u.USER_POSITION || u.USER_ROLE || u.USER_DEPT || "",
		).trim();
		if (pos) positionSet.add(pos);
	});
	const positions = [...positionSet].sort();

	await destroySelect2("#user-vendor-filter");
	await destroySelect2("#modal-user-vendor");
	await destroySelect2("#user-role-filter");
	await destroySelect2("#modal-user-role");

	populateSelectOptions($("#user-vendor-filter"), vendorEntries, {
		mapOption: (o) => o,
	});
	populateSelectOptions($("#modal-user-vendor"), vendorEntries, {
		mapOption: (o) => o,
	});
	populateSelectOptions($("#user-role-filter"), positions);
	populateSelectOptions($("#modal-user-role"), positions);

	await initVendorSelect2("#user-vendor-filter", {
		placeholder: "All Registered Vendors",
	});
	await initVendorSelect2("#modal-user-vendor", {
		placeholder: "Search & Select Registered Vendor...",
		dropdownParent: $("#vendorUserModal"),
	});
	await initVendorSelect2("#user-role-filter", {
		placeholder: "All Positions / Duties",
	});
	await initVendorSelect2("#modal-user-role", {
		placeholder: "Select or type position...",
		tags: true,
		dropdownParent: $("#vendorUserModal"),
	});
}

export function updateSelectedCounter() {
	const $boxes = $("#table tbody .user-row-select");
	const $checked = $("#table tbody .user-row-select:checked");
	$("#selected-counter").text(`${$checked.length} items`);

	const headerCb = $("#user-header-checkbox")[0];
	if (headerCb) {
		headerCb.checked = $boxes.length > 0 && $checked.length === $boxes.length;
		headerCb.indeterminate =
			$checked.length > 0 && $checked.length < $boxes.length;
	}
}

export function applyUserFilters() {
	if (!table) return;
	const searchVal = ($("#user-search").val() || "").trim();
	const vendorVal = $("#user-vendor-filter").val() || "";
	const roleVal = $("#user-role-filter").val() || "";

	table.search(searchVal);
	table.column(2).search(vendorVal);
	table.column(3).search(roleVal);
	table.column(5).search(activeStatusFilter);
	table.draw();
}

export function setUserStatusTab($tab) {
	activeStatusFilter = $tab.data("status") || "";
	toggleTabButtons(".user-status-tab", $tab);
	applyUserFilters();
}

export function resetUserFilters() {
	$("#user-search").val("");
	clearSelect2("#user-vendor-filter");
	clearSelect2("#user-role-filter");
	setUserStatusTab($('.user-status-tab[data-status=""]'));
}

async function initUsersTable(rows) {
	const canManage = can("vendor:manage_users");
	const opt = { ...tableOpt };
	opt.data = rows;
	opt.order = [[1, "asc"]];
	opt.dom = `<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>`;
	opt.language = {
		...tableOpt.language,
		info: 'Showing <strong class="text-primary">_START_ - _END_</strong> of <strong class="text-primary">_TOTAL_</strong> Vendor Users',
		infoEmpty:
			'Showing <strong class="text-primary">0 - 0</strong> of <strong class="text-primary">0</strong> Vendor Users',
	};

	const baseDrawCallback = tableOpt.drawCallback;
	opt.drawCallback = function (settings) {
		if (typeof baseDrawCallback === "function") {
			baseDrawCallback.call(this, settings);
		}
		const api = this.api();
		const info = api.page.info();
		$("#active-view-summary").text(
			`Showing ${info.recordsDisplay} of ${info.recordsTotal} User accounts`,
		);
		updateSelectedCounter();
	};

	opt.columns = [
		{
			data: null,
			orderable: false,
			searchable: false,
			className: "w-10 text-center",
			title: `<input id="user-header-checkbox" type="checkbox" class="checkbox checkbox-sm checkbox-accent border-white" />`,
			render: (data, type, row) =>
				`<input type="checkbox" class="user-row-select checkbox checkbox-sm checkbox-primary" data-id="${escapeAttribute(row.USER_ID)}" />`,
		},
		{
			data: "USER_NAME",
			title: "User Account &amp; Contact",
			render: (data, type, row) => {
				if (type !== "display") {
					return `${row.USER_NAME || ""} ${row.USER_LOGIN || ""} ${row.USER_EMAIL || ""}`;
				}
				const pendingTag = row.PENDING_REQUEST
					? `<a href="${escapeAttribute(row.PENDING_REQUEST.FORM_URL || "#")}" target="_blank" rel="noopener noreferrer"
						class="badge badge-sm badge-warning font-mono font-bold mt-1 gap-1">
						PENDING ${escapeHtml(row.PENDING_REQUEST.ACTION_TYPE)}: ${escapeHtml(row.PENDING_REQUEST.FORM_NO || "")}
					</a>`
					: "";
				return `
					<button type="button" class="js-open-user-drawer link link-hover font-bold text-primary text-sm block text-left"
						data-id="${escapeAttribute(row.USER_ID)}">
						${escapeHtml(row.USER_NAME || "-")}
					</button>
					<div class="font-mono text-xs text-secondary">${escapeHtml(row.USER_LOGIN || "-")}</div>
					<div class="font-mono text-xs text-mute">${escapeHtml(row.USER_EMAIL || "-")}</div>
					${pendingTag}
				`;
			},
		},
		{
			data: "VND_CODE",
			title: "Assigned Vendor Entity",
			render: (data, type, row) => {
				if (type !== "display") {
					return `${row.VND_CODE || ""} ${row.VND_NAME || ""}`;
				}
				return `
					<div class="font-mono font-bold text-primary">${escapeHtml(row.VND_CODE || "-")}</div>
					<div class="text-mute">${escapeHtml(row.VND_NAME || "-")}</div>
				`;
			},
		},
		{
			data: "USER_ROLE",
			title: "Position / Responsibility",
			render: (data, type, row) => {
				const pos = String(
					row.USER_POSITION || data || row.USER_DEPT || "",
				).trim();
				if (type !== "display") return pos;
				if (!pos) return '<span class="text-mute italic">-</span>';
				return `<span class="badge badge-sm badge-outline border-base-300 text-primary font-medium">${escapeHtml(pos)}</span>`;
			},
		},
		{
			data: "LAST_LOGIN",
			title: "Last Sign-In",
			className: "text-nowrap",
			render: (data, type) => {
				if (type !== "display") return data || "";
				if (!data) {
					return `<span class="font-mono text-mute italic">Never signed in</span>`;
				}
				return isValidDate(data)
					? `<div class="font-mono font-semibold text-primary">${formatDate(data, "YYYY-MM-DD")}</div>
					   <div class="font-mono text-xs text-mute">${formatDate(data, "HH:mm")} ICT</div>`
					: `<span class="font-mono text-primary">${escapeHtml(data)}</span>`;
			},
		},
		{
			data: "USER_STATUS",
			title: "Status",
			className: "text-center",
			render: (data, type) => {
				const statusKey = normalizeUserStatus(data);
				if (type !== "display") return statusKey;
				const cfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.INACTIVE;
				return `<span class="badge badge-sm ${cfg.badge} font-bold uppercase">${cfg.label}</span>`;
			},
		},
		{
			data: null,
			title: "Actions",
			orderable: false,
			searchable: false,
			className: "text-center w-40",
			render: (data, type, row) => {
				const hasPending = Boolean(row.PENDING_REQUEST);
				const editBtn = canManage
					? `<button type="button" class="js-edit-user btn btn-sm btn-outline border-base-300 font-semibold flex items-center justify-center gap-1 ${hasPending ? "btn-disabled opacity-50" : ""}"
						${hasPending ? 'disabled title="Pending approval request in progress"' : ""}
						data-id="${escapeAttribute(row.USER_ID)}">
						<span class="material-symbols-outlined text-[16px]">edit</span>
						<span>Edit</span>
					</button>`
					: "";
				const deleteBtn = canManage
					? `<button type="button" class="js-delete-user btn btn-sm btn-outline btn-error font-semibold flex items-center justify-center gap-1 ${hasPending ? "btn-disabled opacity-50" : ""}"
						${hasPending ? 'disabled title="Pending approval request in progress"' : ""}
						data-id="${escapeAttribute(row.USER_ID)}">
						<span class="material-symbols-outlined text-[16px]">person_off</span>
						<span>Delete</span>
					</button>`
					: "";
				return `
					<div class="flex flex-col gap-1 items-stretch">
						<button type="button" class="js-open-user-drawer btn btn-sm btn-primary font-bold flex items-center justify-center gap-1"
							data-id="${escapeAttribute(row.USER_ID)}">
							<span class="material-symbols-outlined text-[16px]">visibility</span>
							<span>Inspect</span>
						</button>
						${editBtn}
						${deleteBtn}
					</div>
				`;
			},
		},
	];

	if (!table) {
		table = await createTable(opt);
	} else {
		table.clear();
		table.rows.add(rows);
		table.draw();
	}
}

export async function reloadUsers() {
	const [usersRes, vendorsRes, requestsRes] = await Promise.allSettled([
		getVendorUsers(),
		getVendors(),
		getVendorUserRequests(),
	]);

	if (vendorsRes.status === "fulfilled") {
		vendorsList = normalizeArray(vendorsRes.value);
	}

	usersData =
		usersRes.status === "fulfilled" ? normalizeArray(usersRes.value) : [];

	requestsData =
		requestsRes.status === "fulfilled"
			? normalizeArray(requestsRes.value)
			: [];

	updateSummaryStats(usersData);
	renderApprovalRequestsTable(requestsData);
	await populateVendorSelects();
	await initUsersTable(usersData);
}

export async function exportVendorUsersCsv() {
	if (!usersData.length) {
		await showMessage("No vendor user records available to export.");
		return;
	}
	exportCsv(
		`vendor-users-${formatDate(new Date(), "YYYYMMDD")}.csv`,
		[
			"User ID",
			"Full Name",
			"Login ID",
			"Email",
			"Phone",
			"Vendor Code",
			"Vendor Name",
			"Role",
			"Status",
			"Last Login",
		],
		usersData.map((u) => [
			u.USER_ID,
			u.USER_NAME,
			u.USER_LOGIN,
			u.USER_EMAIL,
			u.USER_PHONE,
			u.VND_CODE,
			u.VND_NAME,
			u.USER_ROLE,
			normalizeUserStatus(u.USER_STATUS),
			u.LAST_LOGIN,
		]),
	);
}
