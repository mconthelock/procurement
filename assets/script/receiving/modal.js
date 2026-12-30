import $ from "jquery";
import { escapeHtml } from "../utils.js";
import { can } from "../service/permission.js";
import {
	formatDateTime,
	formatQty,
	getPoDetailUrl,
	renderHandoverBadge,
	renderSourceBadge,
} from "./data.js";

export function openReceivingDetailModal(detailRes, claims = []) {
	const tx = detailRes?.transaction || detailRes?.data?.transaction || null;
	const history = Array.isArray(detailRes?.poHistory)
		? detailRes.poHistory
		: Array.isArray(detailRes?.data?.poHistory)
			? detailRes.data.poHistory
			: [];

	if (!tx) return;

	$("#rcv-modal-title").text(`Receiving Detail #${tx.ID}`);
	$("#rcv-modal-subtitle").text(
		`TX: ${tx.SOURCE_TX_ID || "-"} • PO: ${tx.PO_NO || "-"}`,
	);

	$("#rcv-md-pono").text(tx.PO_NO || "-");
	$("#rcv-md-pr-dept").text(
		[tx.PR_NO || "-", tx.DEPT_CODE || "-"].join(" / "),
	);
	$("#rcv-md-source-handover").html(
		`<div class="flex flex-wrap gap-1">${renderSourceBadge(tx.SOURCE_SYSTEM)}${renderHandoverBadge(tx.HANDOVER_STATUS)}</div>`,
	);
	$("#rcv-md-item").text(
		tx.ITEM_DESC ? `${tx.ITEM_CODE} — ${tx.ITEM_DESC}` : tx.ITEM_CODE || "-",
	);
	$("#rcv-md-qty").text(formatQty(tx.QTY, tx.UNIT || ""));
	$("#rcv-md-wh-loc").text(
		[tx.WAREHOUSE_CODE || "-", tx.LOCATION_CODE || "-"].join(" / "),
	);
	$("#rcv-md-invoice").text(tx.INVOICE_NO || tx.DOC_NO || "-");
	$("#rcv-md-lot").text(tx.LOT_NO || "-");
	$("#rcv-md-time-by").text(
		`${formatDateTime(tx.RECEIVED_AT)} (${tx.RECORDED_BY || "-"})`,
	);

	const poTarget = tx.ORD_ID || tx.PO_NO;
	$("#rcv-md-po-link").attr("href", getPoDetailUrl(poTarget));

	// 3D.1: แสดงปุ่ม Create Debit Note (PUR-DBN) เฉพาะสิทธิ์ debit_note:write เมื่อ QA-SCL มีสถานะ WAITING_DEBIT_NOTE
	const waitingDbnClaim = (Array.isArray(claims) ? claims : []).find(
		(c) => c.STATUS === "WAITING_DEBIT_NOTE",
	);
	const $dbnLink = $("#rcv-md-create-dbn-link");
	if (waitingDbnClaim && can("debit_note:write")) {
		const formBase = (process.env.FORM_URL || "/form").replace(/\/$/, "");
		$dbnLink
			.attr(
				"href",
				`${formBase}/purform/PUR-DBN/form/main?claimSlipId=${encodeURIComponent(waitingDbnClaim.ID)}&sclNo=${encodeURIComponent(waitingDbnClaim.SCL_NO || "")}`,
			)
			.removeClass("hidden");
	} else {
		$dbnLink.addClass("hidden").attr("href", "#");
	}

	$("#rcv-md-history-count").text(history.length);
	const $tbody = $("#rcv-md-history-tbody").empty();

	if (!history.length) {
		$tbody.append(
			`<tr><td colspan="7" class="text-center text-mute py-4">No receiving history found for this PO.</td></tr>`,
		);
	} else {
		history.forEach((h) => {
			const isCurrent = Number(h.ID) === Number(tx.ID);
			const rowClass = isCurrent
				? "bg-base-200/80 font-semibold"
				: "hover:bg-base-200/50";
			const qtyNum = Number(h.QTY ?? 0);
			const qtyCls = qtyNum < 0 ? "text-error" : "text-primary";

			$tbody.append(`
				<tr class="${rowClass}">
					<td class="font-mono text-nowrap">${escapeHtml(formatDateTime(h.RECEIVED_AT))}</td>
					<td>${renderSourceBadge(h.SOURCE_SYSTEM)}</td>
					<td class="font-mono">${h.PO_LINE_NO ? `L${h.PO_LINE_NO} • ` : ""}${escapeHtml(h.ITEM_CODE || "-")}</td>
					<td class="text-right font-mono font-bold ${qtyCls}">${escapeHtml(formatQty(qtyNum, h.UNIT || ""))}</td>
					<td class="font-mono">${escapeHtml([h.WAREHOUSE_CODE || "-", h.LOCATION_CODE || ""].filter(Boolean).join(" / "))}</td>
					<td class="font-mono">${escapeHtml(h.INVOICE_NO || h.DOC_NO || "-")}</td>
					<td>${renderHandoverBadge(h.HANDOVER_STATUS)}</td>
				</tr>
			`);
		});
	}

	const modal = document.getElementById("receiving-detail-modal");
	if (modal && typeof modal.showModal === "function") {
		modal.showModal();
	}
}

export function closeReceivingDetailModal() {
	const modal = document.getElementById("receiving-detail-modal");
	if (modal && typeof modal.close === "function") {
		modal.close();
	}
}
