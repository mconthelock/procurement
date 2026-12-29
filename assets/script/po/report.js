import "@amec/webasset/css/dataTable.min.css";
import dayjs from "dayjs";
import { showLoader } from "@amec/webasset/preloader";
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { createTable } from "@amec/webasset/dataTable";
import { tableOpt, escapeHtml, escapeAttribute } from "../utils.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import { searchPurchaseOrderReport } from "../service/index.js";
import {
	STATUS_CONFIG,
	normalizeOrder,
	normalizeStatus,
	getStatusGroup,
	getOrderItems,
	summarizeOrderItems,
	getDetailUrl,
	formatCurrency,
	formatCompactCurrency,
} from "./shared.js";

let table = null;
let filteredOrders = [];
let reportMode = "HEADER"; // "HEADER" | "LINE_ITEM"

function readCriteria() {
	const readScope = scopeOf("po:read");
	const empno = String($("#user-login").attr("empno") || "").trim();
	const selectedBuyer = $("#rpt-buyer").val() || "";
	return {
		poNo: ($("#rpt-po-no").val() || "").trim(),
		partNo: ($("#rpt-part-no").val() || "").trim(),
		vendorCode: $("#rpt-vendor").val() || "",
		plantCode: $("#rpt-plant").val() || "",
		dateType: $("#rpt-date-type").val() || "ISSUE_DATE",
		dateFrom: $("#rpt-date-from").val() || "",
		dateTo: $("#rpt-date-to").val() || "",
		status: $("#rpt-status").val() || "",
		includeAllRevisions: $("#rpt-rev-scope").val() === "ALL",
		buyer: readScope !== "ALL" && empno ? empno : selectedBuyer,
		limit: 500,
	};
}

function countActiveCriteria(c) {
	const keys = [
		"poNo",
		"partNo",
		"vendorCode",
		"plantCode",
		"dateFrom",
		"dateTo",
		"status",
		"includeAllRevisions",
		"buyer",
	];
	return keys.filter((k) => Boolean(c[k])).length;
}

async function populateCriteriaSelects(orders) {
	const $vendor = $("#rpt-vendor");
	const $plant = $("#rpt-plant");
	const $buyer = $("#rpt-buyer");

	const curVendor = $vendor.val();
	const curPlant = $plant.val();
	const curBuyer = $buyer.val();

	$vendor.find("option:not(:first)").remove();
	$plant.find("option:not(:first)").remove();
	$buyer.find("option:not(:first)").remove();

	const vendorSet = new Set();
	const plantSet = new Set();
	const buyerSet = new Set();

	orders.forEach((o) => {
		if (o.vendorCode) vendorSet.add(o.vendorCode);
		if (o.plantCode) plantSet.add(o.plantCode);
		if (o.buyerName) buyerSet.add(o.buyerName);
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
	[...buyerSet].sort().forEach((buyer) => {
		$buyer.append(
			`<option value="${escapeAttribute(buyer)}">${escapeHtml(buyer)}</option>`,
		);
	});

	if (curVendor) $vendor.val(curVendor);
	if (curPlant) $plant.val(curPlant);
	if (curBuyer) $buyer.val(curBuyer);

	await initSelect2(
		"#rpt-vendor, #rpt-plant, #rpt-date-type, #rpt-status, #rpt-rev-scope, #rpt-buyer",
	);
}

function buildLineItemRows(orders, partQuery = "") {
	const q = partQuery.toLowerCase();
	const rows = [];
	orders.forEach((order) => {
		const items = getOrderItems(order);
		items.forEach((item, idx) => {
			if (q) {
				const text =
					`${item.partNo || ""} ${item.description || ""} ${item.drawingNo || ""}`.toLowerCase();
				if (!text.includes(q)) return;
			}
			rows.push({
				id: order.id,
				poNo: order.poNo,
				revision: order.revision,
				docRev: order.docRev,
				issueDate: order.issueDate,
				vendorCode: order.vendorCode,
				plantCode: order.plantCode,
				buyerName: order.buyerName,
				status: order.status,
				currency: order.currency || "THB",
				lineNo: item.lineNo || idx + 1,
				partNo: item.partNo,
				drawingNo: item.drawingNo,
				description: item.description,
				orderedQty: item.orderedQty,
				shippedQty: item.shippedQty,
				receivedQty: item.receivedQty,
				unit: item.unit || "PCS",
				unitPrice: item.unitPrice,
				lineTotal: item.lineTotal,
				dueDate: item.dueDate,
			});
		});
	});
	return rows;
}

function updateReportKpis(orders) {
	const totalPOs = orders.length;
	const totalLines = orders.reduce(
		(acc, o) => acc + getOrderItems(o).length,
		0,
	);
	const uniqueVendors = new Set(orders.map((o) => o.vendorCode).filter(Boolean))
		.size;
	const totalAmount = orders.reduce(
		(acc, o) => acc + Number(o.totalAmount || 0),
		0,
	);
	const awaitingRows = orders.filter(
		(o) => getStatusGroup(o.status) === "AWAITING_SUPPLIER",
	);
	const unreadCount = awaitingRows.filter(
		(o) => normalizeStatus(o.status) === "ISSUED",
	).length;
	const awaitingAmount = awaitingRows.reduce(
		(acc, o) => acc + Number(o.totalAmount || 0),
		0,
	);
	const fulfilledRows = orders.filter((o) =>
		["PARTIAL_SHIPPED", "SHIPPED", "CLOSED"].includes(
			normalizeStatus(o.status),
		),
	);
	const rate =
		totalPOs > 0 ? Math.round((fulfilledRows.length / totalPOs) * 100) : 0;

	$("#rpt-kpi-pos").text(String(totalPOs).padStart(2, "0"));
	$("#rpt-kpi-lines").text(`${totalLines} Lines`);
	$("#rpt-kpi-vendors").text(`${uniqueVendors} Vendors`);

	$("#rpt-kpi-amount").text(
		totalAmount >= 1_000_000
			? `฿${(totalAmount / 1_000_000).toFixed(2)}M`
			: formatCurrency(totalAmount, "THB"),
	);
	$("#rpt-kpi-amount-exact").text(formatCurrency(totalAmount, "THB"));

	$("#rpt-kpi-awaiting").text(String(awaitingRows.length).padStart(2, "0"));
	$("#rpt-kpi-unread").text(`${unreadCount} UNREAD`);
	$("#rpt-kpi-awaiting-amount").text(formatCompactCurrency(awaitingAmount));

	$("#rpt-kpi-fulfilled").text(String(fulfilledRows.length).padStart(2, "0"));
	$("#rpt-kpi-rate").text(`${rate}%`);
}

function getHeaderColumns() {
	const canReadPrice = can("po:read_price");
	return [
		{
			data: "poNo",
			title: "PO No. / Rev",
			className: "text-nowrap align-top",
			render: (data, type, row) => {
				if (type !== "display") return `${row.poNo || ""} ${row.issueDate || ""}`;
				return `
					<a href="${escapeAttribute(getDetailUrl(row))}"
						class="link link-hover font-mono font-bold text-primary block">
						${escapeHtml(row.poNo || "-")}
					</a>
					<span class="font-mono text-mute">Rev. ${escapeHtml(String(row.revision).padStart(2, "0"))} (Doc ${row.docRev})</span>
				`;
			},
		},
		{
			data: "issueDate",
			title: "Issue Date",
			className: "font-mono text-nowrap align-top",
			render: (data, type) =>
				type === "display" && data ? dayjs(data).format("YYYY-MM-DD") : data || "-",
		},
		{
			data: "vendorCode",
			title: "Vendor",
			className: "align-top font-mono",
			render: (data, type) =>
				type === "display"
					? `<div class="font-bold text-primary">${escapeHtml(data || "-")}</div>`
					: data || "",
		},
		{
			data: "plantCode",
			title: "Ship-To / Buyer",
			className: "align-top",
			render: (data, type, row) => {
				if (type !== "display")
					return `${row.plantCode || ""} ${row.buyerName || ""}`;
				return `
					<div class="font-semibold text-primary">${escapeHtml(row.plantCode || "-")}</div>
					<div class="text-mute">${escapeHtml(row.buyerName || "-")}</div>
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
					<div class="text-primary truncate max-w-xs" title="${escapeAttribute(summary.primary.description || "")}">
						${escapeHtml(summary.primary.description || "-")}
					</div>
				`;
			},
		},
		{
			data: null,
			title: "Qty / Shipped",
			className: "text-right font-mono text-nowrap align-top",
			render: (data, type, row) => {
				const summary = summarizeOrderItems(row);
				if (type !== "display") return summary.totalQty;
				return `
					<div class="font-bold text-primary">${summary.totalQty.toLocaleString("en-US")} ${summary.hasMixedUnits ? "Mixed" : escapeHtml(summary.sharedUnit)}</div>
					<div class="text-mute">${summary.lineCount} Lines • Ship: ${summary.totalShipped.toLocaleString("en-US")}</div>
				`;
			},
		},
		{
			data: "totalAmount",
			title: "Total Amount",
			visible: canReadPrice,
			className: "text-right font-mono text-nowrap align-top",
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
			title: "Earliest Due",
			className: "font-mono text-nowrap align-top",
			render: (data, type) =>
				type === "display" && data ? dayjs(data).format("YYYY-MM-DD") : data || "-",
		},
		{
			data: "status",
			title: "Status",
			className: "text-nowrap align-top",
			render: (data, type) => {
				const sKey = normalizeStatus(data);
				if (type !== "display") return sKey;
				const cfg = STATUS_CONFIG[sKey] || STATUS_CONFIG.ISSUED;
				return `<span class="badge badge-sm ${cfg.badge} font-bold uppercase">${escapeHtml(cfg.label)}</span>`;
			},
		},
	];
}

function getLineItemColumns() {
	const canReadPrice = can("po:read_price");
	return [
		{
			data: "poNo",
			title: "PO No. / Line",
			className: "text-nowrap align-top font-mono",
			render: (data, type, row) => {
				if (type !== "display") return `${row.poNo || ""} ${row.lineNo || ""}`;
				return `
					<a href="${escapeAttribute(getDetailUrl(row))}"
						class="link link-hover font-bold text-primary block">
						${escapeHtml(row.poNo || "-")}
					</a>
					<span class="text-mute">Line #${String(row.lineNo || 1).padStart(2, "0")}</span>
				`;
			},
		},
		{
			data: "partNo",
			title: "Part No. &amp; Drawing",
			className: "text-nowrap align-top font-mono",
			render: (data, type, row) => {
				if (type !== "display") return `${row.partNo || ""} ${row.drawingNo || ""}`;
				return `
					<div class="font-bold text-secondary">${escapeHtml(row.partNo || "-")}</div>
					<div class="text-xs text-mute">${escapeHtml(row.drawingNo || "-")}</div>
				`;
			},
		},
		{
			data: "description",
			title: "Description",
			className: "align-top",
			render: (data, type) =>
				type === "display"
					? `<div class="text-primary font-medium max-w-xs truncate" title="${escapeAttribute(data || "")}">${escapeHtml(data || "-")}</div>`
					: data || "",
		},
		{
			data: "vendorCode",
			title: "Vendor",
			className: "align-top font-mono",
			render: (data, type) =>
				type === "display"
					? `<div class="font-semibold text-primary">${escapeHtml(data || "-")}</div>`
					: data || "",
		},
		{
			data: "orderedQty",
			title: "Ordered / Shipped",
			className: "text-right font-mono text-nowrap align-top",
			render: (data, type, row) => {
				if (type !== "display") return Number(data || 0);
				return `
					<div class="font-bold text-primary">${Number(data || 0).toLocaleString("en-US")} ${escapeHtml(row.unit || "PCS")}</div>
					<div class="text-mute">Ship: ${Number(row.shippedQty || 0).toLocaleString("en-US")} • Rcv: ${Number(row.receivedQty || 0).toLocaleString("en-US")}</div>
				`;
			},
		},
		{
			data: "unitPrice",
			title: "Unit Price",
			visible: canReadPrice,
			className: "text-right font-mono text-nowrap align-top",
			render: (data, type, row) =>
				!canReadPrice
					? ""
					: type === "display"
						? escapeHtml(formatCurrency(data, row.currency))
						: Number(data || 0),
		},
		{
			data: "lineTotal",
			title: "Line Total",
			visible: canReadPrice,
			className: "text-right font-mono font-bold text-primary text-nowrap align-top",
			render: (data, type, row) =>
				!canReadPrice
					? ""
					: type === "display"
						? escapeHtml(formatCurrency(data, row.currency))
						: Number(data || 0),
		},
		{
			data: "dueDate",
			title: "Due Date",
			className: "font-mono text-nowrap align-top",
			render: (data, type) =>
				type === "display" && data ? dayjs(data).format("YYYY-MM-DD") : data || "-",
		},
		{
			data: "status",
			title: "Status",
			className: "text-nowrap align-top",
			render: (data, type) => {
				const sKey = normalizeStatus(data);
				if (type !== "display") return sKey;
				const cfg = STATUS_CONFIG[sKey] || STATUS_CONFIG.ISSUED;
				return `<span class="badge badge-sm ${cfg.badge} font-bold uppercase">${escapeHtml(cfg.label)}</span>`;
			},
		},
	];
}

async function renderReportTable(orders, partQuery = "") {
	const isLineMode = reportMode === "LINE_ITEM";
	const rows = isLineMode ? buildLineItemRows(orders, partQuery) : orders;
	const unitLabel = isLineMode ? "Line Items" : "Purchase Orders";

	$("#rpt-mode-label").text(
		isLineMode ? "Mode: Line-Item Detail" : "Mode: PO Header",
	);

	if (table) {
		table.destroy();
		table = null;
		$("#table").empty();
	}

	const opt = { ...tableOpt };
	opt.data = rows;
	opt.order = [[0, "desc"]];
	opt.dom = `<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>`;
	opt.language = {
		...tableOpt.language,
		info: `Showing <strong class="text-primary">_START_ - _END_</strong> of <strong class="text-primary">_TOTAL_</strong> ${unitLabel}`,
		infoEmpty: `Showing <strong class="text-primary">0 - 0</strong> of <strong class="text-primary">0</strong> ${unitLabel}`,
	};
	opt.columns = isLineMode ? getLineItemColumns() : getHeaderColumns();

	const baseDrawCallback = tableOpt.drawCallback;
	opt.drawCallback = function (settings) {
		if (typeof baseDrawCallback === "function") {
			baseDrawCallback.call(this, settings);
		}
		const info = this.api().page.info();
		$("#rpt-active-summary").text(
			`Showing ${info.recordsDisplay} of ${info.recordsTotal} ${unitLabel}`,
		);
	};

	table = await createTable(opt);

	const quickVal = ($("#rpt-quick-filter").val() || "").trim();
	if (quickVal) {
		table.search(quickVal).draw();
	}
}

async function runReportSearch() {
	const criteria = readCriteria();
	const activeCount = countActiveCriteria(criteria);
	$("#active-filter-badge").text(`${activeCount} ACTIVE`);

	const res = await searchPurchaseOrderReport(criteria);
	const rawList = Array.isArray(res) ? res : res?.data || [];
	filteredOrders = rawList.map(normalizeOrder);

	updateReportKpis(filteredOrders);
	await renderReportTable(filteredOrders, criteria.partNo);
}

// Event Delegation
$(document).on("submit", "#poReportSearchForm", async function (e) {
	e.preventDefault();
	try {
		await showLoader();
		await runReportSearch();
	} catch (error) {
		console.error(error);
		await showMessage(error.message || "Error running PO search report.");
	} finally {
		await showLoader({ show: false });
	}
});

$(document).on("click", ".js-report-mode", async function () {
	const nextMode = $(this).data("mode");
	if (!nextMode || nextMode === reportMode) return;
	reportMode = nextMode;

	$(".js-report-mode").each(function () {
		const isCurrent = $(this).data("mode") === reportMode;
		$(this)
			.toggleClass("btn-primary font-bold", isCurrent)
			.toggleClass(
				"btn-outline border-base-300 bg-white font-semibold",
				!isCurrent,
			);
	});

	await renderReportTable(
		filteredOrders,
		($("#rpt-part-no").val() || "").trim(),
	);
});

$(document).on("click", ".js-date-preset", function () {
	const preset = $(this).data("preset");
	const today = dayjs();

	if (preset === "ALL") {
		$("#rpt-date-from").val("");
		$("#rpt-date-to").val("");
	} else if (preset === "THIS_MONTH") {
		syncSelect2Value("#rpt-date-type", "ISSUE_DATE");
		$("#rpt-date-from").val(today.startOf("month").format("YYYY-MM-DD"));
		$("#rpt-date-to").val(today.endOf("month").format("YYYY-MM-DD"));
	} else if (preset === "LAST_30") {
		syncSelect2Value("#rpt-date-type", "ISSUE_DATE");
		$("#rpt-date-from").val(today.subtract(30, "day").format("YYYY-MM-DD"));
		$("#rpt-date-to").val(today.format("YYYY-MM-DD"));
	} else if (preset === "NEXT_7") {
		syncSelect2Value("#rpt-date-type", "TARGET_DELIVERY");
		$("#rpt-date-from").val(today.format("YYYY-MM-DD"));
		$("#rpt-date-to").val(today.add(7, "day").format("YYYY-MM-DD"));
	}

	$("#poReportSearchForm").trigger("submit");
});

$(document).on("click", "#rpt-reset-btn", function () {
	$("#poReportSearchForm")[0].reset();
	syncSelect2Value("#rpt-vendor", "");
	syncSelect2Value("#rpt-plant", "");
	syncSelect2Value("#rpt-date-type", "ISSUE_DATE");
	syncSelect2Value("#rpt-status", "");
	syncSelect2Value("#rpt-rev-scope", "LATEST");
	syncSelect2Value("#rpt-buyer", "");
	$("#rpt-quick-filter").val("");
	$("#poReportSearchForm").trigger("submit");
});

$(document).on("input", "#rpt-quick-filter", function () {
	if (!table) return;
	table.search(($(this).val() || "").trim()).draw();
});

$(document).on("click", "#print-report-btn", function () {
	if (!can("po:report")) return;
	window.print();
});

$(document).on("click", "#export-report-csv", async function () {
	if (!can("po:report")) return;
	const isLineMode = reportMode === "LINE_ITEM";
	const canReadPrice = can("po:read_price");
	const criteria = readCriteria();
	const exportRows = isLineMode
		? buildLineItemRows(filteredOrders, criteria.partNo)
		: filteredOrders;

	if (!exportRows.length) {
		await showMessage("No matched records available to export.");
		return;
	}

	let headers;
	let dataRows;

	if (isLineMode) {
		headers = [
			"ORD ID",
			"PO No",
			"Line #",
			"Issue Date",
			"Part No",
			"Drawing No",
			"Description",
			"Vendor Code",
			"Ship-To",
			"Ordered Qty",
			"Shipped Qty",
			"Received Qty",
			"Unit",
			...(canReadPrice ? ["Unit Price", "Line Total", "Currency"] : []),
			"Due Date",
			"Status",
		];
		dataRows = exportRows.map((r) => [
			r.id,
			r.poNo,
			r.lineNo,
			r.issueDate,
			r.partNo,
			r.drawingNo,
			r.description,
			r.vendorCode,
			r.plantCode,
			r.orderedQty,
			r.shippedQty,
			r.receivedQty,
			r.unit,
			...(canReadPrice ? [r.unitPrice, r.lineTotal, r.currency] : []),
			r.dueDate,
			normalizeStatus(r.status),
		]);
	} else {
		headers = [
			"ORD ID",
			"PO No",
			"Rev",
			"DocRev",
			"Issue Date",
			"Vendor Code",
			"Ship-To",
			"Buyer",
			"Primary Part No",
			"Line Items",
			"Total Qty",
			"Shipped Qty",
			"Unit",
			...(canReadPrice ? ["Total Amount", "Currency"] : []),
			"Earliest Due",
			"Status",
		];
		dataRows = exportRows.map((o) => {
			const s = summarizeOrderItems(o);
			return [
				o.id,
				o.poNo,
				o.revision,
				o.docRev,
				o.issueDate,
				o.vendorCode,
				o.plantCode,
				o.buyerName,
				s.primary.partNo,
				s.lineCount,
				s.hasMixedUnits ? "" : s.totalQty,
				s.hasMixedUnits ? "" : s.totalShipped,
				s.hasMixedUnits ? "Mixed Units" : s.sharedUnit,
				...(canReadPrice ? [o.totalAmount, o.currency] : []),
				o.targetDeliveryDate,
				normalizeStatus(o.status),
			];
		});
	}

	const csvContent = [
		headers.join(","),
		...dataRows.map((cols) =>
			cols.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","),
		),
	].join("\n");

	const blob = new Blob(["\uFEFF" + csvContent], {
		type: "text/csv;charset=utf-8;",
	});
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `po-report-${isLineMode ? "items" : "header"}-${dayjs().format("YYYYMMDD")}.csv`;
	a.click();
	URL.revokeObjectURL(url);
});

$(document).ready(async () => {
	try {
		await showLoader();
		await window.appReady;
		if (!can("po:report")) {
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูรายงานใบสั่งซื้อ (po:report)");
			window.location.href = `${process.env.APP_ENV}/orders`;
			return;
		}
		const initialCriteria = readCriteria();
		const res = await searchPurchaseOrderReport(initialCriteria);
		const rawList = Array.isArray(res) ? res : res?.data || [];
		filteredOrders = rawList.map(normalizeOrder);
		await populateCriteriaSelects(filteredOrders);
		updateReportKpis(filteredOrders);
		await renderReportTable(filteredOrders);
		applyPagePolicy();
	} catch (error) {
		console.error(error);
		await renderReportTable([]);
		applyPagePolicy();
		await showMessage(error.message || "Error initializing PO Search Report");
	} finally {
		await showLoader({ show: false });
	}
});
