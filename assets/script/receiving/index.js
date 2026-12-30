import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { setDatePicker, clearDatefpk } from "@amec/webasset/flatpickr";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { initSelect2, syncSelect2Value } from "../select2.js";
import { can, scopeOf, applyPagePolicy } from "../service/permission.js";
import {
	searchReceivings,
	getReceivingKpis,
	getReceivingDetail,
	syncAs400Receivings,
} from "../service/receiving.js";
import { getPurchaseOrderClaims } from "../service/orders.js";
import { formatDateTime } from "./data.js";
import { renderReceivingTable } from "./table.js";
import {
	openReceivingDetailModal,
	closeReceivingDetailModal,
} from "./modal.js";

const userCtx = {
	empno: "",
	deptCode: "",
};

let searchDebounceTimer = null;

function getEffectiveDeptFilter() {
	const readScope = scopeOf("receiving:read");
	if (readScope && readScope !== "ALL" && userCtx.deptCode) {
		return userCtx.deptCode;
	}
	return "";
}

function buildFilterPayload() {
	const payload = {
		keyword: ($("#rcv-search").val() || "").trim() || undefined,
		dateFrom: ($("#rcv-date-from").val() || "").trim() || undefined,
		dateTo: ($("#rcv-date-to").val() || "").trim() || undefined,
		sourceSystem: $("#rcv-source-filter").val() || undefined,
		warehouseCode: $("#rcv-warehouse-filter").val() || undefined,
		handoverStatus: $("#rcv-handover-filter").val() || undefined,
		poStatus: $("#rcv-postatus-filter").val() || undefined,
		limit: 500,
	};

	const deptCode = getEffectiveDeptFilter();
	if (deptCode) {
		payload.deptCode = deptCode;
	}
	return payload;
}

function populateWarehouseFilter(rows = []) {
	const $wh = $("#rcv-warehouse-filter");
	const currentVal = $wh.val();
	const existingOptions = new Set(
		$wh
			.find("option")
			.map((_, el) => $(el).val())
			.get(),
	);

	let added = false;
	rows.forEach((r) => {
		if (r.WAREHOUSE_CODE && !existingOptions.has(r.WAREHOUSE_CODE)) {
			existingOptions.add(r.WAREHOUSE_CODE);
			$wh.append(
				`<option value="${r.WAREHOUSE_CODE}">${r.WAREHOUSE_CODE}</option>`,
			);
			added = true;
		}
	});

	if (added) {
		initSelect2("#rcv-warehouse-filter").then(() => {
			if (currentVal) syncSelect2Value("#rcv-warehouse-filter", currentVal);
		});
	}
}

function renderKpis(kpiData = {}) {
	const pad2 = (n) => String(Number(n || 0)).padStart(2, "0");
	$("#kpi-rcv-today").text(pad2(kpiData.arrivedToday));
	$("#kpi-rcv-month").text(Number(kpiData.arrivedThisMonth || 0).toLocaleString("en-US"));
	$("#kpi-rcv-ready").text(pad2(kpiData.readyForWithdrawal));
	$("#kpi-rcv-partial").text(pad2(kpiData.poPartial));
	$("#kpi-rcv-closed").text(pad2(kpiData.poClosed));
	$("#kpi-rcv-qc-open").text(pad2(kpiData.qcClaimOpen));

	const health = kpiData.syncHealth;
	const $badge = $("#rcv-sync-health-badge");
	if (health?.lastSyncedAt) {
		$badge
			.text(`Last Sync: ${formatDateTime(health.lastSyncedAt)}`)
			.removeClass("badge-ghost badge-error badge-success")
			.addClass(health.isStale ? "badge-error" : "badge-success");
	} else {
		$badge
			.text("Last Sync: Never")
			.removeClass("badge-success badge-error")
			.addClass("badge-ghost");
	}
}

async function loadReceivingData() {
	await showLoader();
	try {
		const deptCode = getEffectiveDeptFilter();
		const [kpiRes, searchRes] = await Promise.all([
			getReceivingKpis(deptCode).catch(() => ({})),
			searchReceivings(buildFilterPayload()),
		]);

		renderKpis(kpiRes?.data || kpiRes || {});
		const rows = Array.isArray(searchRes?.data)
			? searchRes.data
			: Array.isArray(searchRes)
				? searchRes
				: [];

		populateWarehouseFilter(rows);
		await renderReceivingTable(rows);
		applyPagePolicy();
	} catch (error) {
		console.error(error);
		showErrorMessage(error?.message || "Failed to load receiving summary");
	} finally {
		await showLoader({ show: false });
	}
}

// Event Delegation
$(document).on("input", "#rcv-search", () => {
	clearTimeout(searchDebounceTimer);
	searchDebounceTimer = setTimeout(() => {
		loadReceivingData();
	}, 350);
});

$(document).on(
	"change",
	"#rcv-date-from, #rcv-date-to, #rcv-source-filter, #rcv-warehouse-filter, #rcv-handover-filter, #rcv-postatus-filter",
	() => {
		loadReceivingData();
	},
);

$(document).on("click", "#rcv-filter-reset", async () => {
	$("#rcv-search").val("");
	clearDatefpk("#rcv-date-from");
	clearDatefpk("#rcv-date-to");
	syncSelect2Value("#rcv-source-filter", "");
	syncSelect2Value("#rcv-warehouse-filter", "");
	syncSelect2Value("#rcv-handover-filter", "");
	syncSelect2Value("#rcv-postatus-filter", "");
	await loadReceivingData();
});

$(document).on("click", "#btn-sync-as400", async () => {
	if (!can("receiving:sync")) return;
	const ok = await showConfirm({
		title: "Sync AS400 (ITH) Now?",
		message:
			"Pull latest purchase receiving transactions (TTYPE = 'P') from AS400 AMECMFG.ITH and update PO fulfillment status?",
		acceptText: "Sync Now",
		cancelText: "Cancel",
	});
	if (!ok) return;

	await showLoader();
	try {
		const res = await syncAs400Receivings(userCtx.empno || "MANUAL_SYNC");
		const data = res?.data || res || {};
		await showMessage(
			`Sync completed: fetched ${data.fetchedRows ?? 0}, inserted ${data.insertedCount ?? 0}, skipped ${data.skippedCount ?? 0}.`,
		);
		await loadReceivingData();
	} catch (error) {
		console.error(error);
		showErrorMessage(error?.message || "Failed to sync AS400 (ITH)");
	} finally {
		await showLoader({ show: false });
	}
});

$(document).on("click", ".btn-rcv-detail", async function () {
	const id = $(this).data("id");
	if (!id) return;
	await showLoader();
	try {
		const res = await getReceivingDetail(id);
		const tx = res?.transaction || res?.data?.transaction || null;
		const claimsRes = tx?.ORD_ID
			? await getPurchaseOrderClaims(tx.ORD_ID).catch(() => [])
			: [];
		const claims = Array.isArray(claimsRes?.data)
			? claimsRes.data
			: Array.isArray(claimsRes)
				? claimsRes
				: [];
		openReceivingDetailModal(res, claims);
	} catch (error) {
		console.error(error);
		showErrorMessage(error?.message || "Failed to load transaction detail");
	} finally {
		await showLoader({ show: false });
	}
});

$(document).on("click", "#rcv-modal-close, #rcv-modal-close-btn", () => {
	closeReceivingDetailModal();
});

$(document).ready(async () => {
	try {
		await window.appReady;

		if (!can("receiving:read")) {
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูหน้า WH Receiving Summary (receiving:read)");
			return;
		}

		userCtx.empno = String($("#user-login").attr("empno") || "").trim();
		try {
			const me = await currentUser();
			const u = me?.data || me || {};
			userCtx.deptCode = String(u.SDEPTCODE || u.DEPT_CODE || u.deptCode || "").trim();
		} catch {
			userCtx.deptCode = "";
		}

		const readScope = scopeOf("receiving:read") || "ALL";
		$("#rcv-scope-label").text(
			readScope === "ALL"
				? "Scope: ALL DEPARTMENTS"
				: `Scope: ${readScope}${userCtx.deptCode ? ` (${userCtx.deptCode})` : ""}`,
		);

		setDatePicker({ element: "#rcv-date-from", dateFormat: "Y-m-d" });
		setDatePicker({ element: "#rcv-date-to", dateFormat: "Y-m-d" });

		await initSelect2(
			"#rcv-source-filter, #rcv-warehouse-filter, #rcv-handover-filter, #rcv-postatus-filter",
		);

		applyPagePolicy();
		await loadReceivingData();
	} catch (error) {
		console.error(error);
		showErrorMessage(error?.message || "Failed to initialize WH Receiving Summary");
	}
});
