import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable, destroyTable } from "@amec/webasset/dataTable";
import { escapeHtml, tableOpt } from "../utils.js";
import { can } from "../service/permission.js";
import {
	getAppEnv,
	renderQuotationStatusBadge,
	renderValidityCountdown,
} from "./shared.js";

const TABLE_ID = "quotations-table";

export const quotationsTable = {
	instance: null,
	onDelete: null,

	init({ onDelete }) {
		this.onDelete = onDelete;
		this.bindEvents();
	},

	async render(rows = [], { currentUserEmpno = "" } = {}) {
		const list = Array.isArray(rows) ? rows : [];
		$("#qt-total-badge").text(String(list.length));

		if (this.instance) {
			await destroyTable(TABLE_ID);
			this.instance = null;
		}

		const appEnv = getAppEnv();
		const opt = {
			...tableOpt,
			data: list,
			paging: true,
			pageLength: 15,
			searching: false,
			ordering: true,
			order: [[2, "desc"]],
			dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
			columns: [
				{
					data: "QUOTATION_NO",
					title: "Quotation No",
					className: "font-mono font-bold text-primary",
					render: (val, _type, row) => `
						<a href="${escapeHtml(appEnv)}/Quotations/detail/${encodeURIComponent(row.ID)}"
						   class="hover:text-accent underline-offset-2 hover:underline">
							${escapeHtml(val)}
						</a>
					`,
				},
				{
					data: "VENDOR_CODE",
					title: "Vendor",
					render: (val, _type, row) => {
						const itemVendors = Array.from(
							new Set(
								(Array.isArray(row.items) ? row.items : [])
									.map((i) => String(i.VENDOR_CODE || val || "").trim())
									.filter(Boolean),
							),
						);
						const multiBadge =
							itemVendors.length > 1
								? ` <span class="badge badge-sm badge-info font-mono">MULTI (${itemVendors.length})</span>`
								: "";
						return `
							<div class="flex flex-col">
								<span class="font-mono font-semibold text-primary">${escapeHtml(val || "-")}${multiBadge}</span>
								${row.VENDOR_NAME ? `<span class="text-xs text-mute">${escapeHtml(row.VENDOR_NAME)}</span>` : ""}
							</div>
						`;
					},
				},
				{
					data: "QUOTATION_DATE",
					title: "Quote Date",
					className: "font-mono",
					render: (val) => escapeHtml(String(val || "-").slice(0, 10)),
				},
				{
					data: "VALID_TO",
					title: "Validity &amp; Countdown",
					render: (_val, _type, row) =>
						renderValidityCountdown(
							row.VALID_FROM,
							row.VALID_TO,
							row.STATUS,
						),
				},
				{
					data: "items",
					title: "Items",
					className: "text-right font-mono",
					render: (items) =>
						`<span class="font-mono font-semibold">${Array.isArray(items) ? items.length : 0}</span>`,
				},
				{
					data: "STATUS",
					title: "Status",
					render: (val) => renderQuotationStatusBadge(val),
				},
				{
					data: "APPROVED_BY",
					title: "Approved By",
					className: "font-mono",
					render: (val) =>
						val
							? `<span class="text-primary">${escapeHtml(val)}</span>`
							: `<span class="text-mute">-</span>`,
				},
				{
					data: null,
					title: "Actions",
					orderable: false,
					className: "text-right",
					render: (_val, _type, row) => {
						const isCreator =
							Boolean(currentUserEmpno) &&
							Boolean(row.CREATED_BY) &&
							String(row.CREATED_BY).trim() ===
								String(currentUserEmpno).trim();
						const canDelete =
							row.STATUS === "DRAFT" &&
							can("quotation:write") &&
							isCreator;
						return `
							<div class="flex items-center justify-end gap-1">
								<a href="${escapeHtml(appEnv)}/Quotations/detail/${encodeURIComponent(row.ID)}"
								   class="btn btn-sm btn-outline border-primary" title="Open Quotation">
									<span class="material-symbols-outlined text-[16px]">open_in_new</span>
								</a>
								${
									canDelete
										? `<button type="button" class="btn-qt-row-delete btn btn-sm btn-outline btn-error"
												data-id="${row.ID}" data-no="${escapeHtml(row.QUOTATION_NO)}" title="Delete Draft">
												<span class="material-symbols-outlined text-[16px]">delete</span>
										   </button>`
										: ""
								}
							</div>
						`;
					},
				},
			],
		};

		this.instance = await createTable(opt, { id: `#${TABLE_ID}` });
	},

	bindEvents() {
		const self = this;
		$(document)
			.off("click.qt-table", ".btn-qt-row-delete")
			.on("click.qt-table", ".btn-qt-row-delete", function () {
				const id = Number($(this).data("id"));
				const no = $(this).data("no");
				if (typeof self.onDelete === "function") {
					self.onDelete(id, no);
				}
			});
	},
};
