import $ from "jquery";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { setDatePicker } from "@amec/webasset/flatpickr";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import {
	getQuotationById,
	createQuotation,
	updateQuotation,
	getProducts,
} from "./data.js";
import {
	extractApiError,
	getAppEnv,
	initVendorSelect2,
} from "./shared.js";
import { itemsGrid } from "./items-grid.js";
import { approvalController } from "./approval.js";

const state = {
	quotationId: null,
	quotation: null,
	products: [],
};

function updatePdfPreviewState() {
	const url = ($("#qt-document-url").val() || "").trim();
	$("#btn-preview-qt-pdf").prop("disabled", !url);
}

function setFormLocked(locked) {
	$("#qt-lock-indicator").toggleClass("hidden", !locked);
	$("#form-quotation-header")
		.find("input, select, textarea")
		.prop("disabled", locked);
	itemsGrid.setLocked(locked);
}

function renderStatusHeader(qt) {
	const status = qt?.STATUS || "DRAFT";
	const badgeClassMap = {
		DRAFT: "badge-neutral",
		PENDING: "badge-warning",
		APPROVED: "badge-success",
		REJECTED: "badge-error",
		EXPIRED: "badge-outline",
	};

	$("#qt-detail-id-badge").text(qt?.ID ? `QT #${qt.ID}` : "NEW QUOTATION");
	$("#qt-detail-status-badge")
		.text(status)
		.removeClass("badge-neutral badge-warning badge-success badge-error badge-outline")
		.addClass(badgeClassMap[status] || "badge-outline");

	$("#qt-detail-title").text(
		qt?.QUOTATION_NO
			? `Quotation ${qt.QUOTATION_NO}`
			: "Create Vendor Quotation",
	);

	if (qt?.APPROVED_BY) {
		const approvedAt = qt.APPROVED_AT
			? String(qt.APPROVED_AT).replace("T", " ").slice(0, 16)
			: "";
		$("#qt-approval-meta").text(
			`Approved by ${qt.APPROVED_BY}${approvedAt ? ` on ${approvedAt}` : ""}`,
		);
	} else {
		$("#qt-approval-meta").text("Not yet approved");
	}

	const locked = Boolean(qt?.ID && status !== "DRAFT");
	setFormLocked(locked);
	approvalController.updateActionBar(status, qt?.ID || null);
}

async function loadPageData() {
	showLoader({ show: true });
	try {
		const products = await getProducts().catch(() => []);
		state.products = Array.isArray(products) ? products : [];
		itemsGrid.setProducts(state.products);

		const vendorList = state.products
			.filter((p) => p.DEFAULT_VENDOR_CODE)
			.map((p) => ({ code: p.DEFAULT_VENDOR_CODE, name: "" }));

		if (state.quotationId) {
			const qt = await getQuotationById(state.quotationId);
			state.quotation = qt;

			$("#qt-no").val(qt.QUOTATION_NO || "");
			$("#qt-vendor-name").val(qt.VENDOR_NAME || "");
			$("#qt-date").val(String(qt.QUOTATION_DATE || "").slice(0, 10));
			$("#qt-valid-from").val(String(qt.VALID_FROM || "").slice(0, 10));
			$("#qt-valid-to").val(String(qt.VALID_TO || "").slice(0, 10));
			$("#qt-document-url").val(qt.DOCUMENT_URL || "");
			$("#qt-remarks").val(qt.REMARKS || "");

			await initVendorSelect2({
				selector: "#qt-vendor-code",
				vendors: [
					...vendorList,
					{ code: qt.VENDOR_CODE, name: qt.VENDOR_NAME },
				],
				selectedValue: qt.VENDOR_CODE || "",
				placeholder: "-- Select or Type Vendor Code --",
				allowTags: true,
			});

			await itemsGrid.renderItems(qt.items || []);
			renderStatusHeader(qt);
			updatePdfPreviewState();
		} else {
			const today = new Date().toISOString().slice(0, 10);
			$("#qt-date").val(today);
			$("#qt-valid-from").val(today);

			await initVendorSelect2({
				selector: "#qt-vendor-code",
				vendors: vendorList,
				selectedValue: "",
				placeholder: "-- Select or Type Vendor Code --",
				allowTags: true,
			});

			await itemsGrid.renderItems([]);
			renderStatusHeader({ STATUS: "DRAFT" });
			updatePdfPreviewState();
		}
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to load quotation"));
	} finally {
		showLoader({ show: false });
	}
}

async function handleSaveDraft() {
	formRemoveError("#form-quotation-header");
	if (!requiredForm($("#form-quotation-header"))) return;

	const validFrom = ($("#qt-valid-from").val() || "").trim();
	const validTo = ($("#qt-valid-to").val() || "").trim();
	if (validFrom && validTo && validFrom > validTo) {
		showErrorMessage("VALID_FROM must be less than or equal to VALID_TO");
		return;
	}

	const { items, errors } = itemsGrid.collectItems();
	if (errors.length > 0) {
		showErrorMessage(errors.join("; "));
		return;
	}

	const payload = {
		QUOTATION_NO: ($("#qt-no").val() || "").trim(),
		VENDOR_CODE: ($("#qt-vendor-code").val() || "").trim(),
		VENDOR_NAME: ($("#qt-vendor-name").val() || "").trim() || null,
		QUOTATION_DATE: ($("#qt-date").val() || "").trim(),
		VALID_FROM: validFrom,
		VALID_TO: validTo,
		DOCUMENT_URL: ($("#qt-document-url").val() || "").trim() || null,
		REMARKS: ($("#qt-remarks").val() || "").trim() || null,
		...(items.length > 0 ? { items } : {}),
	};

	showLoader({ show: true });
	try {
		if (state.quotationId) {
			await updateQuotation(state.quotationId, payload);
			showMessage("Quotation draft saved", "success");
			await loadPageData();
		} else {
			const created = await createQuotation(payload);
			showMessage("Quotation created successfully", "success");
			window.location.href = `${getAppEnv()}/Quotations/detail/${encodeURIComponent(created.ID)}`;
		}
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to save quotation"));
	} finally {
		showLoader({ show: false });
	}
}

function bindEvents() {
	$(document)
		.off("click.qt-detail", "#btn-qt-save")
		.on("click.qt-detail", "#btn-qt-save", () => handleSaveDraft());

	$(document)
		.off("input.qt-detail", "#qt-document-url")
		.on("input.qt-detail", "#qt-document-url", () =>
			updatePdfPreviewState(),
		);

	$(document)
		.off("click.qt-detail", "#btn-preview-qt-pdf")
		.on("click.qt-detail", "#btn-preview-qt-pdf", () => {
			const url = ($("#qt-document-url").val() || "").trim();
			if (!url) return;
			Fancybox.show([
				{
					src: url,
					type: "pdf",
					caption: $("#qt-no").val() || "Quotation Document",
				},
			]);
		});

	$(document)
		.off("change.qt-detail", "#qt-vendor-code")
		.on("change.qt-detail", "#qt-vendor-code", function () {
			const $selected = $(this).find("option:selected");
			const vName = $selected.data("vendor-name");
			if (vName && !$("#qt-vendor-name").val()) {
				$("#qt-vendor-name").val(vName);
			}
		});
}

$(async () => {
	const rawId = ($("#quotation-id").val() || "").trim();
	state.quotationId = rawId ? Number(rawId) : null;

	setDatePicker({ element: "#qt-date", dateFormat: "Y-m-d" });
	setDatePicker({ element: "#qt-valid-from", dateFormat: "Y-m-d" });
	setDatePicker({ element: "#qt-valid-to", dateFormat: "Y-m-d" });

	itemsGrid.init({ products: [] });
	approvalController.init({
		quotationId: state.quotationId,
		onStatusChanged: () => loadPageData(),
	});

	bindEvents();
	await loadPageData();
});
