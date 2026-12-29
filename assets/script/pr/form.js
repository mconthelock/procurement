import $ from "jquery";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { can, scopeOf } from "../service/permission.js";
import { getQuotations, getQuotationById } from "../service/quotations.js";
import { initSelect2, destroySelect2, syncSelect2Value } from "../select2.js";
import {
	getPurchaseRequisitionById,
	createPurchaseRequisition,
	updatePurchaseRequisition,
	submitPurchaseRequisition,
	resubmitPurchaseRequisition,
	previewPrApproval,
	getBudgetPlansByFiscalYear,
} from "../service/purchase-requisitions.js";
import {
	escapeHtml,
	formatMoney,
	getAppBaseUrl,
	getCurrentEmpno,
	getFiscalYearFromIsoDate,
} from "./shared.js";

const BUDGET_REQ_THRESHOLD_THB = 100000;
let currentQuotation = null;
let budgetLinesCache = [];
let editingPr = null;
let currentGrandTotalThb = 0;
const userCtx = {
	empno: "",
	deptCode: "",
	divCode: "",
};

function getTodayIso() {
	return new Date().toISOString().slice(0, 10);
}

async function loadBudgetLinesForCurrentFiscalYear() {
	const prDate = $("#pr-date").val() || getTodayIso();
	const fy = getFiscalYearFromIsoDate(prDate);
	const cc = $("#pr-cost-center").val()?.trim() || "";
	try {
		const res = await getBudgetPlansByFiscalYear(fy, cc);
		const plans = Array.isArray(res) ? res : res?.data ?? [];
		const lines = [];
		for (const plan of plans) {
			for (const line of plan.lines ?? []) {
				const catCode = line.category?.CODE || `CAT-${line.CATEGORY_ID}`;
				const catName = line.category?.NAME_TH || "";
				lines.push({
					ID: line.ID,
					label: `[FY${plan.FISCAL_YEAR} • ${plan.COST_CENTER_ID}] ${catCode} ${catName} (Line #${line.ID})`,
				});
			}
		}
		budgetLinesCache = lines;
		refreshBudgetLineSelects();
	} catch (err) {
		console.warn("Could not load budget lines list", err);
	}
}

function buildBudgetLineOptions(selectedId = "") {
	const opts = budgetLinesCache
		.map(
			(b) =>
				`<option value="${b.ID}" ${String(b.ID) === String(selectedId) ? "selected" : ""}>${escapeHtml(b.label)}</option>`,
		)
		.join("");
	return `<option value="">-- Select Budget Line --</option>${opts}`;
}

async function refreshBudgetLineSelects() {
	const $selects = $("#pr-items-tbody .pr-item-budget");
	for (const el of $selects.toArray()) {
		const $el = $(el);
		const prev = $el.val() || $el.data("initial") || "";
		if ($el.hasClass("select2-hidden-accessible")) {
			await destroySelect2($el);
		}
		$el.html(buildBudgetLineOptions(prev));
	}
	await initSelect2($selects, { width: "100%" });
}

async function loadApprovedQuotations() {
	const res = await getQuotations({ status: "APPROVED" });
	const list = Array.isArray(res) ? res : res?.data ?? [];
	const today = getTodayIso();
	const validList = list.filter(
		(q) => q.STATUS === "APPROVED" && q.VALID_FROM <= today && q.VALID_TO >= today,
	);
	const opts = validList
		.map(
			(q) =>
				`<option value="${q.ID}">${escapeHtml(q.QUOTATION_NO)} — ${escapeHtml(q.VENDOR_CODE)} ${escapeHtml(q.VENDOR_NAME || "")} (Valid: ${escapeHtml(q.VALID_FROM)}..${escapeHtml(q.VALID_TO)})</option>`,
		)
		.join("");
	$("#pr-quotation-id").html(`<option value="">-- Select Approved Quotation --</option>${opts}`);
	await initSelect2("#pr-quotation-id");
}

async function renderQuotationItems(quotation, existingItems = []) {
	const existingByQtItemId = new Map(
		existingItems.map((it) => [Number(it.QUOTATION_ITEM_ID), it]),
	);
	const items = quotation?.items ?? [];

	$("#pr-items-tbody .pr-item-budget").each(function () {
		if ($(this).hasClass("select2-hidden-accessible")) {
			destroySelect2($(this));
		}
	});

	if (items.length === 0) {
		$("#pr-items-tbody").html(
			'<tr><td colspan="8" class="text-center py-6 text-mute">No items found in this quotation.</td></tr>',
		);
		recalcTotals();
		return;
	}

	const rowsHtml = items
		.map((qi) => {
			const ex = existingByQtItemId.get(Number(qi.ID));
			const checked = existingItems.length > 0 ? Boolean(ex) : true;
			const qty = ex ? Number(ex.QUANTITY) : Number(qi.MIN_QUANTITY || 1);
			const budgetId = ex ? ex.BUDGET_LINE_ID : "";
			const remark = ex ? ex.REMARKS || "" : "";
			const sku = qi.product?.SKU || `PROD-${qi.PRODUCT_ID}`;
			const name = qi.product?.NAME || `Product #${qi.PRODUCT_ID}`;

			return `
				<tr data-qt-item-id="${qi.ID}" data-unit-price="${Number(qi.UNIT_PRICE)}" data-moq="${Number(qi.MIN_QUANTITY || 1)}">
					<td class="text-center">
						<input type="checkbox" class="checkbox checkbox-sm checkbox-primary pr-item-check" ${checked ? "checked" : ""}>
					</td>
					<td>
						<div class="font-mono font-semibold text-primary">${escapeHtml(sku)}</div>
						<div class="text-xs text-mute">${escapeHtml(name)} (${escapeHtml(qi.UNIT_CODE)})</div>
					</td>
					<td>
						<input type="text" maxlength="50"
							value="${escapeHtml(existing?.VENDOR_CODE || qi.VENDOR_CODE || quotation?.VENDOR_CODE || "")}"
							placeholder="Vendor"
							class="input input-sm input-bordered w-full font-mono border-base-300 pr-item-vendor">
					</td>
					<td class="text-right font-mono">${formatMoney(qi.UNIT_PRICE)} ${escapeHtml(qi.CURRENCY_CODE || "THB")}</td>
					<td class="text-right font-mono text-mute">${Number(qi.MIN_QUANTITY || 1)}</td>
					<td>
						<input type="number" min="${Number(qi.MIN_QUANTITY || 1)}" step="0.01" value="${qty}"
							class="input input-sm input-bordered w-full font-mono text-right border-base-300 pr-item-qty">
					</td>
					<td>
						<select class="select select-sm select-bordered w-full border-base-300 pr-item-budget" data-initial="${escapeHtml(budgetId)}">
							${buildBudgetLineOptions(budgetId)}
						</select>
					</td>
					<td class="text-right font-mono font-bold pr-item-total">0.00</td>
					<td>
						<input type="text" maxlength="255" value="${escapeHtml(remark)}" placeholder="Note"
							class="input input-sm input-bordered w-full border-base-300 pr-item-remark">
					</td>
				</tr>`;
		})
		.join("");

	$("#pr-items-tbody").html(rowsHtml);
	await initSelect2("#pr-items-tbody .pr-item-budget", { width: "100%" });
	recalcTotals();
}

function recalcTotals() {
	const fx = Number($("#pr-exchange-rate").val() || 1);
	let grandThb = 0;

	$("#pr-items-tbody tr[data-qt-item-id]").each(function () {
		const $tr = $(this);
		const checked = $tr.find(".pr-item-check").is(":checked");
		const unitPrice = Number($tr.data("unit-price") || 0);
		const qty = Number($tr.find(".pr-item-qty").val() || 0);
		const lineThb = checked ? qty * unitPrice * fx : 0;
		$tr.find(".pr-item-total").text(formatMoney(lineThb));
		grandThb += lineThb;
	});

	currentGrandTotalThb = Math.round(grandThb * 100) / 100;
	$("#pr-total-thb").text(formatMoney(currentGrandTotalThb));

	const requiresBudgetReq = currentGrandTotalThb >= BUDGET_REQ_THRESHOLD_THB;
	$("#pr-budget-req-req-star").toggleClass("hidden", !requiresBudgetReq);
	$("#pr-budget-req-hint")
		.toggleClass("text-error font-semibold", requiresBudgetReq)
		.toggleClass("text-mute", !requiresBudgetReq);
}

function collectSelectedItems() {
	const selected = [];
	const errors = [];
	const fx = Number($("#pr-exchange-rate").val() || 1);

	$("#pr-items-tbody tr[data-qt-item-id]").each(function () {
		const $tr = $(this);
		if (!$tr.find(".pr-item-check").is(":checked")) return;

		const qtItemId = Number($tr.data("qt-item-id"));
		const moq = Number($tr.data("moq") || 1);
		const unitPrice = Number($tr.data("unit-price") || 0);
		const qty = Number($tr.find(".pr-item-qty").val() || 0);
		const budgetLineId = Number($tr.find(".pr-item-budget").val() || 0);
		const vendorCode = $tr.find(".pr-item-vendor").val()?.trim() || null;
		const remarks = $tr.find(".pr-item-remark").val()?.trim() || null;

		if (qty < moq) {
			errors.push(`Item #${qtItemId}: Quantity (${qty}) is below MOQ (${moq})`);
		}
		if (!budgetLineId) {
			errors.push(`Item #${qtItemId}: Budget Line is mandatory`);
		}

		selected.push({
			QUOTATION_ITEM_ID: qtItemId,
			...(vendorCode ? { VENDOR_CODE: vendorCode } : {}),
			QUANTITY: qty,
			BUDGET_LINE_ID: budgetLineId,
			REMARKS: remarks,
			LINE_TOTAL_THB: Math.round(qty * unitPrice * fx * 100) / 100,
		});
	});

	if (selected.length === 0) {
		errors.push("Please select at least one item from the quotation.");
	}

	return { selected, errors };
}

async function handleQuotationChange(existingItems = []) {
	const qtId = $("#pr-quotation-id").val();
	if (!qtId) {
		currentQuotation = null;
		$("#qt-meta-info").text("");
		$("#qt-doc-link").addClass("hidden");
		await renderQuotationItems(null, []);
		return;
	}

	showLoader({ show: true });
	try {
		const res = await getQuotationById(qtId);
		currentQuotation = res?.data ?? res;
		$("#qt-meta-info").text(
			`Vendor: ${currentQuotation.VENDOR_CODE} ${currentQuotation.VENDOR_NAME || ""} • Valid: ${currentQuotation.VALID_FROM} to ${currentQuotation.VALID_TO}`,
		);
		if (currentQuotation.DOCUMENT_URL) {
			$("#qt-doc-link").attr("href", currentQuotation.DOCUMENT_URL).removeClass("hidden");
		} else {
			$("#qt-doc-link").addClass("hidden");
		}
		await renderQuotationItems(currentQuotation, existingItems);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load quotation details");
	} finally {
		showLoader({ show: false });
	}
}

async function handlePreviewApproval() {
	const { selected, errors } = collectSelectedItems();
	if (errors.length > 0) {
		showErrorMessage(errors.join("\n"));
		return;
	}
	const costCenterId = $("#pr-cost-center").val()?.trim();
	const requesterEmpno = $("#pr-requester-empno").val()?.trim();
	if (!costCenterId || !requesterEmpno) {
		showErrorMessage("Please enter Requester Emp No and Cost Center ID first.");
		return;
	}

	showLoader({ show: true });
	try {
		const res = await previewPrApproval({
			REQUESTER_EMPNO: requesterEmpno,
			COST_CENTER_ID: costCenterId,
			TX_DATE: $("#pr-date").val() || getTodayIso(),
			items: selected.map((s) => ({
				BUDGET_LINE_ID: s.BUDGET_LINE_ID,
				LINE_TOTAL_THB: s.LINE_TOTAL_THB,
			})),
		});

		$("#pr-preview-section").removeClass("hidden");

		const warnings = (res.ytdChecks || [])
			.filter((c) => c.isOverBudget && c.warningMessage)
			.map((c) => `<div>• ${escapeHtml(c.warningMessage)}</div>`);

		if (res.isOverBudgetWarn) {
			$("#preview-budget-badge")
				.removeClass("badge-success")
				.addClass("badge-warning")
				.text("OVER BUDGET WARNING");
			$("#preview-budget-warnings").html(warnings.join("")).removeClass("hidden");
		} else {
			$("#preview-budget-badge")
				.removeClass("badge-warning")
				.addClass("badge-success")
				.text("WITHIN BUDGET");
			$("#preview-budget-warnings").addClass("hidden");
		}

		const budgetSteps = res.approvalFlow?.budgetSteps || [];
		if (budgetSteps.length === 0) {
			$("#preview-group-2").html(
				'<span class="badge badge-sm badge-ghost font-mono">SKIPPED</span> No budget approval rule required for selected categories.',
			);
		} else {
			$("#preview-group-2").html(
				budgetSteps
					.map(
						(s) =>
							`<div class="font-mono text-xs">Step ${s.stepOrder}: ${s.approvers
								.map((a) => `${escapeHtml(a.empno)} (${escapeHtml(a.roleLabel || "Budget")})`)
								.join(", ")}</div>`,
					)
					.join(""),
			);
		}

		const purSteps = res.approvalFlow?.purchaserSteps || [];
		if (purSteps.length === 0) {
			$("#preview-group-3").html(
				'<span class="text-error text-xs">No Purchaser mapped for this Cost Center (configure Purchaser Map).</span>',
			);
		} else {
			$("#preview-group-3").html(
				purSteps
					.map(
						(s) =>
							`<div class="font-mono text-xs">Step ${s.stepOrder}: ${s.approvers
								.map((a) => `${escapeHtml(a.empno)} (${escapeHtml(a.roleLabel || "Buyer")})`)
								.join(", ")}</div>`,
					)
					.join(""),
			);
		}
	} catch (err) {
		showErrorMessage(err?.message || "Failed to preview approval flow");
	} finally {
		showLoader({ show: false });
	}
}

async function savePrData() {
	const { selected, errors } = collectSelectedItems();
	if (errors.length > 0) {
		showErrorMessage(errors.join("\n"));
		return null;
	}

	const prId = $("#pr-id").val() ? Number($("#pr-id").val()) : null;
	const empno = $("#pr-requester-empno").val().trim() || getCurrentEmpno();
	const payloadItems = selected.map((s) => ({
		QUOTATION_ITEM_ID: s.QUOTATION_ITEM_ID,
		...(s.VENDOR_CODE ? { VENDOR_CODE: s.VENDOR_CODE } : {}),
		QUANTITY: s.QUANTITY,
		BUDGET_LINE_ID: s.BUDGET_LINE_ID,
		REMARKS: s.REMARKS,
	}));

	if (prId) {
		const updated = await updatePurchaseRequisition(prId, {
			VERSION: Number($("#pr-version").val() || 1),
			ACTOR_EMPNO: getCurrentEmpno() || empno,
			SOURCE_APP: "PROCUREMENT",
			DEPT_ID: $("#pr-dept-id").val()?.trim() || null,
			COST_CENTER_ID: $("#pr-cost-center").val().trim(),
			REQUIRED_DATE: $("#pr-required-date").val(),
			EXCHANGE_RATE: Number($("#pr-exchange-rate").val() || 1),
			BUDGET_REQ_FORM_NO: $("#pr-budget-req-form-no").val()?.trim() || null,
			PURPOSE: $("#pr-purpose").val().trim(),
			REMARKS: $("#pr-remarks").val()?.trim() || null,
			items: payloadItems,
		});
		$("#pr-version").val(updated.VERSION);
		return updated;
	}

	const created = await createPurchaseRequisition({
		QUOTATION_ID: Number($("#pr-quotation-id").val()),
		REQUESTER_EMPNO: empno,
		INPUTER_EMPNO: getCurrentEmpno() || empno,
		DEPT_ID: $("#pr-dept-id").val()?.trim() || null,
		COST_CENTER_ID: $("#pr-cost-center").val().trim(),
		PR_DATE: $("#pr-date").val() || getTodayIso(),
		REQUIRED_DATE: $("#pr-required-date").val(),
		EXCHANGE_RATE: Number($("#pr-exchange-rate").val() || 1),
		PURPOSE: $("#pr-purpose").val().trim(),
		REMARKS: $("#pr-remarks").val()?.trim() || null,
		BUDGET_REQ_FORM_NO: $("#pr-budget-req-form-no").val()?.trim() || null,
		items: payloadItems,
	});
	$("#pr-id").val(created.ID);
	$("#pr-version").val(created.VERSION);
	return created;
}

async function initEditMode(prId) {
	showLoader({ show: true });
	try {
		const res = await getPurchaseRequisitionById(prId, getCurrentEmpno());
		editingPr = res.pr;

		const actor = userCtx.empno || String(getCurrentEmpno() || "").trim();
		const creator = String(
			editingPr?.INPUTER_EMPNO || editingPr?.REQUESTER_EMPNO || "",
		).trim();
		if (actor && creator && creator !== actor) {
			showErrorMessage("เฉพาะผู้สร้าง PR เท่านั้นที่สามารถแก้ไขได้");
			window.location.href = `${getAppBaseUrl()}/PurchaseReq/detail/${prId}`;
			return;
		}

		$("#pr-form-title").text(`Edit PR: ${editingPr.PR_NO}`);
		$("#pr-form-status-badge").text(editingPr.STATUS);
		$("#pr-version").val(editingPr.VERSION);
		$("#pr-status").val(editingPr.STATUS);

		if (editingPr.STATUS === "RETURNED") {
			$("#btn-save-draft-label").text("Save Changes");
			$("#btn-submit-pr-label").text("Save & Resubmit");
			$("#pr-quotation-id").prop("disabled", true);
			const lastReturnLog = (editingPr.logs || []).find(
				(l) => l.EVENT_TYPE === "RETURNED",
			);
			$("#pr-return-reason").text(
				lastReturnLog?.REMARK || "Returned by approver for revision.",
			);
			$("#pr-return-banner").removeClass("hidden");
		}

		// Ensure the PR's quotation option exists even if expired
		if (
			$(`#pr-quotation-id option[value="${editingPr.QUOTATION_ID}"]`).length ===
			0
		) {
			$("#pr-quotation-id").append(
				`<option value="${editingPr.QUOTATION_ID}">${escapeHtml(editingPr.QUOTATION_NO)} — ${escapeHtml(editingPr.VENDOR_CODE)}</option>`,
			);
			await initSelect2("#pr-quotation-id");
		}
		syncSelect2Value("#pr-quotation-id", editingPr.QUOTATION_ID);
		$("#pr-requester-empno").val(editingPr.REQUESTER_EMPNO);
		$("#pr-cost-center").val(editingPr.COST_CENTER_ID);
		$("#pr-dept-id").val(editingPr.DEPT_ID || "");
		$("#pr-date").val(editingPr.PR_DATE);
		$("#pr-required-date").val(editingPr.REQUIRED_DATE);
		$("#pr-exchange-rate").val(editingPr.EXCHANGE_RATE || 1);
		$("#pr-budget-req-form-no").val(editingPr.BUDGET_REQ_FORM_NO || "");
		$("#pr-purpose").val(editingPr.PURPOSE);
		$("#pr-remarks").val(editingPr.REMARKS || "");

		await loadBudgetLinesForCurrentFiscalYear();
		await handleQuotationChange(editingPr.items || []);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load PR for editing");
	} finally {
		showLoader({ show: false });
	}
}

$(async function () {
	if (window.appReady) {
		await window.appReady;
	}
	if (!can("pr:write")) {
		showErrorMessage("คุณไม่มีสิทธิ์สร้างหรือแก้ไข PR");
		window.location.href = `${getAppBaseUrl()}/PurchaseReq`;
		return;
	}

	try {
		const u = await currentUser();
		userCtx.empno = String(u?.empno || u?.info?.SEMPNO || "").trim();
		userCtx.deptCode = String(u?.info?.SDEPCODE || "").trim();
		userCtx.divCode = String(u?.info?.SDIVCODE || "").trim();
	} catch {
		userCtx.empno = String(getCurrentEmpno() || "").trim();
	}

	const today = getTodayIso();
	$("#pr-date").val(today);
	$("#pr-required-date").val(today);
	if (userCtx.empno) {
		$("#pr-requester-empno").val(userCtx.empno);
	}
	if (userCtx.deptCode && !$("#pr-id").val()) {
		if (!$("#pr-cost-center").val()) {
			$("#pr-cost-center").val(userCtx.deptCode);
		}
		if (!$("#pr-dept-id").val()) {
			$("#pr-dept-id").val(userCtx.deptCode);
		}
		if (scopeOf("pr:write") !== "ALL") {
			$("#pr-cost-center").prop("readonly", true);
		}
	}

	await Promise.all([
		loadApprovedQuotations(),
		loadBudgetLinesForCurrentFiscalYear(),
	]);

	const prId = $("#pr-id").val();
	if (prId) {
		await initEditMode(prId);
	}

	$(document).on("change", "#pr-quotation-id", () => handleQuotationChange([]));
	$(document).on("change", "#pr-date, #pr-cost-center", loadBudgetLinesForCurrentFiscalYear);
	$(document).on("input change", ".pr-item-check, .pr-item-qty, #pr-exchange-rate", recalcTotals);
	$(document).on("click", "#btn-preview-approval", handlePreviewApproval);

	$(document).on("click", "#btn-save-draft", async () => {
		showLoader({ show: true });
		try {
			const saved = await savePrData();
			if (saved) {
				showMessage(`Saved ${saved.PR_NO}`);
				window.location.href = `${getAppBaseUrl()}/PurchaseReq/detail/${saved.ID}`;
			}
		} catch (err) {
			showErrorMessage(err?.message || "Failed to save PR");
		} finally {
			showLoader({ show: false });
		}
	});

	$(document).on("click", "#btn-submit-pr", async () => {
		const budgetReqFormNo = $("#pr-budget-req-form-no").val()?.trim() || "";
		if (currentGrandTotalThb >= BUDGET_REQ_THRESHOLD_THB && !budgetReqFormNo) {
			showErrorMessage(
				"ยอดเงินรวมตั้งแต่ 100,000 บาทขึ้นไป กรุณาระบุเลขที่ Budget Requisition Form ก่อนส่งอนุมัติ",
			);
			$("#pr-budget-req-form-no").focus();
			return;
		}

		const isReturned = $("#pr-status").val() === "RETURNED";
		const confirmed = await showConfirm(
			isReturned
				? "Save changes and resubmit this PR into the 3-group approval flow?"
				: "Submit this PR for 3-group approval and commit budget?",
		);
		if (!confirmed) return;

		showLoader({ show: true });
		try {
			const saved = await savePrData();
			if (!saved) return;

			const actor = getCurrentEmpno() || $("#pr-requester-empno").val().trim();
			if (isReturned) {
				await resubmitPurchaseRequisition(saved.ID, {
					ACTOR_EMPNO: actor,
					VERSION: saved.VERSION,
					SOURCE_APP: "PROCUREMENT",
				});
				showMessage(`Resubmitted ${saved.PR_NO} for approval`);
			} else {
				await submitPurchaseRequisition(saved.ID, {
					ACTOR_EMPNO: actor,
					SOURCE_APP: "PROCUREMENT",
				});
				showMessage(`Submitted ${saved.PR_NO} for approval`);
			}
			window.location.href = `${getAppBaseUrl()}/PurchaseReq/detail/${saved.ID}`;
		} catch (err) {
			showErrorMessage(err?.message || "Failed to submit PR");
		} finally {
			showLoader({ show: false });
		}
	});
});
