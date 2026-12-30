import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable, destroyTable } from "@amec/webasset/dataTable";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { escapeHtml, tableOpt } from "../utils.js";
import { can } from "../service/permission.js";
import {
	getProductPrices,
	getProductPriceHistory,
	setPreferredVendorPrice,
} from "./data.js";
import { extractApiError, formatPrice, getAppEnv } from "./shared.js";

const PRICES_TABLE_ID = "product-prices-table";
const HISTORY_TABLE_ID = "product-history-table";

export const pricingTab = {
	productId: null,
	pricesTable: null,
	historyTable: null,
	onVendorSynced: null,

	init({ productId, onVendorSynced }) {
		this.productId = productId;
		this.onVendorSynced = onVendorSynced;
		this.bindEvents();
	},

	setProductId(productId) {
		this.productId = productId;
	},

	async loadPrices() {
		if (!this.productId) return;
		const activeOnly = $("#toggle-prices-active-only").is(":checked");
		try {
			const rows = await getProductPrices(this.productId, activeOnly);
			const list = Array.isArray(rows) ? rows : [];
			const activeCount = list.filter((r) => Boolean(r.IS_ACTIVE)).length;
			$("#summary-active-prices").text(String(activeCount));
			await this.renderPricesTable(list);
		} catch (error) {
			showErrorMessage(
				extractApiError(error, "Failed to load vendor prices"),
			);
		}
	},

	async loadHistory() {
		if (!this.productId) return;
		try {
			const rows = await getProductPriceHistory(this.productId);
			await this.renderHistoryTable(Array.isArray(rows) ? rows : []);
		} catch (error) {
			showErrorMessage(
				extractApiError(error, "Failed to load price history"),
			);
		}
	},

	async renderPricesTable(rows) {
		if (this.pricesTable) {
			await destroyTable(PRICES_TABLE_ID);
			this.pricesTable = null;
		}

		const appEnv = getAppEnv();
		const opt = {
			...tableOpt,
			data: rows,
			paging: true,
			pageLength: 10,
			searching: false,
			ordering: true,
			dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
			columns: [
				{
					data: "VENDOR_CODE",
					title: "Vendor Code",
					className: "font-mono font-bold text-primary",
					render: (val) => escapeHtml(val || "-"),
				},
				{
					data: null,
					title: "Quotation",
					className: "font-mono",
					render: (_val, _type, row) => {
						const qt = row.quotationItem?.quotation;
						if (!qt?.ID) return `<span class="text-mute">-</span>`;
						return `
							<a href="${escapeHtml(appEnv)}/Quotations/detail/${encodeURIComponent(qt.ID)}"
							   class="text-primary hover:text-accent underline">
								${escapeHtml(qt.QUOTATION_NO || `#${qt.ID}`)}
							</a>
						`;
					},
				},
				{
					data: "UNIT_CODE",
					title: "UOM",
					className: "font-mono",
					render: (val) => escapeHtml(val || "-"),
				},
				{
					data: "MIN_QUANTITY",
					title: "Min Qty",
					className: "text-right font-mono",
					render: (val) => Number(val || 1).toLocaleString(),
				},
				{
					data: "UNIT_PRICE",
					title: "Unit Price",
					className: "text-right font-mono font-bold text-primary",
					render: (val, _type, row) =>
						escapeHtml(formatPrice(val, row.CURRENCY_CODE || "Bt.")),
				},
				{
					data: "VALID_FROM",
					title: "Valid Period",
					className: "font-mono text-sm",
					render: (_val, _type, row) =>
						`${escapeHtml(String(row.VALID_FROM || "").slice(0, 10))} → ${escapeHtml(String(row.VALID_TO || "").slice(0, 10))}`,
				},
				{
					data: "IS_ACTIVE",
					title: "Status",
					render: (val) =>
						val
							? `<span class="badge badge-sm badge-success font-mono">ACTIVE</span>`
							: `<span class="badge badge-sm badge-neutral font-mono">INACTIVE</span>`,
				},
				{
					data: "IS_PREFERRED_VENDOR",
					title: "Preferred Vendor",
					orderable: false,
					className: "text-center",
					render: (val, _type, row) => `
						<input type="checkbox"
							   class="toggle-preferred-vendor toggle toggle-sm toggle-primary"
							   data-price-id="${row.ID}"
							   data-vendor="${escapeHtml(row.VENDOR_CODE)}"
							   ${val ? "checked" : ""}
							   ${row.IS_ACTIVE && can("product:write") ? "" : "disabled"} />
					`,
				},
			],
		};

		this.pricesTable = await createTable(opt, { id: `#${PRICES_TABLE_ID}` });
	},

	async renderHistoryTable(rows) {
		if (this.historyTable) {
			await destroyTable(HISTORY_TABLE_ID);
			this.historyTable = null;
		}

		const opt = {
			...tableOpt,
			data: rows,
			paging: true,
			pageLength: 10,
			searching: false,
			ordering: true,
			order: [[0, "desc"]],
			dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
			columns: [
				{
					data: "EFFECTIVE_DATE",
					title: "Effective Date",
					className: "font-mono",
					render: (val) => escapeHtml(String(val || "-").slice(0, 10)),
				},
				{
					data: "VENDOR_CODE",
					title: "Vendor Code",
					className: "font-mono font-semibold",
					render: (val) => escapeHtml(val || "-"),
				},
				{
					data: "OLD_PRICE",
					title: "Old Price",
					className: "text-right font-mono text-mute",
					render: (val) =>
						val === null || val === undefined
							? "-"
							: escapeHtml(formatPrice(val, "")),
				},
				{
					data: "NEW_PRICE",
					title: "New Price",
					className: "text-right font-mono font-bold text-primary",
					render: (val) => escapeHtml(formatPrice(val, "")),
				},
				{
					data: "CURRENCY_CODE",
					title: "Curr.",
					className: "font-mono",
					render: (val) => escapeHtml(val || "Bt."),
				},
				{
					data: "CHANGE_REASON",
					title: "Change Reason",
					render: (val) => escapeHtml(val || "-"),
				},
				{
					data: "CHANGED_BY",
					title: "Changed By",
					className: "font-mono",
					render: (val) => escapeHtml(val || "-"),
				},
				{
					data: "CHANGED_AT",
					title: "Changed At",
					className: "font-mono text-xs text-mute",
					render: (val) =>
						val ? escapeHtml(String(val).replace("T", " ").slice(0, 19)) : "-",
				},
			],
		};

		this.historyTable = await createTable(opt, {
			id: `#${HISTORY_TABLE_ID}`,
		});
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("change.pricing-tab", "#toggle-prices-active-only")
			.on("change.pricing-tab", "#toggle-prices-active-only", () => {
				self.loadPrices();
			});

		$(document)
			.off("change.pricing-tab", ".toggle-preferred-vendor")
			.on("change.pricing-tab", ".toggle-preferred-vendor", async function () {
				const $el = $(this);
				const priceId = Number($el.data("price-id"));
				const vendorCode = $el.data("vendor");
				const nextVal = $el.is(":checked");

				const confirmed = await showConfirm({
					title: nextVal
						? "Set Preferred Vendor?"
						: "Clear Preferred Vendor?",
					text: nextVal
						? `Set ${vendorCode} as the preferred vendor and sync Default Vendor on this product?`
						: `Remove preferred vendor flag from ${vendorCode}?`,
				});

				if (!confirmed?.isConfirmed && confirmed !== true) {
					$el.prop("checked", !nextVal);
					return;
				}

				showLoader({ show: true });
				try {
					await setPreferredVendorPrice(priceId, nextVal, true);
					showMessage("Preferred vendor updated", "success");
					await self.loadPrices();
					if (typeof self.onVendorSynced === "function") {
						await self.onVendorSynced(nextVal ? vendorCode : null);
					}
				} catch (error) {
					$el.prop("checked", !nextVal);
					showErrorMessage(
						extractApiError(error, "Failed to update preferred vendor"),
					);
				} finally {
					showLoader({ show: false });
				}
			});
	},
};
