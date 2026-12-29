/**
 * Open / Close / Configure Budget Cycle Modal (`@amec/webasset/flatpickr`).
 */
import { setDatePicker } from "@amec/webasset/flatpickr";
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { saveCycle } from "../services/budgetApi.js";
import { initSelect2 } from "../../select2.js";

let onSavedCb = null;
let editingCycleId = null;
let pickersInitialized = false;

const getDialog = () => document.getElementById("cyc-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

function syncCycleTypeUi() {
	const isOb = $("#cyc-f-type").val() === "OB";
	$("#cyc-f-lock-wrap").toggleClass("hidden", isOb);
	$("#cyc-f-ob-note").toggleClass("hidden", !isOb);
}

function ensureDatePickers() {
	if (pickersInitialized) return;
	setDatePicker({ element: "#cyc-f-start", dateFormat: "Y-m-d" });
	setDatePicker({ element: "#cyc-f-end", dateFormat: "Y-m-d" });
	pickersInitialized = true;
}

export async function openCycleModal({ cycle = null, defaultFy = 2026, onSaved } = {}) {
	onSavedCb = onSaved;
	editingCycleId = cycle?.id ?? null;
	ensureDatePickers();

	const isEdit = Boolean(cycle);
	$("#cyc-modal-title").text(isEdit ? `Configure ${cycle.cycleType} · FY${cycle.fiscalYear}` : "Open / Configure Budget Cycle");
	$("#cyc-f-fy").val(isEdit ? cycle.fiscalYear : defaultFy).prop("disabled", isEdit);
	$("#cyc-f-type").val(isEdit ? cycle.cycleType : "OB").prop("disabled", isEdit);
	$("#cyc-f-status").val(isEdit ? cycle.status : "OPEN");
	$("#cyc-f-lock-month").val(isEdit && cycle.lockedUntilMonth ? String(cycle.lockedUntilMonth) : "3");
	$("#cyc-f-start").val(isEdit ? cycle.windowStart || "" : "");
	$("#cyc-f-end").val(isEdit ? cycle.windowEnd || "" : "");

	syncCycleTypeUi();
	getDialog()?.showModal();
	await initSelect2("#cyc-f-type, #cyc-f-status, #cyc-f-lock-month");
}

export function bindCycleModalEvents() {
	$(document)
		.off("click.cycModalClose", "#cyc-modal-close, #cyc-modal-cancel")
		.on("click.cycModalClose", "#cyc-modal-close, #cyc-modal-cancel", closeModal);

	$(document)
		.off("change.cycType", "#cyc-f-type")
		.on("change.cycType", "#cyc-f-type", syncCycleTypeUi);

	$(document)
		.off("submit.cycForm", "#cyc-form")
		.on("submit.cycForm", "#cyc-form", async function (e) {
			e.preventDefault();
			const fiscalYear = Number($("#cyc-f-fy").val());
			const cycleType = $("#cyc-f-type").val();
			const status = $("#cyc-f-status").val();
			const lockedUntilMonth = cycleType === "OB" ? 0 : Number($("#cyc-f-lock-month").val());
			const windowStart = $("#cyc-f-start").val()?.trim() || null;
			const windowEnd = $("#cyc-f-end").val()?.trim() || null;

			if (!fiscalYear) {
				showMessage("Please enter a valid Fiscal Year.", "warning");
				return;
			}

			const $btn = $("#cyc-modal-submit").prop("disabled", true);
			try {
				await saveCycle({
					...(editingCycleId ? { id: editingCycleId } : {}),
					fiscalYear,
					cycleType,
					status,
					lockedUntilMonth,
					windowStart,
					windowEnd,
				});
				closeModal();
				showMessage(`Saved cycle ${cycleType} FY${fiscalYear} (${status}).`, "success");
				await onSavedCb?.();
			} catch (err) {
				showErrorMessage(err.message);
			} finally {
				$btn.prop("disabled", false);
			}
		});
}
