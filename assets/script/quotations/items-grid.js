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

	mergeCandidateProducts(items = []) {
		let changed = false;
		const addCandidate = (cand) => {
			if (!cand || !cand.productId) return;
			const id = Number(cand.productId);
			if (this.productMap.has(id)) return;
			const prod = {
				ID: id,
				SKU: cand.sku || String(id),
				NAME: cand.name || "",
				UNIT_CODE: cand.unitCode || "Pce",
				DEFAULT_VENDOR_CODE: cand.defaultVendorCode || null,
			};
			this.products.push(prod);
			this.productMap.set(id, prod);
			changed = true;
		};

		(items || []).forEach((item) => {
			addCandidate(item?.match?.matchedProduct);
			(item?.match?.alternatives || []).forEach(addCandidate);
		});
		return changed;
	},

	renderAiMatchHtml(item = {}) {
		const match = item?.match;
		const rawName = (item?.raw_name || "").trim();
		const rawSku = (item?.raw_sku || "").trim();
		if (!match && !rawName && !rawSku) return "";

		const status = match?.status || "NEW_ITEM";
		const confidence = Number(match?.confidence || 0);
		const badgeMap = {
			EXACT: { cls: "badge-success", label: `AI Matched ${confidence}%` },
			LIKELY_MATCH: { cls: "badge-warning", label: `Review ${confidence}%` },
			POSSIBLE_DUPLICATE: { cls: "badge-warning", label: `Possible Duplicate ${confidence}%` },
			NEW_ITEM: { cls: "badge-error", label: "Not Found in Master" },
		};
		const badge = badgeMap[status] || badgeMap.NEW_ITEM;

		const rawLabel = [rawSku, rawName].filter(Boolean).join(" — ");
		const reasonText = (match?.reason || "").trim();

		const suggestions = [];
		if (match?.matchedProduct && Number(item.PRODUCT_ID) !== Number(match.matchedProduct.productId)) {
			suggestions.push(match.matchedProduct);
		}
		if (Array.isArray(match?.alternatives)) {
			match.alternatives.forEach((alt) => {
				if (alt && !suggestions.some((s) => Number(s.productId) === Number(alt.productId))) {
					suggestions.push(alt);
				}
			});
		}

		const suggestionsHtml =
			suggestions.length > 0
				? `
					<div class="mt-1.5 flex flex-wrap items-center gap-1">
						<span class="text-xs font-semibold text-primary">ตัวเลือกใกล้เคียง:</span>
						${suggestions
							.slice(0, 3)
							.map((s) => {
								const vendorTag = s.isSameVendor
									? "Same Vendor"
									: s.defaultVendorCode
										? `Vendor ${s.defaultVendorCode}`
										: "Other Vendor";
								return `
									<button type="button"
											class="btn-apply-suggested-product btn btn-sm btn-outline border-base-300 text-xs font-normal normal-case h-auto min-h-0 py-0.5 px-2"
											data-product-id="${s.productId}"
											data-uom="${escapeHtml(s.unitCode || "Pce")}"
											title="${escapeHtml(`${s.sku} — ${s.name}`)}">
										<span class="font-mono font-semibold">${escapeHtml(s.sku)}</span>
										<span class="truncate max-w-44">${escapeHtml(s.name)}</span>
										<span class="font-mono text-mute">(${s.score}% · ${escapeHtml(vendorTag)})</span>
									</button>
								`;
							})
							.join("")}
					</div>
				`
				: "";

		return `
			<div class="qt-ai-match-box mt-1.5 p-2 bg-base-200 border border-base-300 text-xs space-y-1">
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="qt-ai-status-badge badge badge-sm ${badge.cls} font-mono">${escapeHtml(badge.label)}</span>
					${rawLabel ? `<span class="font-mono text-secondary break-all">OCR: ${escapeHtml(rawLabel)}</span>` : ""}
				</div>
				${reasonText ? `<div class="text-mute">${escapeHtml(reasonText)}</div>` : ""}
				${suggestionsHtml}
			</div>
		`;
	},

	getRowHighlightClass(item = {}) {
		const status = item?.match?.status;
		if (status === "LIKELY_MATCH" || status === "POSSIBLE_DUPLICATE") {
			return "bg-warning/10";
		}
		if (status === "NEW_ITEM") {
			return "bg-error/5";
		}
		return "";
	},

	getRawItemsForRematch() {
		const items = [];
		$("#qt-items-tbody tr.qt-item-row").each(function () {
			const $tr = $(this);
			const rawSku = ($tr.attr("data-raw-sku") || "").trim() || null;
			const rawName = ($tr.attr("data-raw-name") || "").trim();
			const unitCode = ($tr.find(".qt-item-uom").val() || "").trim() || null;
			const unitPriceRaw = $tr.find(".qt-item-price").val();
			const unitPrice = unitPriceRaw !== "" ? Number(unitPriceRaw) : null;
			if (rawName || rawSku) {
				items.push({
					raw_sku: rawSku,
					raw_name: rawName || rawSku,
					unit_code: unitCode,
					unit_price: Number.isFinite(unitPrice) ? unitPrice : null,
				});
			}
		});
		return items;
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
			.find("input, select, button.btn-remove-qt-item, button.btn-apply-suggested-product")
			.prop("disabled", this.isLocked);
	},

	async renderItems(items = []) {
		this.mergeCandidateProducts(items);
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

		const aiMatchHtml = this.renderAiMatchHtml(item);
		const rowTint = this.getRowHighlightClass(item);
		const defaultVendorCode =
			item.VENDOR_CODE || ($("#qt-vendor-code").val() || "").trim();

		const rowHtml = `
			<tr class="qt-item-row hover:bg-base-200/50 ${rowTint}"
				data-raw-sku="${escapeHtml(item.raw_sku || "")}"
				data-raw-name="${escapeHtml(item.raw_name || "")}">
				<td class="qt-row-index font-mono text-mute align-top">1</td>
				<td class="align-top">
					<select id="${prodSelectId}" class="qt-item-select2 qt-item-product select select-sm select-bordered w-full text-sm">
						${prodOptions}
					</select>
					${aiMatchHtml}
				</td>
				<td>
					<input type="text" class="qt-item-vendor-code input input-sm input-bordered w-full font-mono text-sm bg-base-100"
						   value="${escapeHtml(defaultVendorCode)}" maxlength="50" placeholder="Header vendor" />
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
			const vendorCode =
				($tr.find(".qt-item-vendor-code").val() || "").trim() || null;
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
				...(vendorCode ? { VENDOR_CODE: vendorCode } : {}),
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
				const $tr = $(this).closest("tr.qt-item-row");
				const prodId = Number($(this).val());
				const prod = self.productMap.get(prodId);
				if (prod?.UNIT_CODE) {
					$tr.find(".qt-item-uom").val(prod.UNIT_CODE);
				}
				if (prodId) {
					$tr.removeClass("bg-warning/10 bg-error/5");
				}
			});

		$(document)
			.off("click.qt-items", ".btn-apply-suggested-product")
			.on("click.qt-items", ".btn-apply-suggested-product", function () {
				if (self.isLocked) return;
				const $btn = $(this);
				const prodId = Number($btn.data("product-id"));
				const uom = String($btn.data("uom") || "").trim();
				const $tr = $btn.closest("tr.qt-item-row");
				const $select = $tr.find(".qt-item-product");
				if (prodId) {
					$select.val(String(prodId)).trigger("change");
					if (uom) {
						$tr.find(".qt-item-uom").val(uom);
					}
					$tr.removeClass("bg-warning/10 bg-error/5");
					$tr.find(".qt-ai-status-badge")
						.removeClass("badge-warning badge-error")
						.addClass("badge-success")
						.text("Selected");
				}
			});
	},
};
