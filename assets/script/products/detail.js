import $ from "jquery";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import {
	getProducts,
	getCategoryTree,
	createProduct,
	updateProduct,
	flattenCategoryTree,
} from "./data.js";
import {
	extractApiError,
	formatPrice,
	getAppEnv,
	initCategorySelect2,
} from "./shared.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { getCurrentUserOrgCodes } from "../categories/shared.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import { dynamicSpecs } from "./dynamic-specs.js";
import { pricingTab } from "./pricing-tab.js";
import { productImages } from "./product-images.js";

const state = {
	productId: null,
	product: null,
	flatCategories: [],
	ownerCodes: null,
};

function renderLegacyTracking(extraAttributes) {
	const legacy = extraAttributes?.legacy_tracking || {};
	$("#legacy-expense-type").text(legacy.expense_type || "-");
	$("#legacy-expense-desc").text(legacy.expense_desc || "-");
	$("#legacy-category-type").text(legacy.category_type || "-");
	$("#legacy-catalog-id").text(legacy.catalog_id || "-");
	$("#legacy-account-code").text(legacy.account_code || "-");
}

function renderSummaryAndHeader(product) {
	const catMap = new Map(
		state.flatCategories.map((c) => [Number(c.CATEGORY_ID), c.PATH]),
	);
	const catPath =
		catMap.get(Number(product.CATEGORY_ID)) ||
		product.category?.CATEGORY_NAME ||
		"Uncategorized";

	$("#detail-sku-badge").text(product.SKU || "NEW");
	$("#detail-type-badge").text(product.PRODUCT_TYPE || "GOODS");
	$("#detail-status-badge")
		.text(product.STATUS || "ACTIVE")
		.removeClass("badge-success badge-neutral badge-error")
		.addClass(
			product.STATUS === "ACTIVE"
				? "badge-success"
				: product.STATUS === "DISCONTINUED"
					? "badge-error"
					: "badge-neutral",
		);

	$("#detail-product-title").text(product.NAME || "New Product");
	$("#detail-category-path").text(`Category: ${catPath}`);

	// Read-only LAST_PURCHASE_* cache
	$("#summary-last-price").text(
		formatPrice(
			product.LAST_PURCHASE_PRICE,
			product.LAST_PURCHASE_CURRENCY || "Bt.",
		),
	);
	$("#summary-last-date").text(
		product.LAST_PURCHASE_DATE
			? String(product.LAST_PURCHASE_DATE).slice(0, 10)
			: "-",
	);
	$("#summary-last-currency").text(product.LAST_PURCHASE_CURRENCY || "Bt.");
	$("#summary-default-vendor").text(product.DEFAULT_VENDOR_CODE || "-");
	$("#summary-uom").text(product.UNIT_CODE || "Pce");
}

function populateForm(product) {
	$("#prod-sku").val(product.SKU || "");
	$("#prod-name").val(product.NAME || "");
	$("#prod-unit").val(product.UNIT_CODE || "Pce");
	syncSelect2Value("#prod-type", product.PRODUCT_TYPE || "GOODS");
	syncSelect2Value("#prod-status", product.STATUS || "ACTIVE");
	$("#prod-vendor").val(product.DEFAULT_VENDOR_CODE || "");
	$("#prod-description").val(product.DESCRIPTION || "");
}

function applyReadOnlyFormState() {
	const canWrite = can("product:write");
	if (canWrite) return;
	$("#form-product-detail")
		.find("input, select, textarea")
		.prop("disabled", true);
}

async function loadPageData() {
	showLoader({ show: true });
	try {
		const canWrite = can("product:write");
		if (!state.productId && !canWrite) {
			showErrorMessage("เพิ่มสินค้าใหม่ได้ผ่านโมดูล Quotation เท่านั้น");
			window.location.href = `${getAppEnv()}/Products`;
			return;
		}

		const tree = await getCategoryTree(state.ownerCodes).catch(() => []);
		state.flatCategories = flattenCategoryTree(Array.isArray(tree) ? tree : []);

		if (state.productId) {
			const product = await getProducts(state.productId);
			if (scopeOf("product:read") !== "ALL") {
				const allowedCatIds = new Set(
					state.flatCategories.map((c) => Number(c.CATEGORY_ID)),
				);
				if (!product?.CATEGORY_ID || !allowedCatIds.has(Number(product.CATEGORY_ID))) {
					showErrorMessage("คุณไม่มีสิทธิ์เข้าดูข้อมูลสินค้านี้");
					window.location.href = `${getAppEnv()}/Products`;
					return;
				}
			}

			state.product = product;

			renderSummaryAndHeader(product);
			populateForm(product);
			renderLegacyTracking(product.EXTRA_ATTRIBUTES);
			productImages.setImages(product.EXTRA_ATTRIBUTES?.images || []);

			await initCategorySelect2({
				selector: "#prod-category",
				flatCategories: state.flatCategories,
				selectedValue: product.CATEGORY_ID
					? String(product.CATEGORY_ID)
					: "",
				placeholder: "-- Uncategorized --",
			});

			await dynamicSpecs.loadForCategory(
				product.CATEGORY_ID,
				product.EXTRA_ATTRIBUTES || {},
			);

			pricingTab.setProductId(state.productId);
			await Promise.all([
				pricingTab.loadPrices(),
				pricingTab.loadHistory(),
			]);
			applyReadOnlyFormState();
		} else {
			await initCategorySelect2({
				selector: "#prod-category",
				flatCategories: state.flatCategories,
				selectedValue: "",
				placeholder: "-- Uncategorized --",
			});
			await dynamicSpecs.loadForCategory(null, {});
			renderLegacyTracking({});
			productImages.setImages([]);
		}
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to load product detail"));
	} finally {
		showLoader({ show: false });
	}
}

async function handleSaveProduct() {
	if (!can("product:write")) {
		showErrorMessage("คุณไม่มีสิทธิ์แก้ไขหรือสร้างสินค้าในหน้านี้");
		return;
	}
	formRemoveError("#form-product-detail");
	if (!requiredForm($("#form-product-detail"))) return;

	const catVal = $("#prod-category").val();
	const payload = {
		SKU: ($("#prod-sku").val() || "").trim(),
		NAME: ($("#prod-name").val() || "").trim(),
		DESCRIPTION: ($("#prod-description").val() || "").trim() || null,
		UNIT_CODE: ($("#prod-unit").val() || "Pce").trim(),
		PRODUCT_TYPE: $("#prod-type").val() || "GOODS",
		STATUS: $("#prod-status").val() || "ACTIVE",
		CATEGORY_ID: catVal ? Number(catVal) : null,
		DEFAULT_VENDOR_CODE: ($("#prod-vendor").val() || "").trim() || null,
		EXTRA_ATTRIBUTES: {
			...dynamicSpecs.serialize(),
			images: productImages.getImages(),
		},
	};

	showLoader({ show: true });
	try {
		if (state.productId) {
			const updated = await updateProduct(state.productId, payload);
			state.product = updated;
			renderSummaryAndHeader(updated);
			renderLegacyTracking(updated.EXTRA_ATTRIBUTES);
			productImages.setImages(updated.EXTRA_ATTRIBUTES?.images || []);
			showMessage("Product updated successfully", "success");
		} else {
			const created = await createProduct(payload);
			showMessage("Product created successfully", "success");
			window.location.href = `${getAppEnv()}/Products/detail/${encodeURIComponent(created.ID)}`;
		}
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to save product"));
	} finally {
		showLoader({ show: false });
	}
}

function bindEvents() {
	$(document)
		.off("click.prod-detail", ".product-detail-tab")
		.on("click.prod-detail", ".product-detail-tab", function () {
			const targetTab = $(this).data("tab");
			$(".product-detail-tab")
				.attr("aria-selected", "false")
				.removeClass("border-primary text-primary font-bold")
				.addClass("border-transparent text-mute font-semibold");
			$(this)
				.attr("aria-selected", "true")
				.removeClass("border-transparent text-mute font-semibold")
				.addClass("border-primary text-primary font-bold");

			$(".product-tab-panel").addClass("hidden");
			$(`#${targetTab}`).removeClass("hidden");
		});

	$(document)
		.off("change.prod-detail", "#prod-category")
		.on("change.prod-detail", "#prod-category", async function () {
			const nextCatId = $(this).val() ? Number($(this).val()) : null;
			const currentExtra = dynamicSpecs.serialize();
			await dynamicSpecs.loadForCategory(nextCatId, currentExtra);
		});

	$(document)
		.off("click.prod-detail", "#btn-save-product")
		.on("click.prod-detail", "#btn-save-product", () => handleSaveProduct());

	$(document)
		.off("submit.prod-detail", "#form-product-detail")
		.on("submit.prod-detail", "#form-product-detail", (e) => {
			e.preventDefault();
			handleSaveProduct();
		});
}

$(async () => {
	await window.appReady;
	state.ownerCodes =
		scopeOf("product:read") === "ALL"
			? null
			: await getCurrentUserOrgCodes();

	const rawId = ($("#product-id").val() || "").trim();
	state.productId = rawId ? Number(rawId) : null;

	if (state.productId) {
		pricingTab.init({
			productId: state.productId,
			onVendorSynced: async (vendorCode) => {
				$("#prod-vendor").val(vendorCode || "");
				$("#summary-default-vendor").text(vendorCode || "-");
			},
		});
	}

	productImages.init();
	bindEvents();
	await initSelect2("#prod-type, #prod-status");
	await loadPageData();
});
