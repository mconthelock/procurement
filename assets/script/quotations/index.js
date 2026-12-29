import $ from "jquery";
import { setDatePicker } from "@amec/webasset/flatpickr";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { getQuotations, deleteQuotation } from "./data.js";
import { extractApiError, initVendorSelect2 } from "./shared.js";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { scopeOf, applyPagePolicy } from "../service/permission.js";
import { quotationsTable } from "./table.js";

const state = {
	currentUserEmpno: "",
	currentUserDept: "",
};

function collectFilters() {
	const filters = {
		keyword: ($("#qt-filter-keyword").val() || "").trim(),
		VENDOR_CODE: $("#qt-filter-vendor").val() || "",
		STATUS: $("#qt-filter-status").val() || "",
		VALID_FROM: ($("#qt-filter-valid-from").val() || "").trim(),
		VALID_TO: ($("#qt-filter-valid-to").val() || "").trim(),
	};
	if (scopeOf("quotation:read") !== "ALL" && state.currentUserDept) {
		filters.DEPT_CODE = state.currentUserDept;
	}
	return filters;
}

async function loadQuotations(populateVendors = false) {
	showLoader({ show: true });
	try {
		const rows = await getQuotations(collectFilters());
		const list = Array.isArray(rows) ? rows : [];

		if (populateVendors) {
			const vendors = list.map((q) => ({
				code: q.VENDOR_CODE,
				name: q.VENDOR_NAME,
			}));
			await initVendorSelect2({
				selector: "#qt-filter-vendor",
				vendors,
				placeholder: "All Vendors",
			});
		}

		await quotationsTable.render(list, {
			currentUserEmpno: state.currentUserEmpno,
		});
		applyPagePolicy();
	} catch (error) {
		showErrorMessage(extractApiError(error, "Failed to load quotations"));
	} finally {
		showLoader({ show: false });
	}
}

function bindEvents() {
	$(document)
		.off("click.qt-page", "#btn-refresh-quotations, #btn-qt-apply-filters")
		.on("click.qt-page", "#btn-refresh-quotations, #btn-qt-apply-filters", () =>
			loadQuotations(false),
		);

	$(document)
		.off("keydown.qt-page", "#qt-filter-keyword")
		.on("keydown.qt-page", "#qt-filter-keyword", function (e) {
			if (e.key === "Enter") {
				e.preventDefault();
				loadQuotations(false);
			}
		});

	$(document)
		.off("click.qt-page", "#btn-qt-reset-filters")
		.on("click.qt-page", "#btn-qt-reset-filters", () => {
			$("#qt-filter-keyword").val("");
			syncSelect2Value("#qt-filter-vendor", "");
			syncSelect2Value("#qt-filter-status", "");
			$("#qt-filter-valid-from").val("");
			$("#qt-filter-valid-to").val("");
			loadQuotations(false);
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

	setDatePicker({
		element: "#qt-filter-valid-from",
		dateFormat: "Y-m-d",
	});
	setDatePicker({
		element: "#qt-filter-valid-to",
		dateFormat: "Y-m-d",
	});

	quotationsTable.init({
		onDelete: async (id, no) => {
			const confirmed = await showConfirm({
				title: "Delete Draft Quotation?",
				text: `Delete quotation "${no}"? This action cannot be undone.`,
			});
			if (!confirmed?.isConfirmed && confirmed !== true) return;

			showLoader({ show: true });
			try {
				await deleteQuotation(id, state.currentUserEmpno);
				showMessage("Quotation deleted", "success");
				await loadQuotations(false);
			} catch (error) {
				showErrorMessage(
					extractApiError(error, "Failed to delete quotation"),
				);
			} finally {
				showLoader({ show: false });
			}
		},
	});

	await initSelect2("#qt-filter-status");
	bindEvents();
	await loadQuotations(true);
});
