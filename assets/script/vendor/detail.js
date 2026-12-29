import { showLoader } from "@amec/webasset/preloader";
import { showMessage } from "@amec/webasset/utils";
import {
	getVendors,
	getVendorDetail,
	getVendorHistory,
	getVendorEvaluation,
	can,
	applyPagePolicy,
} from "../service/index.js";
import {
	normalizeArray,
	toggleTabButtons,
	isIndirectVendor,
} from "./shared.js";
import {
	getCurrentVendor,
	renderVendorDetail,
	renderEvaluation,
	exportVendorProfileCsv,
} from "./detail-render.js";
import {
	initHistoryFilters,
	applyHistoryFilters,
	resetHistoryFilters,
	hydrateRevisions,
	openDiffDrawerByUid,
	toggleDiffChangedOnly,
	closeDiffDrawer,
	isDiffDrawerOpen,
	exportVendorHistoryCsv,
} from "./detail-history.js";
import {
	openGroupDrawer,
	closeGroupDrawer,
	saveGroupMeta,
	linkCodeToGroup,
	setGroupPrimaryCode,
	unlinkGroupCode,
} from "./detail-group.js";

$(document).on("click", ".vendor-detail-tab", function () {
	const $tab = $(this);
	const targetId = $tab.data("tab");
	if (targetId === "tab-financial" && !can("vendor:read_full")) {
		return;
	}
	toggleTabButtons(".vendor-detail-tab", $tab);

	$(".vendor-detail-panel").each(function () {
		const $panel = $(this);
		const show = $panel.attr("id") === targetId;
		$panel.toggleClass("block!", show).toggleClass("hidden!", !show);
	});
});

$(document).on(
	"input change",
	"#historySearchInput, #historyModeFilter, #historyStatusFilter",
	applyHistoryFilters,
);

$(document).on("click", "#historyFilterReset", resetHistoryFilters);

$(document).on(
	"click",
	".btn-view-diff, #btn-inspect-pending-form",
	function () {
		openDiffDrawerByUid($(this).data("rev-index"));
	},
);

$(document).on("change", "#toggleChangedOnly", function () {
	toggleDiffChangedOnly($(this).is(":checked"));
});

$(document).on(
	"click",
	"#closeDiffDrawerBtn, #closeDiffDrawerFooterBtn, #diffDrawerBackdrop",
	closeDiffDrawer,
);

$(document).on("keydown", (e) => {
	if (e.key === "Escape") {
		if (isDiffDrawerOpen()) closeDiffDrawer();
		if (!$("#vendorGroupDrawer").hasClass("hidden")) closeGroupDrawer();
	}
});

$(document).on(
	"click",
	"#btn-open-group-manager, .btn-open-group-from-scm",
	() => openGroupDrawer(getCurrentVendor()),
);

$(document).on(
	"click",
	"#closeGroupDrawerBtn, #closeGroupDrawerFooterBtn, #groupDrawerBackdrop",
	closeGroupDrawer,
);

$(document).on("click", "#btn-save-group-meta", () =>
	saveGroupMeta(getCurrentVendor(), renderVendorDetail),
);

$(document).on(
	"click",
	".btn-quick-link-code, #btn-link-manual-code",
	function () {
		const isManual = $(this).is("#btn-link-manual-code");
		const targetCode = isManual
			? ($("#input-manual-vnd-code").val() || "").toString().trim()
			: String($(this).data("code") || "").trim();
		return linkCodeToGroup({
			isManual,
			targetCode,
			currentVendor: getCurrentVendor(),
			onDetailUpdated: renderVendorDetail,
		});
	},
);

$(document).on("click", ".btn-set-primary", function () {
	return setGroupPrimaryCode(
		String($(this).data("code") || ""),
		getCurrentVendor(),
		renderVendorDetail,
	);
});

$(document).on("click", ".btn-unlink-code", function () {
	return unlinkGroupCode(
		String($(this).data("code") || ""),
		getCurrentVendor(),
		renderVendorDetail,
	);
});

$(document).on("click", "#btn-export-profile", exportVendorProfileCsv);
$(document).on("click", "#btn-export-history", exportVendorHistoryCsv);

$(document).ready(async () => {
	try {
		await showLoader();
		await window.appReady;
		await initHistoryFilters();

		const vendorId =
			$("#vnd-id").val() || window.location.pathname.split("/").pop();

		let vendorData = null;
		try {
			const detailRes = await getVendorDetail(vendorId);
			vendorData = detailRes?.data || detailRes || null;
		} catch {
			const allVendors = normalizeArray(await getVendors());
			vendorData = allVendors.find(
				(vendor) =>
					vendor.VND_ID == vendorId || vendor.VND_CODE == vendorId,
			);
		}

		if (!vendorData) {
			await showMessage(`Vendor record (${vendorId}) not found.`);
			return;
		}

		// Guard direct URL access: users without vendor:read_full can only inspect Indirect
		if (!can("vendor:read_full") && !isIndirectVendor(vendorData)) {
			await showMessage(
				"You do not have permission to view this vendor type.",
				"warning",
			);
			window.location.href = `${$("#app-env").val() || process.env.APP_ENV || ""}/vendors`;
			return;
		}

		renderVendorDetail(vendorData);
		applyPagePolicy();

		const resolvedCode = vendorData.VND_CODE || vendorData.VND_ID;
		const [historyRes, evaRes] = await Promise.allSettled([
			getVendorHistory(resolvedCode),
			getVendorEvaluation(resolvedCode),
		]);

		const historyList =
			historyRes.status === "fulfilled"
				? normalizeArray(historyRes.value)
				: vendorData.REVISIONS || [];
		hydrateRevisions(historyList, vendorData);

		const evaData =
			evaRes.status === "fulfilled"
				? evaRes.value?.data || evaRes.value
				: vendorData.EVALUATION || null;
		if (evaData) renderEvaluation(evaData);
	} catch (error) {
		console.error(error);
		await showMessage(error.message || "Error loading vendor details");
	} finally {
		await showLoader({ show: false });
	}
});
