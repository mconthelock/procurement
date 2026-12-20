/**
 * Phase 6: 5-Year Budget & Payment Plan Workspace (/budget/plans/:id/edit)
 * - Sticky header with Y0-Y4 live summary pills, Export/Import Excel, Save Draft, and Phase 7 Submit hook.
 * - 3-Tab Horizon Switcher (Y0 / Y1 + Ref Total / Y2-Y4).
 * - Interactive Leaf-only Tree Grid with live Auto-Rollup & Payment Plan Auto-Offset + Manual Override.
 */
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { initBudgetShell } from "../shell.js";
import { getPlanDetail, savePlanDraft } from "../services/budgetApi.js";
import { fiscalYearLabel, monthLabel, effectivePaymentPlan, sum } from "../utils/fiscalCalendar.js";
import { cycleBadge, statusBadge, formatAmount } from "../utils/formatters.js";
import { renderWorkspaceGrid, patchRollupDom } from "./grid.js";
import { handleExportTemplate, openImportModal, bindImportModalEvents } from "./excel.js";
import { openSubmitModal, bindSubmitModalEvents } from "./modal-submit.js";

const state = {
	planId: "",
	allowed: false,
	plan: null,
	cycle: null,
	categories: [],
	actuals: {},
	editable: false,
	editableYears: ["Y0"],
	previousApproved: null,
	tab: "Y0",
	dirty: false,
	expandedPayIds: new Set(),
};

function setDirty(flag) {
	state.dirty = Boolean(flag);
	$("#pe-dirty-badge").toggleClass("hidden", !state.dirty);
}

function syncHeader() {
	const { plan, editable, editableYears } = state;
	if (!plan) return;

	$("#pe-plan-code").text(plan.id);
	$("#pe-cycle-badge").html(cycleBadge(plan.cycleType));
	$("#pe-status-badge").html(statusBadge(plan.status));
	$("#pe-cc-label").text(`${plan.costCenterId} — ${plan.costCenterName || ""}`);
	$("#pe-fy-label").text(fiscalYearLabel(plan.fiscalYear, true));
	$("#pe-lock-label").text(
		plan.lockedUntilMonth > 0
			? `Locked Actuals: M1–M${plan.lockedUntilMonth} (${monthLabel(1)}–${monthLabel(plan.lockedUntilMonth)})`
			: "Locked Actuals: None (OB)",
	);

	$("#pe-readonly-badge").toggleClass("hidden", editable);
	$("#pe-import-btn").prop("disabled", !editable);
	$("#pe-save-btn").prop("disabled", !editable);
	$("#pe-submit-btn").prop("disabled", !editable);

	const lockY1 = !editableYears.includes("Y1");
	const lockY24 = !editableYears.includes("Y2");
	$("#pe-tab-y1-lock").toggleClass("hidden", !lockY1);
	$("#pe-tab-y24-lock").toggleClass("hidden", !lockY24);

	$("#pe-tab-y0-title").text(`Y0 · FY${plan.fiscalYear} (Monthly)`);
	$("#pe-tab-y1-title").text(`Y1 · FY${plan.fiscalYear + 1} (Monthly + Ref)`);
	$("#pe-tab-y24-title").text(`Y2–Y4 · FY${plan.fiscalYear + 2}–${plan.fiscalYear + 4} (Annual)`);
}

function syncTabNotice() {
	const { plan, tab, editable, editableYears } = state;
	const $notice = $("#pe-tab-notice");
	if (!plan) return;
	if (!editable) {
		$notice
			.text(`Read-Only Mode (${plan.status}) — Plan cannot be edited under current status, cycle, or role.`)
			.removeClass("hidden");
		return;
	}
	if (tab !== "Y0" && !editableYears.includes(tab === "Y1" ? "Y1" : "Y2")) {
		$notice
			.text(`${plan.cycleType} Review Cycle: Editing is restricted to Y0 only. ${tab === "Y1" ? "Y1" : "Y2–Y4"} is shown read-only.`)
			.removeClass("hidden");
		return;
	}
	$notice.addClass("hidden");
}

function renderGrid() {
	if (!state.plan) return;
	syncTabNotice();
	renderWorkspaceGrid({
		plan: state.plan,
		categories: state.categories,
		actuals: state.actuals,
		tab: state.tab,
		editable: state.editable,
		editableYears: state.editableYears,
		expandedPayIds: state.expandedPayIds,
	});
}

async function loadPlan() {
	if (!state.allowed || !state.planId) return;
	try {
		const data = await getPlanDetail(state.planId);
		state.plan = data.plan;
		state.cycle = data.cycle;
		state.categories = data.categories;
		state.actuals = data.actuals || {};
		state.editable = data.editable;
		state.editableYears = data.editableYears || ["Y0"];
		state.previousApproved = data.previousApproved || null;
		setDirty(false);
		syncHeader();
		renderGrid();
	} catch (err) {
		$("#pe-grid-container").html(`<div class="p-8 text-center text-error font-semibold">${err.message}</div>`);
		showErrorMessage(err.message);
	}
}

async function handleSaveDraft() {
	if (!state.editable || !state.plan) return;
	const $btn = $("#pe-save-btn").prop("disabled", true);
	try {
		await savePlanDraft(state.plan.id, { lines: state.plan.lines });
		setDirty(false);
		showMessage("Draft saved successfully.", "success");
	} catch (err) {
		showErrorMessage(err.message);
	} finally {
		$btn.prop("disabled", !state.editable);
	}
}

function bindEvents() {
	bindImportModalEvents({
		onApply: (lines) => {
			state.plan.lines = lines;
			setDirty(true);
			renderGrid();
		},
	});
	bindSubmitModalEvents();

	// 3-Tab Horizon Switcher
	$(document).on("click", ".pe-tab-btn", function () {
		const nextTab = $(this).data("tab");
		if (nextTab === state.tab) return;
		state.tab = nextTab;
		$(".pe-tab-btn")
			.removeClass("border-primary text-primary font-bold")
			.addClass("border-transparent text-mute font-semibold");
		$(this)
			.removeClass("border-transparent text-mute font-semibold")
			.addClass("border-primary text-primary font-bold");
		renderGrid();
	});

	// Live Leaf Cell Input → Auto-Rollup
	$(document).on("input", ".pe-cell-input", function () {
		const $el = $(this);
		const catId = $el.data("cat-id");
		const horizon = $el.data("horizon");
		const month = Number($el.data("month"));
		const val = Math.max(0, Number($el.val()) || 0);
		const line = state.plan?.lines?.find((l) => l.categoryId === catId);
		if (!line) return;

		if (horizon === "Y0") line.y0[month - 1] = val;
		else if (horizon === "Y1") line.y1[month - 1] = val;
		else if (horizon === "Y2") line.y2 = val;
		else if (horizon === "Y3") line.y3 = val;
		else if (horizon === "Y4") line.y4 = val;

		setDirty(true);
		patchRollupDom({ categories: state.categories, plan: state.plan, tab: state.tab });
	});

	// Expand / Collapse Payment Plan sub-row
	$(document).on("click", ".pe-pay-toggle", function () {
		const catId = $(this).data("cat-id");
		if (state.expandedPayIds.has(catId)) state.expandedPayIds.delete(catId);
		else state.expandedPayIds.add(catId);
		renderGrid();
	});

	// Payment Offset Selector
	$(document).on("change", ".pe-offset-select", function () {
		const catId = $(this).data("cat-id");
		const offset = Number($(this).val());
		const line = state.plan?.lines?.find((l) => l.categoryId === catId);
		if (!line) return;
		line.paymentOffset = offset;
		line.paymentOverrides = null; // switching offset recalculates auto schedule
		setDirty(true);
		renderGrid();
	});

	// Payment Plan Manual Override Input
	$(document).on("input", ".pe-pay-input", function () {
		const $el = $(this);
		const catId = $el.data("cat-id");
		const payFy = Number($el.data("pay-fy"));
		const payM = Number($el.data("pay-m"));
		const amt = Math.max(0, Number($el.val()) || 0);
		const line = state.plan?.lines?.find((l) => l.categoryId === catId);
		if (!line) return;

		const current = effectivePaymentPlan(state.plan.fiscalYear, line.y0, line.paymentOffset, line.paymentOverrides);
		const map = new Map(current.map((r) => [`${r.fiscalYear}-${r.fiscalMonth}`, { fiscalYear: r.fiscalYear, fiscalMonth: r.fiscalMonth, amount: r.amount }]));
		if (amt > 0) map.set(`${payFy}-${payM}`, { fiscalYear: payFy, fiscalMonth: payM, amount: amt });
		else map.delete(`${payFy}-${payM}`);

		line.paymentOverrides = [...map.values()].sort((a, b) => a.fiscalYear - b.fiscalYear || a.fiscalMonth - b.fiscalMonth);
		setDirty(true);

		const payTotal = sum(line.paymentOverrides.map((r) => r.amount));
		const diff = payTotal - sum(line.y0);
		$(`[data-pay-total="${catId}"]`)
			.removeClass("text-error text-success")
			.addClass(diff !== 0 ? "text-error" : "text-success")
			.html(`${formatAmount(payTotal)}${diff !== 0 ? `<div class="text-xs font-normal">Diff: ${diff > 0 ? "+" : ""}${formatAmount(diff)}</div>` : ""}`);
	});

	// Reset Payment Plan to Auto
	$(document).on("click", ".pe-pay-reset-btn", function () {
		const catId = $(this).data("cat-id");
		const line = state.plan?.lines?.find((l) => l.categoryId === catId);
		if (!line) return;
		line.paymentOverrides = null;
		setDirty(true);
		renderGrid();
	});

	// Export / Import / Save / Submit Hook
	$(document).on("click", "#pe-export-btn", () => {
		if (state.plan) handleExportTemplate(state.plan.id);
	});
	$(document).on("click", "#pe-import-btn", () => {
		if (!state.editable || !state.plan) return;
		openImportModal({
			plan: state.plan,
			categories: state.categories,
			actuals: state.actuals,
			editableYears: state.editableYears,
		});
	});
	$(document).on("click", "#pe-save-btn", handleSaveDraft);

	// Phase 7: Open Pre-Submit Review Modal & Submit IEIBR_ Approval Form
	$(document).on("click", "#pe-submit-btn", () => {
		if (!state.editable || !state.plan) return;
		openSubmitModal({
			workspaceState: state,
			beforeSubmitSave: handleSaveDraft,
			onSubmitted: (res) => {
				state.editable = false;
				state.plan.status = res.status || "IN_REVIEW";
				state.plan.formKey = res.key;
				setDirty(false);
				syncHeader();
				renderGrid();
			},
		});
	});
}

$(async function () {
	state.planId = $("#pe-plan-id").val() || "";
	bindEvents();
	await initBudgetShell({
		onRoleChange: async ({ allowed }) => {
			state.allowed = allowed;
			await loadPlan();
		},
	});
});
