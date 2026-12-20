/**
 * Trigger OB Annual Roll-over Preview & Confirmation Modal.
 */
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";
import { triggerRollover } from "../services/budgetApi.js";
import { fiscalYearLabel } from "../utils/fiscalCalendar.js";
import { formatTHB } from "../utils/formatters.js";

let onRolledCb = null;
let currentPreviewFy = null;

const getDialog = () => document.getElementById("cyc-rollover-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

async function loadPreview(fy) {
	currentPreviewFy = null;
	$("#ro-preview-error").addClass("hidden").text("");
	$("#ro-preview-body").addClass("hidden");
	$("#ro-confirm-btn").prop("disabled", true);
	$("#ro-source-info").text("Loading preview...");

	try {
		const data = await triggerRollover(fy, { preview: true });
		currentPreviewFy = fy;
		$("#ro-source-info").text(`Source: Approved OB ${fiscalYearLabel(data.sourceFiscalYear)}`);
		$("#ro-plan-count").text(`${data.planCount} Cost Center Plan(s)`);

		const rows = (data.mapping || [])
			.map(
				(m) => `
				<tr class="hover:bg-base-200/60">
					<td class="font-mono font-bold text-primary">${escapeHtml(m.to)}</td>
					<td class="font-mono text-secondary">${escapeHtml(m.from)}</td>
					<td class="text-right font-mono font-semibold">${formatTHB(m.amount, { digit: 0 })}</td>
				</tr>`,
			)
			.join("");

		$("#ro-mapping-tbody").html(rows);
		$("#ro-preview-body").removeClass("hidden");
		$("#ro-confirm-btn").prop("disabled", false);
	} catch (err) {
		$("#ro-source-info").text("");
		$("#ro-preview-error").text(err.message).removeClass("hidden");
	}
}

export async function openRolloverModal({ defaultFy = 2027, onRolled } = {}) {
	onRolledCb = onRolled;
	$("#ro-target-fy").val(defaultFy);
	getDialog()?.showModal();
	await loadPreview(defaultFy);
}

export function bindRolloverModalEvents() {
	$(document)
		.off("click.roClose", "#ro-modal-close, #ro-modal-cancel")
		.on("click.roClose", "#ro-modal-close, #ro-modal-cancel", closeModal);

	$(document)
		.off("click.roPreview", "#ro-preview-btn")
		.on("click.roPreview", "#ro-preview-btn", () => {
			const fy = Number($("#ro-target-fy").val());
			if (fy) loadPreview(fy);
		});

	$(document)
		.off("click.roConfirm", "#ro-confirm-btn")
		.on("click.roConfirm", "#ro-confirm-btn", async () => {
			if (!currentPreviewFy) return;
			const ok = await showConfirm({
				title: `Execute OB Roll-over for FY${currentPreviewFy}?`,
				message: `This will generate Draft OB plans for FY${currentPreviewFy} from approved OB FY${currentPreviewFy - 1} plans.`,
				acceptText: "Execute Roll-over",
				cancelText: "Cancel",
			});
			if (!ok) return;

			const $btn = $("#ro-confirm-btn").prop("disabled", true);
			try {
				const res = await triggerRollover(currentPreviewFy, { preview: false });
				closeModal();
				showMessage(`Rolled over ${res.planCount} OB draft plan(s) for FY${res.fiscalYear}.`, "success");
				await onRolledCb?.();
			} catch (err) {
				showErrorMessage(err.message);
			} finally {
				$btn.prop("disabled", false);
			}
		});
}
