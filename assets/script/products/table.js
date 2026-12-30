import { createTable, destroyTable } from "@amec/webasset/dataTable";
import { showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml, tableOpt } from "../utils.js";
import { can } from "../service/permission.js";
import { getProductsServerSide } from "./data.js";
import {
	extractApiError,
	formatPrice,
	getAppEnv,
	renderProductStatusBadge,
	renderProductTypeBadge,
} from "./shared.js";

const TABLE_ID = "products-table";

const SORT_COL_MAP = [
	"SKU",
	"NAME",
	"CATEGORY_ID",
	"UNIT_CODE",
	"PRODUCT_TYPE",
	"STATUS",
	"DEFAULT_VENDOR_CODE",
	"LAST_PURCHASE_PRICE",
];

export const productsTable = {
	instance: null,
	categoryPathMap: new Map(),
	currentRows: [],
	getFilters: null,
	onDelete: null,

	init({ getFilters, onDelete, flatCategories = [] }) {
		this.getFilters = getFilters;
		this.onDelete = onDelete;
		this.setCategoryMap(flatCategories);
		this.bindEvents();
	},

	setCategoryMap(flatCategories = []) {
		this.categoryPathMap = new Map(
			flatCategories.map((c) => [Number(c.CATEGORY_ID), c.PATH]),
		);
	},

	async create() {
		if (this.instance) {
			await destroyTable(TABLE_ID);
			this.instance = null;
		}

		const self = this;
		const appEnv = getAppEnv();

		const opt = {
			...tableOpt,
			serverSide: true,
			processing: true,
			searching: false,
			paging: true,
			pageLength: 25,
			order: [[0, "asc"]],
			ajax: async function (dtParams, callback) {
				try {
					const filters =
						typeof self.getFilters === "function"
							? self.getFilters()
							: {};
					const orderInfo = dtParams.order?.[0];
					const sortBy = orderInfo
						? SORT_COL_MAP[orderInfo.column] || "ID"
						: "ID";
					const sortDir =
						orderInfo?.dir?.toUpperCase() === "ASC"
							? "ASC"
							: "DESC";

					const payload = {
						draw: dtParams.draw,
						start: dtParams.start,
						length: dtParams.length,
						sortBy,
						sortDir,
						...filters,
					};

					const res = await getProductsServerSide(payload);
					const rows = Array.isArray(res?.data) ? res.data : [];
					self.currentRows = rows;

					$("#products-filtered-badge").text(
						String(res?.recordsFiltered ?? rows.length),
					);

					callback({
						draw: res?.draw ?? dtParams.draw,
						recordsTotal: res?.recordsTotal ?? rows.length,
						recordsFiltered: res?.recordsFiltered ?? rows.length,
						data: rows,
					});
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to load products"),
					);
					callback({
						draw: dtParams.draw,
						recordsTotal: 0,
						recordsFiltered: 0,
						data: [],
					});
				}
			},
			columns: [
				{
					data: "SKU",
					title: "SKU",
					className: "font-mono font-bold text-primary",
					render: (val, _type, row) => `
						<a href="${escapeHtml(appEnv)}/Products/detail/${encodeURIComponent(row.ID)}"
						   class="hover:text-accent underline-offset-2 hover:underline">
							${escapeHtml(val)}
						</a>
					`,
				},
				{
					data: "NAME",
					title: "Product Name",
					render: (val, _type, row) => `
						<div class="flex flex-col">
							<span class="font-semibold text-primary">${escapeHtml(val)}</span>
							${row.DESCRIPTION ? `<span class="text-xs text-mute truncate max-w-md">${escapeHtml(row.DESCRIPTION)}</span>` : ""}
						</div>
					`,
				},
				{
					data: "CATEGORY_ID",
					title: "Category",
					render: (val, _type, row) => {
						const path =
							self.categoryPathMap.get(Number(val)) ||
							row.category?.CATEGORY_NAME ||
							"-";
						return `<span class="text-sm text-secondary">${escapeHtml(path)}</span>`;
					},
				},
				{
					data: "UNIT_CODE",
					title: "UOM",
					className: "font-mono",
					render: (val) => escapeHtml(val || "Pce"),
				},
				{
					data: "PRODUCT_TYPE",
					title: "Type",
					render: (val) => renderProductTypeBadge(val),
				},
				{
					data: "STATUS",
					title: "Status",
					render: (val) => renderProductStatusBadge(val),
				},
				{
					data: "DEFAULT_VENDOR_CODE",
					title: "Default Vendor",
					className: "font-mono",
					render: (val) =>
						val
							? `<span class="font-mono text-primary">${escapeHtml(val)}</span>`
							: `<span class="text-mute">-</span>`,
				},
				{
					data: "LAST_PURCHASE_PRICE",
					title: "Last Price",
					className: "text-right font-mono",
					render: (val, _type, row) =>
						`<span class="font-mono font-semibold text-primary">${escapeHtml(formatPrice(val, row.LAST_PURCHASE_CURRENCY || "Bt."))}</span>`,
				},
				{
					data: null,
					title: "Actions",
					orderable: false,
					className: "text-right",
					render: (_val, _type, row) => {
						const canWrite = can("product:write");
						const deleteBtn = canWrite
							? `
								<button type="button" class="btn-prod-delete product-write-only btn btn-sm btn-outline btn-error"
										data-id="${row.ID}" data-sku="${escapeHtml(row.SKU)}" title="Soft Delete">
									<span class="material-symbols-outlined text-[16px]">delete</span>
								</button>
							`
							: "";
						return `
							<div class="flex items-center justify-end gap-1">
								<a href="${escapeHtml(appEnv)}/Products/detail/${encodeURIComponent(row.ID)}"
								   class="btn btn-sm btn-outline border-primary" title="${canWrite ? "View / Edit Detail" : "View Detail"}">
									<span class="material-symbols-outlined text-[16px]">${canWrite ? "edit" : "visibility"}</span>
								</a>
								${deleteBtn}
							</div>
						`;
					},
				},
			],
		};

		this.instance = await createTable(opt, { id: `#${TABLE_ID}` });
	},

	reload(resetPaging = false) {
		if (this.instance) {
			this.instance.ajax.reload(null, resetPaging);
		}
	},

	bindEvents() {
		const self = this;
		$(document)
			.off("click.prod-table", ".btn-prod-delete")
			.on("click.prod-table", ".btn-prod-delete", function () {
				const id = Number($(this).data("id"));
				const sku = $(this).data("sku");
				if (typeof self.onDelete === "function") {
					self.onDelete(id, sku);
				}
			});
	},
};
