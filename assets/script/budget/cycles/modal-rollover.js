/**
 * Trigger OB Annual Roll-over Preview & Confirmation Modal.
 * Resolves the target OPEN OB cycle and invokes `POST /budget/cycles/:id/rollover`.
 */
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";
import { triggerRollover } from "../services/budgetApi.js";
import { fiscalYearLabel } from "../utils/fiscalCalendar.js";

let onRolledCb = null;
let allCycles = [];
let targetCycle = null;

const getDialog = () => document.getElementById("cyc-rollover-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

const ROLLOVER_RULES = [
	{ to: "Y0 (Monthly)", from: "Previous OB Y1 (Monthly)" },
	{ to: "Y1 (Ref Total Only)", from: "Previous OB Y2 (Annual → Reference)" },
	{ to: "Y2 (Annual)", from: "Previous OB Y3 (Annual)" },
	{ to: "Y3 (Annual)", from: "Previous OB Y4 (Annual)" },
	{ to: "Y4 (Annual)", from: "Reset to 0 THB" },
];

function loadPreview(fy) {
	targetCycle = null;
	$("#ro-preview-error").addClass("hidden").text("");
	$("#ro-preview-body").addClass("hidden");
	$("#ro-confirm-btn").prop("disabled", true);

	const target = allCycles.find((c) => c.fiscalYear === fy && c.cycleType === "OB");
	const source = allCycles.find((c) => c.fiscalYear === fy - 1 && c.cycleType === "OB");

	if (!target) {
		$("#ro-source-info").text("");
		$("#ro-preview-error")
			.text(`No OB cycle found for FY${fy}. Please create and open an OB cycle for FY${fy} first.`)
			.removeClass("hidden");
		return;
	}
	if (target.status !== "OPEN") {
		$("#ro-source-info").text("");
		$("#ro-preview-error")
			.text(`Target OB cycle FY${fy} must be OPEN to execute roll-over (current status: ${target.status}).`)
			.removeClass("hidden");
		return;
	}
	if (!source) {
		$("#ro-source-info").text("");
		$("#ro-preview-error")
			.text(`Previous OB cycle for FY${fy - 1} not found.`)
			.removeClass("hidden");
		return;
	}

	targetCycle = target;
	$("#ro-source-info").text(`Source: OB ${fiscalYearLabel(source.fiscalYear)} → Target: OB ${fiscalYearLabel(target.fiscalYear)}`);
	$("#ro-plan-count").text(`Cycle #${source.id} → #${target.id}`);

	const rows = ROLLOVER_RULES.map(
		(m) => `
			<tr class="hover:bg-base-200/60">
				<td class="font-mono font-bold text-primary">${escapeHtml(m.to)}</td>
				<td class="font-mono text-secondary">${escapeHtml(m.from)}</td>
				<td class="text-right font-mono text-mute">Auto-copy on execute</td>
			</tr>`,
	).join("");

	$("#ro-mapping-tbody").html(rows);
	$("#ro-preview-body").removeClass("hidden");
	$("#ro-confirm-btn").prop("disabled", false);
}

export async function openRolloverModal({ defaultFy = 2027, cycles = [], onRolled } = {}) {
	onRolledCb = onRolled;
	allCycles = cycles;
	$("#ro-target-fy").val(defaultFy);
	getDialog()?.showModal();
	loadPreview(defaultFy);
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
			if (!targetCycle) return;
			const fy = targetCycle.fiscalYear;
			const ok = await showConfirm({
				title: `Execute OB Roll-over for FY${fy}?`,
				message: `This will generate OB plans for FY${fy} from approved OB FY${fy - 1} plans.`,
				acceptText: "Execute Roll-over",
				cancelText: "Cancel",
			});
			if (!ok) return;

			const $btn = $("#ro-confirm-btn").prop("disabled", true);
			try {
				const res = await triggerRollover(targetCycle.id);
				closeModal();
				showMessage(`Rolled over ${res.planCount} OB plan(s) (${res.linesCreated} lines) for FY${res.fiscalYear}.`, "success");
				await onRolledCb?.();
			} catch (err) {
				showErrorMessage(err.message);
			} finally {
				$btn.prop("disabled", false);
			}
		});
}
