import dayjs from "dayjs";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { escapeHtml } from "../utils.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import {
	getPurchaseOrderDetail,
	getPurchaseOrderAuditLogs,
	getPurchaseOrderEdi,
	revisePurchaseOrder,
	getPurchaseOrderPdfUrl,
	getPurchaseOrderAuditCsvUrl,
} from "../service/index.js";
import {
	STATUS_CONFIG,
	normalizeOrder,
	normalizeStatus,
	canReviseOrder,
	summarizeOrderItems,
	formatWebformKey,
	getDetailUrl,
	formatCurrency,
	triggerFileDownload,
} from "./shared.js";

let currentOrder = null;

function formatDateTime(val) {
	if (!val) return "-";
	const d = dayjs(val);
	return d.isValid() ? d.format("YYYY-MM-DD HH:mm") : String(val);
}

function renderAlertBanner(order, statusKey) {
	const $alert = $("#detail-po-alert");
	let title = "";
	let text = "";

	if (statusKey === "DRAFT_APPROVAL") {
		title = "APPROVAL DRAFT IN PROGRESS";
		text =
			"This Purchase Order is currently in Draft Approval and has not yet been released to the supplier.";
	} else if (statusKey === "PENDING_APPROVAL") {
		title = "PENDING WEBFORM APPROVAL";
		text =
			"Waiting for internal approval workflow completion before releasing to SCM Supplier Portal.";
	} else if (statusKey === "RETURNED" || statusKey === "REJECTED") {
		title = `WEBFORM ${statusKey}`;
		text =
			"This Purchase Order was returned or rejected during approval. Review buyer remarks and resubmit via Webform.";
	} else if (statusKey === "ISSUED") {
		title = "ISSUED — AWAITING SUPPLIER READ & ACKNOWLEDGMENT";
		text =
			"PO has been released to the supplier portal. Supplier has not opened or acknowledged this order yet.";
	}

	if (title) {
		$("#detail-alert-title").text(title);
		$("#detail-alert-text").text(text);
		$alert.removeClass("hidden").addClass("flex");
	} else {
		$alert.addClass("hidden").removeClass("flex");
	}
}

function renderShipmentsAndAsns(order) {
	// Shipment Schedules across all items
	const schedules = [];
	(order.items || []).forEach((item) => {
		(item.shipmentSchedules || []).forEach((s) => {
			schedules.push({
				lineNo: item.lineNo,
				partNo: item.partNo,
				unit: item.unit,
				...s,
			});
		});
	});

	$("#badge-count-schedules").text(schedules.length);
	const $schedBody = $("#detail-schedules-tbody").empty();
	if (!schedules.length) {
		$schedBody.append(
			`<tr><td colspan="7" class="text-center text-mute py-4">No split shipment schedules recorded.</td></tr>`,
		);
	} else {
		schedules.forEach((s) => {
			$schedBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors">
					<td class="font-mono text-center">${String(s.lineNo || 1).padStart(2, "0")}-${s.splitSeq || 1}</td>
					<td class="font-mono font-bold text-secondary">${escapeHtml(s.partNo || "-")}</td>
					<td class="text-right font-mono font-bold text-primary">${Number(s.scheduledQty || 0).toLocaleString("en-US")} ${escapeHtml(s.unit || "PCS")}</td>
					<td class="font-mono text-nowrap">${escapeHtml(s.promisedShipDate || "-")}</td>
					<td class="font-mono text-nowrap">${escapeHtml(s.estimatedArrivalDate || "-")}</td>
					<td class="font-mono text-info">${escapeHtml(s.asnNo || "-")}</td>
					<td><span class="badge badge-sm badge-outline font-mono uppercase">${escapeHtml(s.status || "SCHEDULED")}</span></td>
				</tr>
			`);
		});
	}

	// ASNs
	const asns = Array.isArray(order.asns) ? order.asns : [];
	$("#badge-count-asns").text(asns.length);
	const $asnBody = $("#detail-asns-tbody").empty();
	if (!asns.length) {
		$asnBody.append(
			`<tr><td colspan="6" class="text-center text-mute py-4">No Advance Shipping Notices (ASN) issued yet.</td></tr>`,
		);
	} else {
		asns.forEach((asn) => {
			const totalDispatched = (asn.items || []).reduce(
				(acc, it) => acc + Number(it.dispatchQty || 0),
				0,
			);
			const totalReceived = (asn.items || []).reduce(
				(acc, it) => acc + Number(it.receivedQty || 0),
				0,
			);
			$asnBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors">
					<td class="font-mono font-bold text-info text-nowrap">${escapeHtml(asn.asnNo || "-")}</td>
					<td>
						<div class="font-semibold text-primary">${escapeHtml(asn.carrierName || "-")}</div>
						<div class="font-mono text-xs text-mute">${escapeHtml(asn.truckPlateNo || "-")} • ${escapeHtml(asn.driverName || "-")}</div>
					</td>
					<td class="font-mono">${escapeHtml(asn.receivingDock || "-")}</td>
					<td class="font-mono text-nowrap">
						<div>ETA: ${escapeHtml(formatDateTime(asn.estimatedArrivalTime))}</div>
						${asn.receiveTime ? `<div class="text-success text-xs">Rcv: ${escapeHtml(formatDateTime(asn.receiveTime))}</div>` : ""}
					</td>
					<td class="text-right font-mono">
						<div class="font-bold text-primary">${totalDispatched.toLocaleString("en-US")}</div>
						<div class="text-mute text-xs">Rcv: ${totalReceived.toLocaleString("en-US")}</div>
					</td>
					<td><span class="badge badge-sm badge-info font-mono uppercase">${escapeHtml(asn.status || "CREATED")}</span></td>
				</tr>
			`);
		});
	}
}

function renderAuditLogs(logs) {
	const list = Array.isArray(logs) ? logs : [];
	$("#badge-count-history").text(list.length);
	const $historyBody = $("#detail-history-tbody").empty();

	if (!list.length) {
		$historyBody.append(
			`<tr><td colspan="6" class="text-center text-mute py-4">No audit trail records found.</td></tr>`,
		);
		return;
	}

	list.forEach((h) => {
		$historyBody.append(`
			<tr class="hover:bg-base-200/60 transition-colors">
				<td class="font-mono text-primary text-nowrap">${escapeHtml(formatDateTime(h.timestamp))}</td>
				<td><span class="badge badge-sm badge-outline font-mono">${escapeHtml(h.actionCode || "-")}</span></td>
				<td class="font-bold text-primary">${escapeHtml(h.workflowEvent || "-")}</td>
				<td>
					<div class="font-semibold text-secondary">${escapeHtml(h.actorName || "-")}</div>
					<div class="text-xs text-mute">${escapeHtml(h.actorOrg || "-")}</div>
				</td>
				<td class="text-mute">
					<div>${escapeHtml(h.details || "-")}</div>
					${h.ipAddress ? `<div class="font-mono text-xs text-mute">IP: ${escapeHtml(h.ipAddress)}</div>` : ""}
				</td>
				<td><span class="badge badge-sm badge-ghost font-mono">${escapeHtml(h.status || "-")}</span></td>
			</tr>
		`);
	});
}

function renderOrderDetail(order) {
	const readScope = scopeOf("po:read");
	const empno = String($("#user-login").attr("empno") || "").trim();
	if (readScope !== "ALL" && empno) {
		const buyerCandidates = [order.buyerCode, order.buyerName]
			.map((v) => String(v || "").trim())
			.filter(Boolean);
		if (buyerCandidates.length > 0 && !buyerCandidates.includes(empno)) {
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูใบสั่งซื้อของหน่วยงานอื่น");
			window.location.href = `${process.env.APP_ENV}/orders`;
			return;
		}
	}

	currentOrder = order;
	const canReadPrice = can("po:read_price");
	const canWrite = can("po:write");
	const statusKey = normalizeStatus(order.status);
	const statusCfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.ISSUED;
	const currency = order.currency || "THB";
	const itemSummary = summarizeOrderItems(order);
	const items = itemSummary.items;
	const wfTag = formatWebformKey(order.wfFormKey);

	// Section 1: Header
	$("#detail-po-number").text(order.poNo || "-");
	$("#detail-po-vendor").text(order.vendorCode || "-");
	$("#detail-po-status")
		.removeClass(
			"badge-primary badge-error badge-warning badge-success badge-info badge-ghost",
		)
		.addClass(statusCfg.badge)
		.text(statusCfg.label);
	$("#detail-po-rev").text(
		`Rev. ${String(order.revision).padStart(2, "0")} • DocRev ${order.docRev}`,
	);
	if (wfTag) {
		$("#detail-po-webform").text(`WF ${wfTag}`).removeClass("hidden");
	} else {
		$("#detail-po-webform").addClass("hidden");
	}

	$("#detail-vendor-code").text(order.vendorCode || "-");
	$("#detail-buyer-name").text(order.buyerName || order.buyerCode || "-");
	$("#detail-issue-date").text(
		order.issueDate ? dayjs(order.issueDate).format("YYYY-MM-DD") : "-",
	);
	$("#detail-ref-no").text(order.refNo || "-");

	$("#detail-btn-revise").toggleClass(
		"hidden",
		!(canWrite && canReviseOrder(order)),
	);
	renderAlertBanner(order, statusKey);

	// Section 2: KPI Ribbon
	const subtotal =
		items.reduce((acc, item) => acc + Number(item.lineTotal || 0), 0) ||
		Number(order.totalAmount || 0);
	const vat = subtotal * 0.07;
	const grandTotal = subtotal + vat;

	$("#kpi-detail-amount").text(formatCurrency(subtotal, currency));
	$("#kpi-detail-currency").text(currency);
	const qtySummaryText = itemSummary.hasMixedUnits
		? `${itemSummary.lineCount} Line Items • Mixed Units`
		: `${itemSummary.lineCount} Line ${itemSummary.lineCount === 1 ? "Item" : "Items"} • ${itemSummary.totalQty.toLocaleString("en-US")} ${itemSummary.sharedUnit}`;
	$("#kpi-detail-qty-summary").text(qtySummaryText);
	$("#kpi-detail-terms").text(order.paymentTerms || "-");

	$("#kpi-detail-delivery").text(
		order.targetDeliveryDate
			? dayjs(order.targetDeliveryDate).format("YYYY-MM-DD")
			: "-",
	);
	$("#kpi-detail-shipby").text(order.shipBy || "Standard Transport");
	$("#kpi-detail-incoterm").text(order.tradeTerms || "-");

	$("#kpi-detail-plant-code").text(order.plantCode || "-");
	$("#kpi-detail-dock").text(order.dockGate || "-");
	$("#kpi-detail-fulfillment").text(
		`Shipped ${itemSummary.totalShipped.toLocaleString("en-US")} / Rcv ${itemSummary.totalReceived.toLocaleString("en-US")}`,
	);

	$("#kpi-detail-ack").text(
		order.acknowledgedAt
			? formatDateTime(order.acknowledgedAt)
			: order.firstReadAt
				? `Read ${formatDateTime(order.firstReadAt)}`
				: "Not Read Yet",
	);
	$("#kpi-detail-approved").text(
		order.approvedAt
			? `${formatDateTime(order.approvedAt)}${order.approvedBy ? ` (${order.approvedBy})` : ""}`
			: "-",
	);
	$("#kpi-detail-asn-count").text(`${order.asns.length} ASN`);

	// Tab 1: Line Items
	$("#badge-count-items").text(items.length);
	$("#items-currency-badge").text(`CURRENCY: ${currency}`);
	const $itemsBody = $("#detail-items-tbody").empty();
	if (!items.length) {
		$itemsBody.append(
			`<tr><td colspan="7" class="text-center text-mute py-4">No line items found.</td></tr>`,
		);
	} else {
		items.forEach((item, idx) => {
			$itemsBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors ${item.isCancelled ? "opacity-50 line-through" : ""}">
					<td class="text-center font-mono text-mute">${String(item.lineNo || idx + 1).padStart(2, "0")}</td>
					<td>
						<div class="font-mono font-bold text-secondary">${escapeHtml(item.partNo || "-")}</div>
						<div class="font-mono text-xs text-mute">
							${item.drawingNo ? `DWG: ${escapeHtml(item.drawingNo)}` : ""}
							${item.boi ? ` • BOI: ${escapeHtml(item.boi)}` : ""}
						</div>
					</td>
					<td>
						<div class="text-primary font-medium">${escapeHtml(item.description || "-")}</div>
						${item.extraDesc ? `<div class="text-xs text-mute">${escapeHtml(item.extraDesc)}</div>` : ""}
					</td>
					<td class="font-mono text-nowrap">${escapeHtml(item.dueDate || "-")}</td>
					<td class="text-right font-mono text-nowrap">
						<div class="font-bold text-primary">${Number(item.orderedQty || 0).toLocaleString("en-US")} ${escapeHtml(item.unit || "PCS")}</div>
						<div class="text-xs text-mute">Ship: ${Number(item.shippedQty || 0).toLocaleString("en-US")} • Rcv: ${Number(item.receivedQty || 0).toLocaleString("en-US")}</div>
					</td>
					<td class="po-price-only text-right font-mono text-primary text-nowrap">${canReadPrice ? escapeHtml(formatCurrency(item.unitPrice, currency)) : ""}</td>
					<td class="po-price-only text-right font-mono font-bold text-primary text-nowrap">${canReadPrice ? escapeHtml(formatCurrency(item.lineTotal, currency)) : ""}</td>
				</tr>
			`);
		});
	}
	if (canReadPrice) {
		$("#summary-subtotal").text(formatCurrency(subtotal, currency));
		$("#summary-vat").text(formatCurrency(vat, currency));
		$("#summary-grand-total").text(formatCurrency(grandTotal, currency));
	}

	// Tab 2: Supplier, Delivery, Shipments & ASN
	$("#delivery-vendor-code").text(order.vendorCode || "-");
	$("#delivery-buyer-name").text(order.buyerName || order.buyerCode || "-");
	$("#delivery-payment-terms").text(
		canReadPrice ? order.paymentTerms || "-" : "-",
	);
	$("#delivery-incoterms").text(order.tradeTerms || "-");
	$("#delivery-plant-code").text(order.plantCode || "-");
	$("#delivery-ship-by").text(order.shipBy || "-");
	$("#delivery-dock-bay").text(order.dockGate || "-");
	$("#delivery-wf-key").text(wfTag || "Auto-Released (No Webform)");
	$("#delivery-buyer-remarks").text(order.buyerComment || "-");
	$("#delivery-vendor-remarks").text(order.vendorComment || "-");

	renderShipmentsAndAsns(order);
	applyPagePolicy();
	if (!(canWrite && canReviseOrder(order))) {
		$("#detail-btn-revise").addClass("hidden");
	}
}

async function loadOrderDetail() {
	const idOrPoNo = ($("#po-no").val() || "").trim();
	if (!idOrPoNo) {
		throw new Error("Missing Purchase Order ID or Number.");
	}

	const [detailRes, auditRes] = await Promise.all([
		getPurchaseOrderDetail(idOrPoNo),
		getPurchaseOrderAuditLogs(idOrPoNo).catch(() => ({ data: [] })),
	]);

	const rawOrder = detailRes?.data || detailRes;
	if (!rawOrder || (!rawOrder.id && !rawOrder.poNo)) {
		throw new Error(`Purchase Order '${idOrPoNo}' not found.`);
	}

	const normalized = normalizeOrder(rawOrder);
	renderOrderDetail(normalized);
	renderAuditLogs(auditRes?.data || auditRes || []);
}

// Event Delegation
$(document).on("click", ".po-detail-tab", function () {
	const $tab = $(this);
	const targetId = $tab.data("tab");

	$(".po-detail-tab").each(function () {
		const $btn = $(this);
		const isActive = $btn.is($tab);
		$btn.attr("aria-selected", String(isActive))
			.toggleClass("text-primary font-bold border-primary", isActive)
			.toggleClass("text-mute font-semibold border-transparent", !isActive);
	});

	$(".po-detail-panel").addClass("hidden");
	$(`#${targetId}`).removeClass("hidden");
	this.scrollIntoView({ block: "nearest", inline: "nearest" });
});

$(document).on("click", "#detail-btn-pdf, #footer-btn-pdf", function () {
	if (!currentOrder || !can("po:read_price")) return;
	triggerFileDownload(
		getPurchaseOrderPdfUrl(currentOrder.id || currentOrder.poNo),
	);
});

$(document).on("click", "#detail-btn-edi", async function () {
	if (!currentOrder || !can("po:read_price")) return;
	try {
		await showLoader();
		const res = await getPurchaseOrderEdi(
			currentOrder.id || currentOrder.poNo,
		);
		const edi = res?.data || res;
		const content = edi?.rawEdi || JSON.stringify(edi, null, 2);
		const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `EDI850_${currentOrder.poNo || currentOrder.id}.edi`;
		a.click();
		URL.revokeObjectURL(url);
	} catch (error) {
		console.error(error);
		await showMessage(error.message || "Failed to export EDI 850 package.");
	} finally {
		await showLoader({ show: false });
	}
});

$(document).on("click", "#detail-btn-audit-csv", function () {
	if (!currentOrder) return;
	triggerFileDownload(
		getPurchaseOrderAuditCsvUrl(currentOrder.id || currentOrder.poNo),
	);
});

$(document).on("click", "#detail-btn-revise", async function () {
	if (!currentOrder?.id || !can("po:write")) return;
	const ok = await showConfirm({
		title: "Create PO Revision Draft?",
		message: `Clone ${currentOrder.poNo} (DocRev ${currentOrder.docRev}) into a new Revision Draft and trigger Webform approval?`,
		acceptText: "Create Revision",
		cancelText: "Cancel",
	});
	if (!ok) return;

	try {
		await showLoader();
		const empNo = $("#user-login").attr("empno") || "";
		const actorName = $("#user-login").attr("empname") || empNo || "Buyer";
		const res = await revisePurchaseOrder(currentOrder.id, {
			empNo,
			actorName,
		});
		const created = res?.data || res;
		await showMessage(
			`Revision draft created (ORD_ID #${created?.ordId || created?.id || "-"}).`,
		);
		const nextId = created?.ordId || created?.id;
		if (nextId) {
			window.location.href = getDetailUrl(nextId);
		} else {
			await loadOrderDetail();
		}
	} catch (error) {
		console.error(error);
		await showMessage(error.message || "Failed to create PO revision.");
	} finally {
		await showLoader({ show: false });
	}
});

$(document).ready(async () => {
	try {
		await showLoader();
		await window.appReady;
		if (!can("po:read")) {
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูรายละเอียดใบสั่งซื้อ (po:read)");
			window.location.href = `${process.env.APP_ENV}/orders`;
			return;
		}
		await loadOrderDetail();
	} catch (error) {
		console.error(error);
		await showMessage(
			error.message || "Error initializing Purchase Order Detail page",
		);
	} finally {
		await showLoader({ show: false });
	}
});
