import "@amec/webasset/css/dataTable.min.css";
import dayjs from "dayjs";
import { showLoader } from "@amec/webasset/preloader";
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { createTable } from "@amec/webasset/dataTable";
import { tableOpt, escapeHtml, escapeAttribute } from "../utils.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import {
	getPurchaseOrders,
	getPurchaseOrderPdfUrl,
} from "../service/index.js";
import {
	STATUS_CONFIG,
	normalizeOrder,
	normalizeStatus,
	getStatusGroup,
	summarizeOrderItems,
	formatWebformKey,
	getDetailUrl,
	formatCurrency,
	formatCompactCurrency,
	triggerFileDownload,
} from "./shared.js";

let table = null;
let ordersData = [];
let activeGroupFilter = "";

function updateSummaryStats(rows) {
	const total = rows.length;
	const approvalRows = rows.filter(
		(r) => getStatusGroup(r.status) === "APPROVAL",
	);
	const attentionApproval = approvalRows.filter((r) =>
		["RETURNED", "REJECTED"].includes(normalizeStatus(r.status)),
	).length;

	const awaitingRows = rows.filter(
		(r) => getStatusGroup(r.status) === "AWAITING_SUPPLIER",
	);
	const unreadCount = awaitingRows.filter(
		(r) => normalizeStatus(r.status) === "ISSUED",
	).length;

	const inProgressRows = rows.filter(
		(r) => getStatusGroup(r.status) === "IN_PROGRESS",
	);
	const completedRows = rows.filter(
		(r) => getStatusGroup(r.status) === "COMPLETED",
	);
	const cancelledRows = rows.filter(
		(r) => getStatusGroup(r.status) === "CANCELLED",
	);
	const fulfilledAndProgress = [...inProgressRows, ...completedRows];

	const sumAmount = (list) =>
		list.reduce((acc, item) => acc + Number(item.totalAmount || 0), 0);

	$("#kpi-total-pos").text(String(total).padStart(2, "0"));
	$("#kpi-total-amount").text(formatCompactCurrency(sumAmount(rows)));

	$("#kpi-approval-pos").text(String(approvalRows.length).padStart(2, "0"));
	$("#kpi-approval-amount").text(formatCompactCurrency(sumAmount(approvalRows)));
	$("#kpi-approval-badge").text(`${attentionApproval} ACTION`);

	$("#kpi-awaiting-pos").text(String(awaitingRows.length).padStart(2, "0"));
	$("#kpi-awaiting-amount").text(formatCompactCurrency(sumAmount(awaitingRows)));
	$("#kpi-unread-badge").text(`${unreadCount} UNREAD`);

	$("#kpi-fulfilled-pos").text(
		String(fulfilledAndProgress.length).padStart(2, "0"),
	);
	$("#kpi-fulfilled-amount").text(
		formatCompactCurrency(sumAmount(fulfilledAndProgress)),
	);

	$("#tab-count-all").text(total);
	$("#tab-count-approval").text(approvalRows.length);
	$("#tab-count-awaiting").text(awaitingRows.length);
	$("#tab-count-progress").text(inProgressRows.length);
	$("#tab-count-completed").text(completedRows.length);
	$("#tab-count-cancelled").text(cancelledRows.length);
}

async function populateFilterSelects(rows) {
	const $vendor = $("#po-vendor-filter");
	const $plant = $("#po-plant-filter");
	$vendor.find("option:not(:first)").remove();
	$plant.find("option:not(:first)").remove();

	const vendorSet = new Set();
	const plantSet = new Set();

	rows.forEach((r) => {
		if (r.vendorCode) vendorSet.add(r.vendorCode);
		if (r.plantCode) plantSet.add(r.plantCode);
	});

	[...vendorSet].sort().forEach((code) => {
		$vendor.append(
			`<option value="${escapeAttribute(code)}">${escapeHtml(code)}</option>`,
		);
	});

	[...plantSet].sort().forEach((plant) => {
		$plant.append(
			`<option value="${escapeAttribute(plant)}">${escapeHtml(plant)}</option>`,
		);
	});

	await initSelect2("#po-vendor-filter, #po-plant-filter, #po-status-filter");
}

function applyAllFilters() {
	if (!table) return;
	const searchVal = ($("#po-search").val() || "").trim();
	const vendorVal = $("#po-vendor-filter").val() || "";
	const plantVal = $("#po-plant-filter").val() || "";
	const exactStatusVal = $("#po-status-filter").val() || "";

	table.search(searchVal);
	table.column(1).search([vendorVal, plantVal].filter(Boolean).join(" "));
	table.column(6).search(exactStatusVal || activeGroupFilter);
	table.draw();
}

async function initOrdersTable(rows) {
	const canReadPrice = can("po:read_price");
	const opt = { ...tableOpt };
	opt.data = rows;
	opt.order = [[0, "desc"]];
	opt.dom = `<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>`;
	opt.language = {
		...tableOpt.language,
		info: 'Showing <strong class="text-primary">_START_ - _END_</strong> of <strong class="text-primary">_TOTAL_</strong> Purchase Orders',
		infoEmpty:
			'Showing <strong class="text-primary">0 - 0</strong> of <strong class="text-primary">0</strong> Purchase Orders',
	};

	const baseDrawCallback = tableOpt.drawCallback;
	opt.drawCallback = function (settings) {
		if (typeof baseDrawCallback === "function") {
			baseDrawCallback.call(this, settings);
		}
		const api = this.api();
		const info = api.page.info();
		$("#active-view-summary").text(
			`Showing ${info.recordsDisplay} of ${info.recordsTotal} PO records`,
		);
	};

	opt.columns = [
		{
			data: "poNo",
			title: "PO No. / Revision",
			className: "align-top text-nowrap",
			render: (data, type, row) => {
				if (type !== "display") {
					return `${row.issueDate || ""} ${row.poNo || ""}`;
				}
				const issueStr = row.issueDate
					? dayjs(row.issueDate).format("YYYY-MM-DD")
					: "-";
				const wfTag = formatWebformKey(row.wfFormKey);
				return `
					<a href="${escapeAttribute(getDetailUrl(row))}"
						class="link link-hover font-mono font-bold text-primary text-sm block text-left">
						${escapeHtml(row.poNo || "-")}
					</a>
					<div class="font-mono text-mute">Rev. ${escapeHtml(String(row.revision).padStart(2, "0"))} (Doc ${row.docRev}) • ${escapeHtml(issueStr)}</div>
					${wfTag ? `<div class="font-mono text-xs text-info mt-0.5">WF: ${escapeHtml(wfTag)}</div>` : ""}
				`;
			},
		},
		{
			data: "vendorCode",
			title: "Vendor &amp; Ship-To / Buyer",
			className: "align-top",
			render: (data, type, row) => {
				if (type !== "display") {
					return `${row.vendorCode || ""} ${row.plantCode || ""} ${row.buyerName || ""}`;
				}
				return `
					<div class="font-mono font-bold text-primary">${escapeHtml(row.vendorCode || "-")}</div>
					<div class="text-secondary mt-0.5">${escapeHtml(row.plantCode || "-")}</div>
					<div class="text-mute">Buyer: ${escapeHtml(row.buyerName || "-")}</div>
				`;
			},
		},
		{
			data: null,
			title: "Part No. &amp; Description",
			className: "align-top",
			render: (data, type, row) => {
				const summary = summarizeOrderItems(row);
				if (type !== "display") {
					return summary.items
						.map(
							(it) =>
								`${it.partNo || ""} ${it.description || ""} ${it.drawingNo || ""}`,
						)
						.join(" ");
				}
				const extraBadge =
					summary.extraCount > 0
						? `<a href="${escapeAttribute(getDetailUrl(row))}"
								class="badge badge-sm badge-outline border-primary text-primary font-mono font-bold hover:bg-primary hover:text-white transition-colors">
								+${summary.extraCount} more
							</a>`
						: "";
				return `
					<div class="flex flex-wrap items-center gap-1.5">
						<span class="font-mono font-bold text-secondary">${escapeHtml(summary.primary.partNo || "-")}</span>
						${extraBadge}
					</div>
					<div class="text-primary font-medium truncate max-w-xs" title="${escapeAttribute(summary.primary.description || "")}">
						${escapeHtml(summary.primary.description || "-")}
					</div>
					${summary.primary.drawingNo ? `<div class="font-mono text-xs text-mute mt-0.5">DWG: ${escapeHtml(summary.primary.drawingNo)}</div>` : ""}
				`;
			},
		},
		{
			data: null,
			title: "Qty / Shipped",
			className: "text-right font-mono align-top text-nowrap",
			render: (data, type, row) => {
				const summary = summarizeOrderItems(row);
				if (type !== "display") return summary.totalQty;
				const unitText = summary.hasMixedUnits
					? "Mixed"
					: escapeHtml(summary.sharedUnit);
				return `
					<div class="font-bold text-primary">${summary.totalQty.toLocaleString("en-US")} <span class="text-mute font-normal">${unitText}</span></div>
					<div class="text-mute">${summary.lineCount} ${summary.lineCount === 1 ? "Line" : "Lines"} • Shipped: ${summary.totalShipped.toLocaleString("en-US")}</div>
				`;
			},
		},
		{
			data: "totalAmount",
			title: "Total Amount",
			visible: canReadPrice,
			className: "text-right font-mono align-top text-nowrap",
			render: (data, type, row) => {
				if (!canReadPrice) return "";
				if (type !== "display") return Number(data || 0);
				return `
					<div class="font-bold text-primary">${escapeHtml(formatCurrency(data, row.currency))}</div>
					<div class="text-mute">${escapeHtml(row.currency || "THB")}</div>
				`;
			},
		},
		{
			data: "targetDeliveryDate",
			title: "Earliest Due Date",
			className: "align-top text-nowrap font-mono",
			render: (data, type, row) => {
				if (type !== "display") return data || "";
				const dateStr = data ? dayjs(data).format("YYYY-MM-DD") : "-";
				const subTerm = canReadPrice
					? row.tradeTerms || row.paymentTerms || "-"
					: row.tradeTerms || "-";
				return `
					<div class="font-bold text-primary">${escapeHtml(dateStr)}</div>
					<div class="text-mute">${escapeHtml(subTerm)}</div>
				`;
			},
		},
		{
			data: "status",
			title: "Status",
			className: "align-top text-nowrap",
			render: (data, type, row) => {
				const statusKey = normalizeStatus(data);
				const groupKey = getStatusGroup(statusKey);
				if (type !== "display") return `${statusKey} ${groupKey}`;
				const cfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.ISSUED;
				const readTag = row.acknowledgedAt
					? `Ack ${dayjs(row.acknowledgedAt).format("MM-DD")}`
					: row.firstReadAt
						? `Read ${dayjs(row.firstReadAt).format("MM-DD")}`
						: "";
				return `
					<span class="badge badge-sm ${cfg.badge} font-bold uppercase">${escapeHtml(cfg.label)}</span>
					${readTag ? `<div class="font-mono text-xs text-mute mt-1">${escapeHtml(readTag)}</div>` : ""}
				`;
			},
		},
		{
			data: null,
			title: "Actions",
			orderable: false,
			searchable: false,
			className: "text-center align-top w-36",
			render: (data, type, row) => {
				const idOrPo = row.id || row.poNo;
				const pdfBtn = canReadPrice
					? `<button type="button" class="po-price-only js-download-po-pdf btn btn-sm btn-outline border-base-300 font-semibold flex items-center justify-center gap-1"
							data-id="${escapeAttribute(idOrPo)}">
							<span class="material-symbols-outlined text-[15px]">picture_as_pdf</span>
							<span>PO PDF</span>
						</button>`
					: "";
				return `
					<div class="flex flex-col gap-1 items-stretch">
						<a href="${escapeAttribute(getDetailUrl(row))}"
							class="btn btn-sm btn-primary font-bold flex items-center justify-center gap-1">
							<span class="material-symbols-outlined text-[15px]">visibility</span>
							<span>View Detail</span>
						</a>
						${pdfBtn}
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

async function reloadOrders() {
	const query = { limit: 500 };
	const readScope = scopeOf("po:read");
	const empno = String($("#user-login").attr("empno") || "").trim();
	// ponytail: SCM ORDERS table currently tracks BUYER/BUYERCODE (no DEPT_CODE yet);
	// non-ALL read scopes filter by current user's buyer code until DEPT_CODE is added to ORDERS.
	if (readScope !== "ALL" && empno) {
		query.buyer = empno;
	}

	const res = await getPurchaseOrders(query);
	const rawList = Array.isArray(res) ? res : res?.data || [];
	ordersData = rawList.map(normalizeOrder);

	updateSummaryStats(ordersData);
	await populateFilterSelects(ordersData);
	await initOrdersTable(ordersData);
	applyPagePolicy();
}

// Event Delegation (No inline JS in Blade)
$(document).on("click", ".po-status-tab", function () {
	const $tab = $(this);
	activeGroupFilter = $tab.data("group") || "";

	$(".po-status-tab").each(function () {
		const $btn = $(this);
		const isActive = $btn.is($tab);
		$btn.attr("aria-selected", String(isActive))
			.toggleClass("text-primary font-bold border-primary", isActive)
			.toggleClass("text-mute font-semibold border-transparent", !isActive);
	});

	if (activeGroupFilter) {
		syncSelect2Value("#po-status-filter", "");
	}
	this.scrollIntoView({ block: "nearest", inline: "nearest" });
	applyAllFilters();
});

$(document).on("input", "#po-search", applyAllFilters);
$(document).on(
	"change",
	"#po-vendor-filter, #po-plant-filter, #po-status-filter",
	applyAllFilters,
);

$(document).on("click", "#po-filter-reset", function () {
	$("#po-search").val("");
	syncSelect2Value("#po-vendor-filter", "");
	syncSelect2Value("#po-plant-filter", "");
	syncSelect2Value("#po-status-filter", "");
	activeGroupFilter = "";
	$('.po-status-tab[data-group=""]').trigger("click");
});

$(document).on("click", ".js-download-po-pdf", function () {
	if (!can("po:read_price")) return;
	const idOrPo = $(this).data("id");
	if (!idOrPo) return;
	triggerFileDownload(getPurchaseOrderPdfUrl(idOrPo));
});

$(document).on("click", "#export-po-list", async function () {
	if (!can("po:report")) return;
	if (!ordersData.length) {
		await showMessage("No Purchase Order records available to export.");
		return;
	}
	const canReadPrice = can("po:read_price");
	const headers = [
		"ORD ID",
		"PO No",
		"Revision",
		"DocRev",
		"Issue Date",
		"Vendor Code",
		"Ship-To Plant",
		"Buyer",
		"Primary Part No",
		"Primary Description",
		"Line Items",
		"Total Qty",
		"Shipped Qty",
		"Unit",
		...(canReadPrice ? ["Total Amount", "Currency"] : []),
		"Earliest Due Date",
		"Status",
		"Webform",
	];
	const csvRows = [
		headers.join(","),
		...ordersData.map((o) => {
			const summary = summarizeOrderItems(o);
			return [
				o.id,
				o.poNo,
				o.revision,
				o.docRev,
				o.issueDate,
				o.vendorCode,
				o.plantCode,
				o.buyerName,
				summary.primary.partNo,
				summary.primary.description,
				summary.lineCount,
				summary.hasMixedUnits ? "" : summary.totalQty,
				summary.hasMixedUnits ? "" : summary.totalShipped,
				summary.hasMixedUnits ? "Mixed Units" : summary.sharedUnit,
				...(canReadPrice ? [o.totalAmount, o.currency] : []),
				o.targetDeliveryDate,
				normalizeStatus(o.status),
				formatWebformKey(o.wfFormKey),
			]
				.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
				.join(",");
		}),
	];
	const blob = new Blob(["\uFEFF" + csvRows.join("\n")], {
		type: "text/csv;charset=utf-8;",
	});
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `purchase-orders-${dayjs().format("YYYYMMDD")}.csv`;
	a.click();
	URL.revokeObjectURL(url);
});

$(document).ready(async () => {
	try {
		await showLoader();
		await window.appReady;
		if (!can("po:read")) {
			await initOrdersTable([]);
			applyPagePolicy();
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูข้อมูลใบสั่งซื้อ (po:read)");
			return;
		}
		await reloadOrders();
	} catch (error) {
		console.error(error);
		await initOrdersTable([]);
		applyPagePolicy();
		await showMessage(
			error.message || "Error loading Purchase Orders from SCM",
		);
	} finally {
		await showLoader({ show: false });
	}
});
