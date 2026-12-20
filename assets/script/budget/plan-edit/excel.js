/**
 * Excel Template Export & Import Validation Modal for 5-Year Budget Workspace.
 * Uses `exceljs` + `exportExcel` (`@amec/webasset/excel`) and `budgetApi.exportPlanExcel` / `importPlanExcel`.
 */
import ExcelJS from "exceljs";
import { exportExcel } from "@amec/webasset/excel";
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml } from "../../utils.js";
import { exportPlanExcel, importPlanExcel } from "../services/budgetApi.js";
import { FISCAL_MONTHS } from "../utils/fiscalCalendar.js";
import { flattenTreeOrder, validateImportedRows } from "./rollup.js";

let pendingValidatedLines = null;
let importCtx = null;

const getDialog = () => document.getElementById("pe-import-modal");
const closeModal = () => {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
};

/**
 * Export 5-Year Budget Template (.xlsx) with sheets: Y0_Monthly, Y1_Monthly, Y2_Y4_Annual.
 */
export async function handleExportTemplate(planId) {
	try {
		const data = await exportPlanExcel(planId);
		const { plan, categories } = data;
		const flat = flattenTreeOrder(categories);
		const lineMap = new Map((plan.lines || []).map((l) => [l.categoryId, l]));

		const wb = new ExcelJS.Workbook();
		const sY0 = wb.addWorksheet("Y0_Monthly");
		const sY1 = wb.addWorksheet("Y1_Monthly");
		const sY24 = wb.addWorksheet("Y2_Y4_Annual");

		const headerStyle = {
			font: { bold: true, color: { argb: "FFFFFFFF" } },
			fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF000000" } },
		};

		sY0.addRow(["Code", "Category", "NodeType", "PaymentOffset", ...FISCAL_MONTHS.map((m, i) => `M${i + 1}_${m}`)]);
		sY1.addRow(["Code", "Category", "NodeType", "RefTotal_Y2", ...FISCAL_MONTHS.map((m, i) => `M${i + 1}_${m}`)]);
		sY24.addRow(["Code", "Category", "NodeType", `Y2_FY${plan.fiscalYear + 2}`, `Y3_FY${plan.fiscalYear + 3}`, `Y4_FY${plan.fiscalYear + 4}`]);

		[sY0, sY1, sY24].forEach((ws) => {
			ws.getRow(1).eachCell((cell) => Object.assign(cell, headerStyle));
			ws.getColumn(1).width = 16;
			ws.getColumn(2).width = 32;
		});

		flat.forEach((cat) => {
			const line = lineMap.get(cat.id);
			const nodeType = cat.isLeaf && line ? "LEAF" : "PARENT";
			if (nodeType === "LEAF") {
				sY0.addRow([cat.code, cat.name, nodeType, line.paymentOffset ?? 1, ...line.y0]);
				sY1.addRow([cat.code, cat.name, nodeType, line.y1RefTotal ?? "", ...line.y1]);
				sY24.addRow([cat.code, cat.name, nodeType, line.y2, line.y3, line.y4]);
			} else {
				sY0.addRow([cat.code, cat.name, nodeType, "", ...Array(12).fill("")]);
				sY1.addRow([cat.code, cat.name, nodeType, "", ...Array(12).fill("")]);
				sY24.addRow([cat.code, cat.name, nodeType, "", "", ""]);
			}
		});

		await exportExcel(wb, `${plan.id}_Template`);
		showMessage(`Exported ${plan.id}_Template.xlsx`, "success");
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function parseWorkbook(file) {
	const buf = await file.arrayBuffer();
	const wb = new ExcelJS.Workbook();
	await wb.xlsx.load(buf);

	const sY0 = wb.getWorksheet("Y0_Monthly") || wb.worksheets[0];
	const sY1 = wb.getWorksheet("Y1_Monthly");
	const sY24 = wb.getWorksheet("Y2_Y4_Annual");

	if (!sY0) throw new Error("Worksheet Y0_Monthly not found in uploaded file.");

	const rowMap = new Map();
	const cellVal = (row, col) => {
		const v = row.getCell(col).value;
		return v && typeof v === "object" && "result" in v ? v.result : v;
	};

	sY0.eachRow((row, rowNumber) => {
		if (rowNumber === 1) return;
		const code = String(cellVal(row, 1) || "").trim();
		const nodeType = String(cellVal(row, 3) || "").trim().toUpperCase();
		if (!code) return;
		const y0 = Array.from({ length: 12 }, (_, i) => cellVal(row, 5 + i));
		const hasAnyY0 = y0.some((v) => v !== null && v !== undefined && v !== "");
		// Skip untouched parent rows; keep parent rows if user tried to enter values so validator flags them
		if (nodeType === "PARENT" && !hasAnyY0) return;
		rowMap.set(code, {
			rowNum: rowNumber,
			categoryCode: code,
			paymentOffset: cellVal(row, 4),
			y0,
			y1: Array(12).fill(0),
			y2: 0,
			y3: 0,
			y4: 0,
		});
	});

	if (sY1) {
		sY1.eachRow((row, rowNumber) => {
			if (rowNumber === 1) return;
			const code = String(cellVal(row, 1) || "").trim();
			const entry = rowMap.get(code);
			if (entry) entry.y1 = Array.from({ length: 12 }, (_, i) => cellVal(row, 5 + i));
		});
	}

	if (sY24) {
		sY24.eachRow((row, rowNumber) => {
			if (rowNumber === 1) return;
			const code = String(cellVal(row, 1) || "").trim();
			const entry = rowMap.get(code);
			if (entry) {
				entry.y2 = cellVal(row, 4);
				entry.y3 = cellVal(row, 5);
				entry.y4 = cellVal(row, 6);
			}
		});
	}

	return [...rowMap.values()];
}

export function openImportModal(ctx) {
	importCtx = ctx;
	pendingValidatedLines = null;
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

			pendingValidatedLines = null;
			$("#pe-imp-apply").prop("disabled", true);
			try {
				const parsed = await parseWorkbook(file);
				const clientReport = validateImportedRows(parsed, importCtx);

				// Also validate via API facade if client-side passes
				let finalReport = clientReport;
				if (clientReport.valid) {
					const apiReport = await importPlanExcel(importCtx.plan.id, { lines: clientReport.lines });
					if (!apiReport.valid) {
						finalReport = {
							valid: false,
							errors: apiReport.errors.map((e) => ({ row: e.row, category: e.categoryId, message: e.message })),
							lines: apiReport.lines,
						};
					}
				}

				$("#pe-imp-summary").removeClass("hidden");
				$("#pe-imp-counts").text(`Parsed ${parsed.length} row(s) • ${finalReport.errors.length} error(s)`);

				if (finalReport.valid) {
					pendingValidatedLines = finalReport.lines;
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
						finalReport.errors
							.map(
								(e) => `<tr>
									<td>${escapeHtml(String(e.row ?? "-"))}</td>
									<td>${escapeHtml(String(e.category ?? "-"))}</td>
									<td class="text-error">${escapeHtml(e.message)}</td>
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
		.on("click.peImpApply", "#pe-imp-apply", () => {
			if (!pendingValidatedLines) return;
			onApply?.(pendingValidatedLines);
			closeModal();
			showMessage("Imported rows applied to workspace. Click Save Draft to persist.", "success");
		});
}
