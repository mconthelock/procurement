import $ from "jquery";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { escapeHtml } from "../utils.js";
import { CURRENCY_OPTIONS } from "./data.js";

let rowCounter = 0;

export const itemsGrid = {
	products: [],
	productMap: new Map(),
	isLocked: false,

	init({ products = [] }) {
		this.setProducts(products);
		this.bindEvents();
	},

	setProducts(products = []) {
		this.products = Array.isArray(products) ? products : [];
		this.productMap = new Map(
			this.products.map((p) => [Number(p.ID), p]),
		);
	},

	updateCount() {
		const count = $("#qt-items-tbody tr.qt-item-row").length;
		$("#qt-items-count-badge").text(String(count));
		$("#qt-items-empty-row").toggleClass("hidden", count > 0);
		$("#qt-items-tbody tr.qt-item-row").each(function (idx) {
			$(this).find(".qt-row-index").text(String(idx + 1));
		});
	},

	setLocked(locked) {
		this.isLocked = Boolean(locked);
		$("#btn-add-qt-item").toggleClass("hidden", this.isLocked);
		$("#qt-items-tbody .qt-item-row")
			.find("input, select, button.btn-remove-qt-item")
			.prop("disabled", this.isLocked);
	},

	async renderItems(items = []) {
		const $tbody = $("#qt-items-tbody");
		$tbody.find("select.qt-item-select2").each(function () {
			if ($(this).hasClass("select2-hidden-accessible")) {
				destroySelect2(`#${this.id}`);
			}
		});
		$tbody.find("tr.qt-item-row").remove();

		if (Array.isArray(items) && items.length > 0) {
			for (const item of items) {
				await this.addRow(item);
			}
		}
		this.updateCount();
		this.setLocked(this.isLocked);
	},

	async addRow(item = {}) {
		rowCounter += 1;
		const prodSelectId = `qt-item-prod-${rowCounter}`;
		const currSelectId = `qt-item-curr-${rowCounter}`;

		const prodOptions = [
			`<option value="">-- Select Product --</option>`,
			...this.products.map(
				(p) =>
					`<option value="${p.ID}" ${Number(item.PRODUCT_ID) === Number(p.ID) ? "selected" : ""}>${escapeHtml(p.SKU)} — ${escapeHtml(p.NAME)}</option>`,
			),
		].join("");

		const currVal = item.CURRENCY_CODE || "Bt.";
		const currOptions = CURRENCY_OPTIONS.map(
			(c) =>
				`<option value="${escapeHtml(c.value)}" ${currVal === c.value ? "selected" : ""}>${escapeHtml(c.label)}</option>`,
		).join("");

		const rowHtml = `
			<tr class="qt-item-row hover:bg-base-200/50">
				<td class="qt-row-index font-mono text-mute">1</td>
				<td>
					<select id="${prodSelectId}" class="qt-item-select2 qt-item-product select select-sm select-bordered w-full text-sm">
						${prodOptions}
					</select>
				</td>
				<td>
					<input type="text" class="qt-item-uom input input-sm input-bordered w-full font-mono text-sm bg-base-100"
						   value="${escapeHtml(item.UNIT_CODE || "Pce")}" maxlength="20" />
				</td>
				<td>
					<input type="number" step="0.0001" min="0.0001"
						   class="qt-item-price input input-sm input-bordered w-full font-mono text-right text-sm bg-base-100"
						   value="${item.UNIT_PRICE !== undefined && item.UNIT_PRICE !== null ? Number(item.UNIT_PRICE) : ""}"
						   placeholder="0.0000" />
				</td>
				<td>
					<select id="${currSelectId}" class="qt-item-select2 qt-item-currency select select-sm select-bordered w-full text-sm">
						${currOptions}
					</select>
				</td>
				<td>
					<input type="number" step="0.01" min="1"
						   class="qt-item-min-qty input input-sm input-bordered w-full font-mono text-right text-sm bg-base-100"
						   value="${item.MIN_QUANTITY !== undefined && item.MIN_QUANTITY !== null ? Number(item.MIN_QUANTITY) : 1}" />
				</td>
				<td>
					<input type="number" step="1" min="0"
						   class="qt-item-lead-time input input-sm input-bordered w-full font-mono text-right text-sm bg-base-100"
						   value="${item.LEAD_TIME_DAYS !== undefined && item.LEAD_TIME_DAYS !== null ? Number(item.LEAD_TIME_DAYS) : 0}" />
				</td>
				<td>
					<input type="text" class="qt-item-remarks input input-sm input-bordered w-full text-sm bg-base-100"
						   value="${escapeHtml(item.REMARKS || "")}" maxlength="255" placeholder="Optional..." />
				</td>
				<td class="text-center">
					<button type="button" class="btn-remove-qt-item btn btn-sm btn-outline btn-error" title="Remove row">
						<span class="material-symbols-outlined text-[16px]">delete</span>
					</button>
				</td>
			</tr>
		`;

		$("#qt-items-tbody").append(rowHtml);
		this.updateCount();

		await setSelect2({
			element: $(`#${prodSelectId}`),
			placeholder: "-- Select Product --",
			allowClear: true,
			width: "100%",
		});
		await setSelect2({
			element: $(`#${currSelectId}`),
			placeholder: "Currency",
			width: "100%",
		});

		if (this.isLocked) {
			this.setLocked(true);
		}
	},

	collectItems() {
		const items = [];
		const errors = [];

		$("#qt-items-tbody tr.qt-item-row").each(function (idx) {
			const rowNum = idx + 1;
			const $tr = $(this);
			const productId = Number($tr.find(".qt-item-product").val());
			const unitCode = ($tr.find(".qt-item-uom").val() || "").trim();
			const unitPrice = Number($tr.find(".qt-item-price").val());
			const currencyCode = ($tr.find(".qt-item-currency").val() || "Bt.").trim();
			const minQty = Number($tr.find(".qt-item-min-qty").val() || 1);
			const leadTime = Number($tr.find(".qt-item-lead-time").val() || 0);
			const remarks = ($tr.find(".qt-item-remarks").val() || "").trim() || null;

			if (!productId) {
				errors.push(`Row #${rowNum}: Product is required`);
			}
			if (!unitCode) {
				errors.push(`Row #${rowNum}: UOM is required`);
			}
			if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
				errors.push(`Row #${rowNum}: Unit Price must be greater than 0`);
			}
			if (!Number.isFinite(minQty) || minQty < 1) {
				errors.push(`Row #${rowNum}: Min Quantity must be >= 1`);
			}

			items.push({
				PRODUCT_ID: productId,
				UNIT_CODE: unitCode,
				UNIT_PRICE: Number(unitPrice.toFixed(4)),
				CURRENCY_CODE: currencyCode,
				MIN_QUANTITY: minQty,
				LEAD_TIME_DAYS: Number.isFinite(leadTime) && leadTime >= 0 ? Math.floor(leadTime) : 0,
				REMARKS: remarks,
			});
		});

		return { items, errors };
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("click.qt-items", "#btn-add-qt-item")
			.on("click.qt-items", "#btn-add-qt-item", () => {
				if (self.isLocked) return;
				self.addRow();
			});

		$(document)
			.off("click.qt-items", ".btn-remove-qt-item")
			.on("click.qt-items", ".btn-remove-qt-item", function () {
				if (self.isLocked) return;
				const $tr = $(this).closest("tr.qt-item-row");
				$tr.find("select.qt-item-select2").each(function () {
					if ($(this).hasClass("select2-hidden-accessible")) {
						destroySelect2(`#${this.id}`);
					}
				});
				$tr.remove();
				self.updateCount();
			});

		$(document)
			.off("change.qt-items", ".qt-item-product")
			.on("change.qt-items", ".qt-item-product", function () {
				const prodId = Number($(this).val());
				const prod = self.productMap.get(prodId);
				if (prod?.UNIT_CODE) {
					$(this)
						.closest("tr.qt-item-row")
						.find(".qt-item-uom")
						.val(prod.UNIT_CODE);
				}
			});
	},
};
