import "@amec/webasset/css/dataTable.min.css";
import { showLoader } from "@amec/webasset/preloader";
import { showMessage } from "@amec/webasset/utils";
import {
	loadVendorList,
	applyListFilters,
	setListActiveTab,
	resetListFilters,
	openGeneralDrawer,
	closeGeneralDrawer,
} from "./list-table.js";

$(document).on("click", ".vendor-list-tab", function () {
	setListActiveTab($(this));
});

$(document).on(
	"input change",
	"#listSearchInput, #listCategoryFilter, #listCountryFilter",
	() => {
		applyListFilters();
	},
);

$(document).on("click", "#listFilterReset", () => {
	resetListFilters();
});

$(document).on("click", ".btn-view-general", function () {
	openGeneralDrawer($(this).data("code"));
});

$(document).on(
	"click",
	"#closeGeneralDrawerBtn, #closeGeneralDrawerFooterBtn, #generalDrawerBackdrop",
	() => {
		closeGeneralDrawer();
	},
);

$(document).on("keydown", (e) => {
	if (e.key === "Escape" && !$("#vendorGeneralDrawer").hasClass("hidden")) {
		closeGeneralDrawer();
	}
});

$(document).ready(async () => {
	try {
		await showLoader();
		await loadVendorList();
	} catch (error) {
		console.error(error);
		await showMessage(error.message || "Error loading vendor list");
	} finally {
		await showLoader({ show: false });
	}
});
