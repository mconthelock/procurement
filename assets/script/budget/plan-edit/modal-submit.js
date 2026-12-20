/**
 * Phase 7: Pre-Submit Review Modal controller for creating & submitting `IEBGP_` forms.
 */
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";
import { budgetUrl } from "../shell.js";
import { getCurrentUser } from "../utils/roleGuard.js";
import { formatTHB, varianceCell, formKeyText, formKeyPath } from "../utils/formatters.js";
import { buildIebgpPayload, buildPreSubmitReview } from "../forms/iebgpFormBuilder.js";
import { submitBudgetApprovalForm } from "../services/webassetFormAdapter.js";

let currentState = null;
let beforeSubmitSaveCb = null;
let onSubmittedCb = null;

const getDialog = () => document.getElementById("pe-submit-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

const ICON_BY_STATUS = {
	ok: { icon: "check_circle", cls: "text-success" },
	warning: { icon: "warning", cls: "text-warning" },
	error: { icon: "error", cls: "text-error" },
};

export function openSubmitModal({ workspaceState, beforeSubmitSave, onSubmitted }) {
	currentState = workspaceState;
	beforeSubmitSaveCb = beforeSubmitSave;
	onSubmittedCb = onSubmitted;

	const review = buildPreSubmitReview({
		plan: workspaceState.plan,
		categories: workspaceState.categories,
		previousApproved: workspaceState.previousApproved,
	});

	const checklistHtml = review.checklist
		.map((item) => {
			const meta = ICON_BY_STATUS[item.status] || ICON_BY_STATUS.ok;
			return `
				<div class="px-3 py-2.5 flex items-start gap-2.5 text-sm">
					<span class="material-symbols-outlined text-[20px] ${meta.cls} shrink-0 mt-0.5">${meta.icon}</span>
					<div>
						<div class="font-bold text-primary">${escapeHtml(item.label)}</div>
						<div class="text-xs text-mute">${escapeHtml(item.detail)}</div>
					</div>
				</div>`;
		})
		.join("");
	$("#pe-sub-checklist").html(checklistHtml);

	if (review.comparison) {
		const c = review.comparison;
		$("#pe-sub-prev-lbl").text(`Previous (${c.prevCycle})`);
		$("#pe-sub-prev-val").text(formatTHB(c.prevY0, { digit: 0 }));
		$("#pe-sub-curr-val").text(formatTHB(c.currY0, { digit: 0 }));
		$("#pe-sub-diff-val").html(varianceCell(c.diffY0, c.diffPct, { higherIsBad: true }));
		$("#pe-sub-diff-wrap").removeClass("hidden");
	} else {
		$("#pe-sub-diff-wrap").addClass("hidden");
	}

	$("#pe-sub-remarks").val(
		`${workspaceState.plan.cycleType} FY${workspaceState.plan.fiscalYear} budget submission for ${workspaceState.plan.costCenterId}`,
	);
	$("#pe-sub-files").val("");
	$("#pe-sub-confirm").prop("disabled", !review.canSubmit);

	getDialog()?.showModal();
}

export function bindSubmitModalEvents() {
	$(document)
		.off("click.peSubClose", "#pe-sub-close, #pe-sub-cancel")
		.on("click.peSubClose", "#pe-sub-close, #pe-sub-cancel", closeModal);

	$(document)
		.off("submit.peSubForm", "#pe-submit-form")
		.on("submit.peSubForm", "#pe-submit-form", async function (e) {
			e.preventDefault();
			if (!currentState?.plan) return;

			const $btn = $("#pe-sub-confirm").prop("disabled", true);
			try {
				if (currentState.dirty && beforeSubmitSaveCb) {
					await beforeSubmitSaveCb();
				}

				const fileInput = document.getElementById("pe-sub-files");
				const attachments = Array.from(fileInput?.files || []).map((f) => ({
					name: f.name,
					size: f.size,
					type: f.type,
				}));

				const iebgpPayload = buildIebgpPayload({
					plan: currentState.plan,
					categories: currentState.categories,
					remarks: $("#pe-sub-remarks").val() || "",
					attachments,
				});

				const res = await submitBudgetApprovalForm({
					iebgpPayload,
					user: getCurrentUser(),
				});

				closeModal();
				onSubmittedCb?.(res);
				showMessage(`Submitted IEBGP_ Form ${formKeyText(res.key)} (IN_REVIEW).`, "success");
				window.location.href = budgetUrl(formKeyPath(res.key));
			} catch (err) {
				showErrorMessage(err.message);
				$btn.prop("disabled", false);
			}
		});
}
