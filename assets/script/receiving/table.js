import $ from "jquery";
import { createTable } from "@amec/webasset/dataTable";
import { tableOpt, escapeHtml } from "../utils.js";
import {
	formatDateTime,
	formatQty,
	getPoDetailUrl,
	renderHandoverBadge,
	renderPoStatusBadge,
	renderSourceBadge,
} from "./data.js";

let tableInstance = null;

export async function renderReceivingTable(rows = []) {
	$("#rcv-count-badge").text(rows.length);

	if (tableInstance) {
		tableInstance.clear();
		tableInstance.rows.add(rows);
		tableInstance.draw();
		return tableInstance;
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: rows,
		order: [[0, "desc"]],
		columns: [
			{
				data: "RECEIVED_AT",
				render: (val) =>
					`<span class="font-mono text-nowrap">${escapeHtml(formatDateTime(val))}</span>`,
			},
			{
				data: "SOURCE_SYSTEM",
				render: (val) => renderSourceBadge(val),
			},
			{
				data: "PO_NO",
				render: (val, _type, row) => {
					const target = row.ORD_ID || val;
					const poLink = `<a href="${getPoDetailUrl(target)}" class="font-mono font-bold text-primary hover:text-accent underline">${escapeHtml(val || "-")}</a>`;
					const prMeta = row.PR_NO
						? `<div class="text-xs text-mute font-mono">PR: ${escapeHtml(row.PR_NO)}${row.DEPT_CODE ? ` • ${escapeHtml(row.DEPT_CODE)}` : ""}</div>`
						: row.DEPT_CODE
							? `<div class="text-xs text-mute font-mono">Dept: ${escapeHtml(row.DEPT_CODE)}</div>`
							: "";
					return `${poLink}${prMeta}`;
				},
			},
			{
				data: "ITEM_CODE",
				render: (val, _type, row) => {
					const linePrefix = row.PO_LINE_NO
						? `<span class="text-xs text-mute font-mono mr-1">L${row.PO_LINE_NO}</span>`
						: "";
					const desc = row.ITEM_DESC
						? `<div class="text-xs text-mute truncate max-w-[240px]" title="${escapeHtml(row.ITEM_DESC)}">${escapeHtml(row.ITEM_DESC)}</div>`
						: "";
					return `<div>${linePrefix}<span class="font-mono font-bold text-secondary">${escapeHtml(val || "-")}</span></div>${desc}`;
				},
			},
			{
				data: "QTY",
				className: "text-right font-mono font-bold",
				render: (val, _type, row) => {
					const num = Number(val ?? 0);
					const cls = num < 0 ? "text-error" : "text-primary";
					return `<span class="${cls} text-nowrap">${escapeHtml(formatQty(num, row.UNIT || ""))}</span>`;
				},
			},
			{
				data: "OPEN_REJECT_QTY",
				className: "text-right font-mono",
				render: (val, _type, row) => {
					const rej = Number(val ?? 0);
					const net = Number(row.NET_GOOD_QTY ?? row.QTY ?? 0);
					const formBase = (process.env.FORM_URL || "/form").replace(/\/$/, "");
					const claimUrl = row.OPEN_CLAIM_ID
						? `${formBase}/qaform/QA-SCL/form/main?claimId=${encodeURIComponent(row.OPEN_CLAIM_ID)}`
						: `${formBase}/qaform/QA-SCL/form/main?ordId=${encodeURIComponent(row.ORD_ID || "")}&poNo=${encodeURIComponent(row.PO_NO || "")}`;
					if (rej > 0 || row.OPEN_CLAIM_SCL_NO) {
						return `<div class="text-error font-bold text-nowrap">-${escapeHtml(formatQty(rej, row.UNIT || ""))}</div>
							<div class="text-xs text-primary text-nowrap">Good: ${escapeHtml(formatQty(net, row.UNIT || ""))}</div>
							${row.OPEN_CLAIM_SCL_NO ? `<a href="${claimUrl}" target="_blank" class="badge badge-sm badge-error text-white font-mono mt-0.5 hover:underline">${escapeHtml(row.OPEN_CLAIM_SCL_NO)}</a>` : ""}`;
					}
					return `<div class="text-success text-nowrap">Good: ${escapeHtml(formatQty(net, row.UNIT || ""))}</div>
						<a href="${claimUrl}" target="_blank" class="text-xs text-mute hover:text-primary underline">+ QA-SCL</a>`;
				},
			},
			{
				data: "WAREHOUSE_CODE",
				render: (val, _type, row) => {
					const wh = val || "-";
					const loc = row.LOCATION_CODE ? ` / ${row.LOCATION_CODE}` : "";
					return `<span class="font-mono text-nowrap">${escapeHtml(wh + loc)}</span>`;
				},
			},
			{
				data: "INVOICE_NO",
				render: (val, _type, row) =>
					`<span class="font-mono text-nowrap">${escapeHtml(val || row.DOC_NO || "-")}</span>`,
			},
			{
				data: "HANDOVER_STATUS",
				render: (val) => renderHandoverBadge(val),
			},
			{
				data: "PO_STATUS",
				render: (val) => renderPoStatusBadge(val),
			},
			{
				data: "ID",
				orderable: false,
				className: "text-center",
				render: (id) =>
					`<button type="button" class="btn-rcv-detail btn btn-sm btn-outline border-base-300 text-primary gap-1" data-id="${escapeHtml(String(id))}">
						<span class="material-symbols-outlined text-[16px]">visibility</span>
						<span>Detail</span>
					</button>`,
			},
		],
	};

	tableInstance = await createTable("#receiving-table", opt);
	return tableInstance;
}
