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
	getPurchaseOrderReceivings,
	getPurchaseOrderDebitNotes,
	getPurchaseOrderEdi,
	revisePurchaseOrder,
	getPurchaseOrderPdfUrl,
	getPurchaseOrderAuditCsvUrl,
} from "../service/index.js";
import {
	renderSourceBadge,
	renderHandoverBadge,
} from "../receiving/data.js";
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

	const [detailRes, auditRes, receivingRes] = await Promise.all([
		getPurchaseOrderDetail(idOrPoNo),
		getPurchaseOrderAuditLogs(idOrPoNo).catch(() => ({ data: [] })),
		getPurchaseOrderReceivings(idOrPoNo).catch(() => null),
	]);

	const rawOrder = detailRes?.data || detailRes;
	if (!rawOrder || (!rawOrder.id && !rawOrder.poNo)) {
		throw new Error(`Purchase Order '${idOrPoNo}' not found.`);
	}

	const normalized = normalizeOrder(rawOrder);
	const ordIdForDbn = normalized.id || rawOrder.id || receivingRes?.data?.ordId || receivingRes?.ordId;
	const dbnRes = ordIdForDbn
		? await getPurchaseOrderDebitNotes(ordIdForDbn).catch(() => [])
		: [];
	const debitNotes = Array.isArray(dbnRes?.data)
		? dbnRes.data
		: Array.isArray(dbnRes)
			? dbnRes
			: [];

	renderOrderDetail(normalized);
	renderAuditLogs(auditRes?.data || auditRes || []);
	renderReceivingTab(receivingRes?.data || receivingRes, normalized, debitNotes);
}

function renderReceivingTab(rcvData, order, debitNotes = []) {
	const lines = Array.isArray(rcvData?.lines) ? rcvData.lines : [];
	const txs = Array.isArray(rcvData?.transactions) ? rcvData.transactions : [];
	const claims = Array.isArray(rcvData?.claims) ? rcvData.claims : [];
	const openClaimCount = Number(rcvData?.openClaimCount ?? 0);
	const overallPct = Number(rcvData?.overallProgressPct ?? 0);
	const canWriteDbn = can("debit_note:write");
	const canReadPrice = can("po:read_price");

	$("#badge-receiving-pct")
		.text(`${overallPct}%`)
		.removeClass("badge-ghost badge-warning badge-success")
		.addClass(
			overallPct >= 100
				? "badge-success"
				: overallPct > 0
					? "badge-warning"
					: "badge-ghost",
		);
	$("#badge-count-receiving").text(txs.length);
	$("#detail-receiving-tx-count").text(txs.length);
	$("#detail-claims-count").text(claims.length);
	$("#badge-count-claims")
		.text(`${openClaimCount} QC`)
		.toggleClass("hidden", openClaimCount <= 0);
	$("#po-rcv-overall-pct").text(`${overallPct}%`);

	const formBase = (process.env.FORM_URL || "/form").replace(/\/$/, "");
	$("#btn-po-open-qcscl").attr(
		"href",
		`${formBase}/qaform/QC-SCL/form/main?ordId=${encodeURIComponent(order?.id || rcvData?.ordId || "")}&poNo=${encodeURIComponent(order?.poNo || rcvData?.poNo || "")}`,
	);

	const whLoc = [rcvData?.latestWarehouse, rcvData?.latestLocation]
		.filter(Boolean)
		.join(" / ");
	$("#po-rcv-wh-loc").text(whLoc || "-");

	const $banner = $("#po-receiving-banner");
	$banner.removeClass("border-l-primary border-l-info border-l-warning border-l-success");
	if (overallPct >= 100) {
		$banner.addClass("border-l-success");
		$("#po-rcv-banner-title").text("100% RECEIVED — FULFILLMENT COMPLETE");
		$("#po-rcv-banner-desc").text(
			`All active lines have been received. Latest handover status: ${rcvData?.latestHandoverStatus || "ARRIVED_AT_WH"}.`,
		);
	} else if (txs.length > 0) {
		const isReady = rcvData?.latestHandoverStatus === "READY_FOR_ISSUE";
		$banner.addClass(isReady ? "border-l-info" : "border-l-warning");
		$("#po-rcv-banner-title").text(
			isReady
				? "PARTIAL RECEIVED — READY FOR WITHDRAWAL"
				: "PARTIAL RECEIVED — IN PROGRESS",
		);
		$("#po-rcv-banner-desc").text(
			`Goods arrived at ${whLoc || "warehouse"} (${overallPct}% received). Latest update: ${formatDateTime(rcvData?.latestReceivedAt)}.`,
		);
	} else {
		$banner.addClass("border-l-primary");
		$("#po-rcv-banner-title").text("AWAITING WAREHOUSE RECEIVING");
		$("#po-rcv-banner-desc").text(
			`No receiving transactions recorded for PO ${order?.poNo || "-"} yet.`,
		);
	}

	const $linesBody = $("#detail-receiving-lines-tbody").empty();
	// Map PUR-DBN quantity adjustments by ORDD_ID for Original Qty -> Adjusted Qty display (3D.2)
	const dbnByOrddId = new Map();
	debitNotes.forEach((dbn) => {
		if (!["COMPLETED", "APPROVED"].includes(dbn.STATUS)) return;
		(dbn.items || []).forEach((it) => {
			const orddId = Number(it.ORDD_ID);
			if (!dbnByOrddId.has(orddId)) {
				dbnByOrddId.set(orddId, {
					dbnId: dbn.ID,
					dbnNo: dbn.DBN_NO,
					originalPoQty: Number(it.ORIGINAL_PO_QTY || 0),
					newPoQty: Number(it.NEW_PO_QTY || 0),
					dbnQty: Number(it.DBN_QTY || 0),
				});
			}
		});
	});

	if (!lines.length) {
		$linesBody.append(
			`<tr><td colspan="8" class="text-center text-mute py-4">No PO line items available.</td></tr>`,
		);
	} else {
		lines.forEach((l) => {
			const pct = Number(l.progressPct ?? 0);
			const barColor =
				pct >= 100
					? "bg-success"
					: pct > 0
						? "bg-warning"
						: "bg-base-300";
			const rowClass = l.isCancelled
				? "opacity-50 line-through"
				: "hover:bg-base-200/60 transition-colors";
			const unit = escapeHtml(l.unit || "PCS");
			const openRej = Number(l.openRejectQty || 0);
			const dbnAdj = dbnByOrddId.get(Number(l.orddId));
			const orderedCellHtml = dbnAdj
				? `
					<div class="font-mono font-bold text-primary">
						<span class="line-through opacity-60">${dbnAdj.originalPoQty.toLocaleString("en-US")}</span>
						&rarr; ${Number(l.orderedQty || dbnAdj.newPoQty).toLocaleString("en-US")} ${unit}
					</div>
					<a href="${formBase}/purform/PUR-DBN/form/main?debitNoteId=${encodeURIComponent(dbnAdj.dbnId)}" target="_blank"
						class="badge badge-sm badge-secondary font-mono mt-0.5 hover:underline">
						${escapeHtml(dbnAdj.dbnNo)}
					</a>
				`
				: `${Number(l.orderedQty || 0).toLocaleString("en-US")} ${unit}`;

			$linesBody.append(`
				<tr class="${rowClass}">
					<td class="text-center font-mono font-bold">${String(l.lineNo || 0).padStart(2, "0")}</td>
					<td>
						<div class="font-mono font-bold text-secondary">${escapeHtml(l.itemCode || "-")}</div>
						<div class="text-xs text-mute">${escapeHtml(l.description || "")}</div>
					</td>
					<td class="text-right font-mono">${orderedCellHtml}</td>
					<td class="text-right font-mono text-info">${Number(l.shippedQty || 0).toLocaleString("en-US")} ${unit}</td>
					<td class="text-right font-mono font-bold text-primary">${Number(l.receivedQty || 0).toLocaleString("en-US")} ${unit}</td>
					<td class="text-right font-mono ${openRej > 0 ? "text-error font-bold" : "text-mute"}">${openRej > 0 ? `-${openRej.toLocaleString("en-US")} ${unit}` : "-"}</td>
					<td class="text-right font-mono ${Number(l.remainingQty || 0) > 0 ? "text-warning font-semibold" : "text-success"}">${Number(l.remainingQty || 0).toLocaleString("en-US")} ${unit}</td>
					<td>
						<div class="flex items-center gap-2">
							<div class="w-full h-2.5 bg-base-200 border border-base-300 overflow-hidden">
								<div class="h-full ${barColor}" style="width: ${Math.min(100, Math.max(0, pct))}%"></div>
							</div>
							<span class="font-mono text-xs font-bold w-12 text-right">${pct}%</span>
						</div>
					</td>
				</tr>
			`);
		});
	}

	const $claimsBody = $("#detail-claims-tbody").empty();
	if (!claims.length) {
		$claimsBody.append(
			`<tr><td colspan="8" class="text-center text-mute py-4">No QC-SCL claims recorded for this PO.</td></tr>`,
		);
	} else {
		const claimBadge = (st) => {
			const map = {
				DRAFT: "badge-ghost",
				PENDING_APPROVAL: "badge-warning",
				ISSUED_TO_VENDOR: "badge-info",
				WAITING_REPLACEMENT: "badge-warning",
				WAITING_DEBIT_NOTE: "badge-secondary",
				CLOSED_BY_REPLACEMENT: "badge-success",
				CLOSED_BY_DEBIT_NOTE: "badge-success",
				REJECTED: "badge-error",
				CANCELLED: "badge-error",
			};
			return `<span class="badge badge-sm ${map[st] || "badge-outline"} font-mono">${escapeHtml(st || "-")}</span>`;
		};
		claims.forEach((c) => {
			const totalRej = (c.items || []).reduce(
				(sum, i) => sum + Number(i.REJECT_QTY || 0),
				0,
			);
			const claimUrl = `${formBase}/qaform/QC-SCL/form/main?claimId=${encodeURIComponent(c.ID)}`;
			const dbnCreateUrl = `${formBase}/purform/PUR-DBN/form/main?claimSlipId=${encodeURIComponent(c.ID)}&sclNo=${encodeURIComponent(c.SCL_NO || "")}`;
			const showCreateDbn =
				canWriteDbn && c.STATUS === "WAITING_DEBIT_NOTE";
			$claimsBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors">
					<td class="font-mono font-bold text-primary">${escapeHtml(c.SCL_NO || "-")}</td>
					<td class="font-mono">${escapeHtml(c.MAIN_CSNUM || "-")}</td>
					<td>${claimBadge(c.STATUS)}</td>
					<td class="font-mono">${escapeHtml(c.VENDOR_STATUS || "Pending")}</td>
					<td class="font-mono font-semibold">${escapeHtml(c.RESOLUTION_TYPE || "-")}</td>
					<td class="font-mono">${c.REPLACEMENT_DUE_DATE ? escapeHtml(formatDateTime(c.REPLACEMENT_DUE_DATE)) : "-"}</td>
					<td class="text-right font-mono font-bold text-error">${totalRej.toLocaleString("en-US")}</td>
					<td class="text-center">
						<div class="flex flex-wrap items-center justify-center gap-1.5">
							<a href="${claimUrl}" target="_blank" class="btn btn-sm btn-outline border-base-300 text-primary">
								Open
							</a>
							${
								showCreateDbn
									? `<a href="${dbnCreateUrl}" target="_blank" class="btn btn-sm btn-secondary debit-note-write-only gap-1">
											<span class="material-symbols-outlined text-[16px]">request_quote</span>
											<span>Create Debit Note (PUR-DBN)</span>
										</a>`
									: ""
							}
						</div>
					</td>
				</tr>
			`);
		});
	}

	// Render PUR-DBN History (3D.2)
	$("#detail-dbns-count").text(debitNotes.length);
	const $dbnsBody = $("#detail-dbns-tbody").empty();
	if (!debitNotes.length) {
		$dbnsBody.append(
			`<tr><td colspan="8" class="text-center text-mute py-4">No Debit Notes (PUR-DBN) recorded for this PO.</td></tr>`,
		);
	} else {
		const dbnStatusBadge = (st) => {
			const map = {
				DRAFT: "badge-ghost",
				PENDING_APPROVAL: "badge-warning",
				APPROVED: "badge-info",
				COMPLETED: "badge-success",
				REJECTED: "badge-error",
				CANCELLED: "badge-error",
				SYNC_FAILED: "badge-error",
			};
			return `<span class="badge badge-sm ${map[st] || "badge-outline"} font-mono">${escapeHtml(st || "-")}</span>`;
		};
		debitNotes.forEach((d) => {
			const totalReduced = (d.items || []).reduce(
				(sum, i) => sum + Number(i.DBN_QTY || 0),
				0,
			);
			const dbnUrl = `${formBase}/purform/PUR-DBN/form/main?debitNoteId=${encodeURIComponent(d.ID)}`;
			$dbnsBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors">
					<td class="font-mono font-bold text-primary">${escapeHtml(d.DBN_NO || "-")}</td>
					<td class="font-mono">${escapeHtml(d.SCL_NO || "-")}</td>
					<td>${dbnStatusBadge(d.STATUS)}</td>
					<td class="text-right font-mono font-bold text-secondary">-${totalReduced.toLocaleString("en-US")}</td>
					<td class="po-price-only text-right font-mono font-bold text-primary">${canReadPrice ? escapeHtml(formatCurrency(d.TOTAL_AMOUNT, d.CURRENCY || order?.currency || "THB")) : ""}</td>
					<td class="font-mono">${d.PO_ADJUSTED_AT ? escapeHtml(formatDateTime(d.PO_ADJUSTED_AT)) : "-"}</td>
					<td class="font-mono">${d.ACC_NOTIFIED_AT ? escapeHtml(formatDateTime(d.ACC_NOTIFIED_AT)) : "-"}</td>
					<td class="text-center">
						<a href="${dbnUrl}" target="_blank" class="btn btn-sm btn-outline border-base-300 text-primary">
							Open
						</a>
					</td>
				</tr>
			`);
		});
	}

	const $txBody = $("#detail-receiving-tx-tbody").empty();
	if (!txs.length) {
		$txBody.append(
			`<tr><td colspan="7" class="text-center text-mute py-4">No receiving transactions recorded yet.</td></tr>`,
		);
	} else {
		txs.forEach((tx) => {
			const qtyNum = Number(tx.QTY ?? 0);
			const qtyCls = qtyNum < 0 ? "text-error" : "text-primary";
			const wh = [tx.WAREHOUSE_CODE || "-", tx.LOCATION_CODE || ""]
				.filter(Boolean)
				.join(" / ");

			$txBody.append(`
				<tr class="hover:bg-base-200/60 transition-colors">
					<td class="font-mono text-nowrap">${escapeHtml(formatDateTime(tx.RECEIVED_AT))}</td>
					<td>${renderSourceBadge(tx.SOURCE_SYSTEM)}</td>
					<td class="font-mono">${tx.PO_LINE_NO ? `L${tx.PO_LINE_NO} • ` : ""}${escapeHtml(tx.ITEM_CODE || "-")}</td>
					<td class="font-mono">${escapeHtml(tx.INVOICE_NO || tx.DOC_NO || "-")}</td>
					<td class="text-right font-mono font-bold ${qtyCls}">${qtyNum.toLocaleString("en-US")} ${escapeHtml(tx.UNIT || "")}</td>
					<td class="font-mono">${escapeHtml(wh)}</td>
					<td>${renderHandoverBadge(tx.HANDOVER_STATUS)}</td>
				</tr>
			`);
		});
	}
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
