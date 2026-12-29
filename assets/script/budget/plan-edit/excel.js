/**
 * Excel Template Export & Import Validation Modal for 5-Year Budget Workspace.
 * Connects directly to NestJS Excel endpoints:
 * - `GET /budget/plans/:id/excel-template`
 * - `POST /budget/plans/:id/excel-import/validate`
 * - `POST /budget/plans/:id/excel-import`
 */
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";
import { exportPlanExcel, validatePlanExcel, importPlanExcel } from "../services/budgetApi.js";

let pendingFile = null;
let importCtx = null;

const getDialog = () => document.getElementById("pe-import-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

/**
 * Download 5-Year Budget Template (.xlsx) directly from backend.
 */
export async function handleExportTemplate(planId) {
	try {
		const { blob, filename } = await exportPlanExcel(planId);
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = filename || `Budget_Plan_${planId}_Template.xlsx`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
		showMessage(`Exported ${a.download}`, "success");
	} catch (err) {
		showErrorMessage(err.message);
	}
}

export function openImportModal(ctx) {
	importCtx = ctx;
	pendingFile = null;
	$("#pe-imp-file").val("");
	$("#pe-imp-summary").addClass("hidden");
	$("#pe-imp-errors-wrap").addClass("hidden");
	$("#pe-imp-apply").prop("disabled", true);
	getDialog()?.showModal();
}

export function bindImportModalEvents({ onApply }) {
	$(document)
		.off("click.peImpClose", "#pe-imp-close, #pe-imp-cancel")
		.on("click.peImpClose", "#pe-imp-close, #pe-imp-cancel", closeModal);

	$(document)
		.off("change.peImpFile", "#pe-imp-file")
		.on("change.peImpFile", "#pe-imp-file", async function () {
			const file = this.files?.[0];
			if (!file || !importCtx) return;

			pendingFile = null;
			$("#pe-imp-apply").prop("disabled", true);
			try {
				const report = await validatePlanExcel(importCtx.plan.id, file);
				const errors = Array.isArray(report?.errors) ? report.errors : [];
				const rowCount = report?.totalRows ?? report?.validRowCount ?? 0;
				const isValid = Boolean(report?.isValid ?? report?.valid ?? errors.length === 0);

				$("#pe-imp-summary").removeClass("hidden");
				$("#pe-imp-counts").text(`Validated ${rowCount} row(s) • ${errors.length} error(s)`);

				if (isValid) {
					pendingFile = file;
					$("#pe-imp-status-badge")
						.removeClass("badge-error")
						.addClass("badge-success")
						.text("VALIDATION PASSED");
					$("#pe-imp-errors-wrap").addClass("hidden");
					$("#pe-imp-apply").prop("disabled", false);
				} else {
					$("#pe-imp-status-badge")
						.removeClass("badge-success")
						.addClass("badge-error")
						.text("VALIDATION FAILED");
					$("#pe-imp-errors-tbody").html(
						errors
							.map(
								(e) => `<tr>
									<td>${escapeHtml(String(e.row ?? e.rowNumber ?? "-"))}</td>
									<td>${escapeHtml(String(e.categoryCode ?? e.category ?? e.field ?? "-"))}</td>
									<td class="text-error">${escapeHtml(e.message || String(e))}</td>
								</tr>`,
							)
							.join(""),
					);
					$("#pe-imp-errors-wrap").removeClass("hidden");
				}
			} catch (err) {
				showErrorMessage(err.message);
			}
		});

	$(document)
		.off("click.peImpApply", "#pe-imp-apply")
		.on("click.peImpApply", "#pe-imp-apply", async () => {
			if (!pendingFile || !importCtx) return;
			const $btn = $("#pe-imp-apply").prop("disabled", true);
			try {
				const res = await importPlanExcel(importCtx.plan.id, pendingFile);
				closeModal();
				showMessage(
					`Imported ${res?.linesSaved ?? 0} line(s) across ${res?.importedCategories ?? 0} category(ies).`,
					"success",
				);
				await onApply?.(res);
			} catch (err) {
				showErrorMessage(err.message);
				$btn.prop("disabled", false);
			}
		});
}
