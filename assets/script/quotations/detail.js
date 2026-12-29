import $ from "jquery";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { setDatePicker } from "@amec/webasset/flatpickr";
import { dragDropInit, handleFiles, getDropFiles } from "@amec/webasset/dragdrop";
import { currentUser } from "@amec/webasset/api/amec";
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
	parseQuotationDocument,
	rematchQuotationProducts,
	getProducts,
} from "./data.js";
import {
	extractApiError,
	getAppEnv,
	initVendorSelect2,
} from "./shared.js";
import { itemsGrid } from "./items-grid.js";
import { approvalController } from "./approval.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";

const state = {
	quotationId: null,
	quotation: null,
	products: [],
	isScanning: false,
	currentUserEmpno: "",
	currentUserDept: "",
};

const OCR_FIELD_NAME = "qt-ocr-file";
const ALLOWED_OCR_EXT = /\.(pdf|jpe?g|png|webp)$/i;
const MAX_OCR_SIZE_BYTES = 15 * 1024 * 1024;

function initOcrDragDrop() {
	const $container = $("#qt-ocr-dropzone-container");
	if (!$container.length) return;
	$container.html(
		dragDropInit({
			id: OCR_FIELD_NAME,
			name: OCR_FIELD_NAME,
			multiple: false,
			accept: ".pdf,.jpg,.jpeg,.png,.webp",
			height: "h-auto",
			text: "ลากไฟล์ใบเสนอราคา (PDF / JPG / PNG / WEBP) มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์ (สแกน OCR + จับคู่สินค้าด้วย AI อัตโนมัติ)",
		}),
	);
	$container
		.find(".dropZone")
		.removeClass("min-h-60 rounded-lg")
		.addClass("min-h-24 p-2");
}

function updatePdfPreviewState() {
	const url = ($("#qt-document-url").val() || "").trim();
	$("#btn-preview-qt-pdf").prop("disabled", !url);
}

function setFormLocked(locked) {
	$("#qt-lock-indicator").toggleClass("hidden", !locked);
	$("#form-quotation-header")
		.find("input, select, textarea")
		.prop("disabled", locked);
	$("#qt-ocr-dropzone-section").toggleClass("hidden", locked);
	$("#btn-rematch-qt-items")
		.prop("disabled", locked)
		.toggleClass("hidden", locked);
	itemsGrid.setLocked(locked);
}

function updateOcrSummaryBanner({ ocr, summary } = {}) {
	if (!summary) {
		$("#qt-ocr-summary-banner").addClass("hidden");
		return;
	}
	const metaParts = [];
	if (ocr?.filename) metaParts.push(ocr.filename);
	if (ocr?.pageCount) metaParts.push(`${ocr.pageCount} page(s)`);
	if (ocr?.elapsedMs) metaParts.push(`${(ocr.elapsedMs / 1000).toFixed(1)}s`);
	if (ocr?.vendorCatalogCount) {
		metaParts.push(`Vendor catalog: ${ocr.vendorCatalogCount} items`);
	}
	$("#qt-ocr-meta-text").text(metaParts.join(" · "));
	$("#qt-ocr-stat-matched").text(`Matched: ${summary.autoMatched ?? 0}`);
	$("#qt-ocr-stat-review").text(`Review: ${summary.needsReview ?? 0}`);
	$("#qt-ocr-stat-new").text(`New/Unmatched: ${summary.potentialNew ?? 0}`);
	$("#qt-ocr-summary-banner").removeClass("hidden");
}

function getPreviewType(url) {
	return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url) ? "image" : "pdf";
}

async function handleUploadAndScan(file) {
	if (!file || state.isScanning) return;

	if (!ALLOWED_OCR_EXT.test(file.name || "")) {
		showErrorMessage("รองรับเฉพาะไฟล์ PDF, JPG, PNG และ WEBP เท่านั้น");
		return;
	}
	if (file.size > MAX_OCR_SIZE_BYTES) {
		showErrorMessage("ขนาดไฟล์ต้องไม่เกิน 15 MB");
		return;
	}

	const currentVendor = ($("#qt-vendor-code").val() || "").trim();
	const formData = new FormData();
	formData.append("file", file);
	if (currentVendor) {
		formData.append("vendorCode", currentVendor);
	}

	state.isScanning = true;
	showLoader({ show: true });
	try {
		const res = await parseQuotationDocument(formData);

		if (res?.document?.url) {
			$("#qt-document-url").val(res.document.url);
			updatePdfPreviewState();
		}

		const header = res?.header || {};
		if (header.QUOTATION_NO) $("#qt-no").val(header.QUOTATION_NO);
		if (header.QUOTATION_DATE) $("#qt-date").val(header.QUOTATION_DATE);
		if (header.VALID_FROM) $("#qt-valid-from").val(header.VALID_FROM);
		if (header.VALID_TO) $("#qt-valid-to").val(header.VALID_TO);
		if (header.REMARKS && !$("#qt-remarks").val()) {
			$("#qt-remarks").val(header.REMARKS);
		}

		if (header.VENDOR_CODE && !currentVendor) {
			const $vendorSelect = $("#qt-vendor-code");
			if (
				$vendorSelect.find(`option[value="${CSS.escape(header.VENDOR_CODE)}"]`)
					.length === 0
			) {
				const label = header.VENDOR_NAME
					? `${header.VENDOR_CODE} — ${header.VENDOR_NAME}`
					: header.VENDOR_CODE;
				$vendorSelect.append(
					$("<option>")
						.val(header.VENDOR_CODE)
						.text(label)
						.attr("data-vendor-name", header.VENDOR_NAME || ""),
				);
			}
			$vendorSelect.val(header.VENDOR_CODE).trigger("change.select2");
		}
		if (header.VENDOR_NAME && !$("#qt-vendor-name").val()) {
			$("#qt-vendor-name").val(header.VENDOR_NAME);
		}

		const parsedItems = Array.isArray(res?.items) ? res.items : [];
		await itemsGrid.renderItems(parsedItems);
		updateOcrSummaryBanner({ ocr: res?.ocr, summary: res?.summary });

		const sum = res?.summary || {};
		showMessage(
			`OCR เสร็จสิ้น: พบ ${sum.totalItems ?? parsedItems.length} รายการ (จับคู่อัตโนมัติ ${sum.autoMatched ?? 0}, รอตรวจ ${sum.needsReview ?? 0}, ใหม่ ${sum.potentialNew ?? 0})`,
			"success",
		);
	} catch (error) {
		showErrorMessage(
			extractApiError(error, "Failed to scan quotation document with OCR"),
		);
	} finally {
		state.isScanning = false;
		showLoader({ show: false });
	}
}

async function handleRematchProducts() {
	const rawItems = itemsGrid.getRawItemsForRematch();
	if (rawItems.length === 0) {
		showErrorMessage("No OCR-scanned items available to re-match");
		return;
	}
	const vendorCode = ($("#qt-vendor-code").val() || "").trim();

	showLoader({ show: true });
	try {
		const res = await rematchQuotationProducts({
			vendorCode: vendorCode || undefined,
			items: rawItems,
		});
		const rematched = Array.isArray(res?.items) ? res.items : [];
		await itemsGrid.renderItems(rematched);
		updateOcrSummaryBanner({ summary: res?.summary });
		showMessage("Re-matched products against selected vendor", "success");
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to re-match products"));
	} finally {
		showLoader({ show: false });
	}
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

	const canWrite = can("quotation:write");
	const locked = !canWrite || Boolean(qt?.ID && status !== "DRAFT");
	setFormLocked(locked);
	approvalController.updateActionBar(status, qt?.ID || null, {
		createdBy: qt?.CREATED_BY || "",
		currentUserEmpno: state.currentUserEmpno,
	});
}

async function loadPageData() {
	showLoader({ show: true });
	try {
		if (!state.quotationId && !can("quotation:write")) {
			showErrorMessage("คุณไม่มีสิทธิ์สร้างใบเสนอราคา");
			window.location.href = `${getAppEnv()}/Quotations`;
			return;
		}

		const products = await getProducts().catch(() => []);
		state.products = Array.isArray(products) ? products : [];
		itemsGrid.setProducts(state.products);

		const vendorList = state.products
			.filter((p) => p.DEFAULT_VENDOR_CODE)
			.map((p) => ({ code: p.DEFAULT_VENDOR_CODE, name: "" }));

		if (state.quotationId) {
			const qt = await getQuotationById(state.quotationId);
			if (
				scopeOf("quotation:read") !== "ALL" &&
				qt?.DEPT_CODE &&
				state.currentUserDept &&
				String(qt.DEPT_CODE).trim() !== state.currentUserDept
			) {
				showErrorMessage("คุณไม่มีสิทธิ์เข้าดูใบเสนอราคาของแผนกอื่น");
				window.location.href = `${getAppEnv()}/Quotations`;
				return;
			}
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
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to load quotation"));
	} finally {
		showLoader({ show: false });
	}
}

async function handleSaveDraft() {
	if (!can("quotation:write")) {
		showErrorMessage("คุณไม่มีสิทธิ์บันทึกหรือแก้ไขใบเสนอราคา");
		return;
	}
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
		...(!state.quotationId
			? {
					CREATED_BY: state.currentUserEmpno || null,
					DEPT_CODE: state.currentUserDept || null,
				}
			: {}),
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
		.off("change.qt-detail", `#${OCR_FIELD_NAME}`)
		.on("change.qt-detail", `#${OCR_FIELD_NAME}`, async function () {
			await handleFiles({ element: $(this) });
			const file = getDropFiles()[OCR_FIELD_NAME]?.[0] || this.files?.[0];
			if (file) {
				await handleUploadAndScan(file);
			}
		});

	$(document)
		.off("drop.qt-detail", "#qt-ocr-dropzone-container .dropZone")
		.on("drop.qt-detail", "#qt-ocr-dropzone-container .dropZone", (e) => {
			const droppedFile = e.originalEvent?.dataTransfer?.files?.[0];
			setTimeout(() => {
				const file = getDropFiles()[OCR_FIELD_NAME]?.[0] || droppedFile;
				if (file) {
					handleUploadAndScan(file);
				}
			}, 50);
		});

	$(document)
		.off("click.qt-detail", "#btn-rematch-qt-items")
		.on("click.qt-detail", "#btn-rematch-qt-items", () => {
			handleRematchProducts();
		});

	$(document)
		.off("click.qt-detail", "#btn-preview-qt-pdf")
		.on("click.qt-detail", "#btn-preview-qt-pdf", () => {
			const url = ($("#qt-document-url").val() || "").trim();
			if (!url) return;
			Fancybox.show([
				{
					src: url,
					type: getPreviewType(url),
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
	await window.appReady;
	try {
		const user = await currentUser();
		state.currentUserEmpno = String(
			user?.empno || user?.info?.SEMPNO || "",
		).trim();
		state.currentUserDept = String(user?.info?.SDEPCODE || "").trim();
	} catch {
		state.currentUserEmpno = "";
		state.currentUserDept = "";
	}

	const rawId = ($("#quotation-id").val() || "").trim();
	state.quotationId = rawId ? Number(rawId) : null;

	setDatePicker({ element: "#qt-date", dateFormat: "Y-m-d" });
	setDatePicker({ element: "#qt-valid-from", dateFormat: "Y-m-d" });
	setDatePicker({ element: "#qt-valid-to", dateFormat: "Y-m-d" });

	initOcrDragDrop();
	itemsGrid.init({ products: [] });
	approvalController.init({
		quotationId: state.quotationId,
		onStatusChanged: () => loadPageData(),
	});

	bindEvents();
	await loadPageData();
});
