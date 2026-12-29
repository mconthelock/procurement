import $ from "jquery";
import { defaultExcel, exportExcel } from "@amec/webasset/excel";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import {
	getCategoryTree,
	getProductsServerSide,
	getProductsSummary,
	deleteProduct,
	flattenCategoryTree,
} from "./data.js";
import {
	extractApiError,
	initCategorySelect2,
	initVendorFilterSelect2,
} from "./shared.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { getCurrentUserOrgCodes } from "../categories/shared.js";
import { scopeOf, applyPagePolicy } from "../service/permission.js";
import { productsTable } from "./table.js";

const state = {
	flatCategories: [],
	ownerCodes: null,
};

function collectFilters() {
	const filters = {};
	const keyword = ($("#filter-keyword").val() || "").trim();
	const catId = $("#filter-category").val();
	const productType = $("#filter-product-type").val();
	const status = $("#filter-status").val();
	const vendorCode = $("#filter-vendor").val();

	if (keyword) filters.keyword = keyword;
	if (catId) filters.CATEGORY_ID = Number(catId);
	if (productType) filters.PRODUCT_TYPE = productType;
	if (status) filters.STATUS = status;
	if (vendorCode) filters.DEFAULT_VENDOR_CODE = vendorCode;
	if (Array.isArray(state.ownerCodes) && state.ownerCodes.length > 0) {
		filters.OWNER_CODES = state.ownerCodes;
	}
	return filters;
}

async function loadSummary() {
	try {
		const summary = await getProductsSummary(state.ownerCodes);
		$("#kpi-total-active").text(
			Number(summary?.byStatus?.ACTIVE ?? 0).toLocaleString(),
		);
		$("#kpi-total-all").text(Number(summary?.total ?? 0).toLocaleString());
		$("#kpi-type-goods").text(
			Number(summary?.byType?.GOODS ?? 0).toLocaleString(),
		);
		$("#kpi-type-service").text(
			Number(summary?.byType?.SERVICE ?? 0).toLocaleString(),
		);
		$("#kpi-type-rental").text(
			Number(summary?.byType?.RENTAL ?? 0).toLocaleString(),
		);
		$("#kpi-status-discontinued").text(
			Number(summary?.byStatus?.DISCONTINUED ?? 0).toLocaleString(),
		);
		$("#kpi-status-inactive").text(
			Number(summary?.byStatus?.INACTIVE ?? 0).toLocaleString(),
		);
	} catch (error) {
		showErrorMessage(
			extractApiError(error, "Failed to load product KPI summary"),
		);
	}
}

async function handleExportExcel() {
	showLoader({ show: true });
	try {
		const res = await getProductsServerSide({
			start: 0,
			length: 500,
			...collectFilters(),
		});
		const rows = Array.isArray(res?.data) ? res.data : [];
		if (!rows.length) {
			showMessage("No product records to export", "warning");
			return;
		}

		const catMap = new Map(
			state.flatCategories.map((c) => [Number(c.CATEGORY_ID), c.PATH]),
		);

		const exportData = rows.map((r) => ({
			SKU: r.SKU,
			NAME: r.NAME,
			CATEGORY: catMap.get(Number(r.CATEGORY_ID)) || r.category?.CATEGORY_NAME || "-",
			UNIT_CODE: r.UNIT_CODE,
			PRODUCT_TYPE: r.PRODUCT_TYPE,
			STATUS: r.STATUS,
			DEFAULT_VENDOR_CODE: r.DEFAULT_VENDOR_CODE || "-",
			LAST_PURCHASE_PRICE: r.LAST_PURCHASE_PRICE ?? 0,
			LAST_PURCHASE_CURRENCY: r.LAST_PURCHASE_CURRENCY || "Bt.",
			LAST_PURCHASE_DATE: r.LAST_PURCHASE_DATE || "-",
		}));

		const workbook = await defaultExcel({
			data: exportData,
			column: [
				{ key: "SKU", header: "SKU" },
				{ key: "NAME", header: "Product Name" },
				{ key: "CATEGORY", header: "Category Path" },
				{ key: "UNIT_CODE", header: "UOM" },
				{ key: "PRODUCT_TYPE", header: "Type" },
				{ key: "STATUS", header: "Status" },
				{ key: "DEFAULT_VENDOR_CODE", header: "Default Vendor" },
				{ key: "LAST_PURCHASE_PRICE", header: "Last Purchase Price" },
				{ key: "LAST_PURCHASE_CURRENCY", header: "Currency" },
				{ key: "LAST_PURCHASE_DATE", header: "Last Price Date" },
			],
		});
		exportExcel(workbook, "Product_Master_Catalog.xlsx");
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to export Excel"));
	} finally {
		showLoader({ show: false });
	}
}

function bindEvents() {
	$(document)
		.off("click.prod-page", "#btn-apply-filters")
		.on("click.prod-page", "#btn-apply-filters", () => {
			productsTable.reload(true);
		});

	$(document)
		.off("keydown.prod-page", "#filter-keyword")
		.on("keydown.prod-page", "#filter-keyword", function (e) {
			if (e.key === "Enter") {
				e.preventDefault();
				productsTable.reload(true);
			}
		});

	$(document)
		.off("click.prod-page", "#btn-reset-filters")
		.on("click.prod-page", "#btn-reset-filters", () => {
			$("#filter-keyword").val("");
			syncSelect2Value("#filter-category", "");
			syncSelect2Value("#filter-product-type", "");
			syncSelect2Value("#filter-status", "");
			syncSelect2Value("#filter-vendor", "");
			productsTable.reload(true);
		});

	$(document)
		.off("click.prod-page", "#btn-export-products")
		.on("click.prod-page", "#btn-export-products", () =>
			handleExportExcel(),
		);
}

$(async () => {
	await window.appReady;
	state.ownerCodes =
		scopeOf("product:read") === "ALL"
			? null
			: await getCurrentUserOrgCodes();

	showLoader({ show: true });
	try {
		const [tree] = await Promise.all([
			getCategoryTree(state.ownerCodes).catch(() => []),
			loadSummary(),
		]);
		state.flatCategories = flattenCategoryTree(Array.isArray(tree) ? tree : []);

		await initCategorySelect2({
			selector: "#filter-category",
			flatCategories: state.flatCategories,
			placeholder: "All Categories",
		});
		await initVendorFilterSelect2("#filter-vendor", []);
		await initSelect2("#filter-product-type, #filter-status");

		productsTable.init({
			flatCategories: state.flatCategories,
			getFilters: collectFilters,
			onDelete: async (id, sku) => {
				const confirmed = await showConfirm({
					title: "Soft Delete Product?",
					text: `Mark product "${sku}" as deleted? History and quotations will remain intact.`,
				});
				if (!confirmed?.isConfirmed && confirmed !== true) return;

				showLoader({ show: true });
				try {
					await deleteProduct(id);
					showMessage("Product deleted", "success");
					await loadSummary();
					productsTable.reload(false);
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to delete product"),
					);
				} finally {
					showLoader({ show: false });
				}
			},
		});

		bindEvents();
		await productsTable.create();
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(
			extractApiError(error, "Failed to initialize Product Catalog"),
		);
	} finally {
		showLoader({ show: false });
	}
});
