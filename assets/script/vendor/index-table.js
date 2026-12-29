import { formatDate } from "@amec/webasset/dayjs";
import { createTable } from "@amec/webasset/dataTable";
import { destroySelect2, clearSelect2 } from "@amec/webasset/select2";
import { showMessage } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../utils.js";
import {
	getVendors,
	getVendorGroups,
	getTemplate,
	exportExcel,
	exportApprovedVendorList,
	can,
	applyPagePolicy,
} from "../service/index.js";
import { extractDataForExport } from "./excel-data.js";
import {
	normalizeArray,
	isActiveStatus,
	isDomesticVendor,
	isOverseaVendor,
	isIndirectVendor,
	isSubconVendor,
	getVendorStatusBadge,
	toggleTabButtons,
	formatDateSafe,
	initVendorSelect2,
	populateSelectOptions,
} from "./shared.js";

let table = null;
let allVendorsData = [];
let activeTab = "ALL";

const canViewFull = () => can("vendor:read_full");
const canViewAllTypes = canViewFull;
const canViewAccounting = canViewFull;

const DIGIT_META = {
	1: { short: "MELCO Oversea", badge: "badge-info" },
	2: { short: "Oversea", badge: "badge-info" },
	3: { short: "Domestic BOI", badge: "badge-ghost border border-gray-500" },
	4: { short: "Domestic IPO", badge: "badge-secondary" },
	5: { short: "Domestic", badge: "badge-primary" },
	6: { short: "Non-Prod", badge: "badge-ghost" },
	7: { short: "Domestic FTA", badge: "badge-secondary" },
	8: { short: "Subcon", badge: "badge-warning" },
};

function getDigitBadge(code) {
	const raw = String(code || "").trim();
	const first = raw.charAt(0);
	const meta = DIGIT_META[first] || {
		short: `Group ${first || "-"}`,
		badge: "badge-ghost",
	};
	const label =
		first === "6" && raw.startsWith("69")
			? "69: Non-Prod Oversea"
			: meta.short;
	return `<span class="badge badge-sm ${meta.badge} font-mono font-bold">${escapeHtml(label)}</span>`;
}

function updateTabCounts(data) {
	const total = data.length;
	const active = data.filter((r) => isActiveStatus(r.VND_STATUS)).length;
	const inactive = total - active;
	const domestic = data.filter((r) => isDomesticVendor(r)).length;
	const oversea = data.filter((r) => isOverseaVendor(r)).length;
	const indirect = data.filter((r) => isIndirectVendor(r)).length;
	const subcon = data.filter((r) => isSubconVendor(r)).length;

	$('#vendorStatusTabs [data-count="ALL"]').text(total.toLocaleString());
	$('#vendorStatusTabs [data-count="ACTIVE"]').text(active.toLocaleString());
	$('#vendorStatusTabs [data-count="INACTIVE"]').text(
		inactive.toLocaleString(),
	);
	$('#vendorStatusTabs [data-count="DOMESTIC"]').text(
		domestic.toLocaleString(),
	);
	$('#vendorStatusTabs [data-count="OVERSEA"]').text(
		oversea.toLocaleString(),
	);
	$('#vendorStatusTabs [data-count="INDIRECT"]').text(
		indirect.toLocaleString(),
	);
	$('#vendorStatusTabs [data-count="SUBCON"]').text(subcon.toLocaleString());
}

function updateKpiAndTabs(data) {
	const total = data.length;
	const active = data.filter((r) => isActiveStatus(r.VND_STATUS)).length;
	const inactive = total - active;
	const oversea = data.filter((r) => isOverseaVendor(r)).length;
	const domestic = data.filter((r) => isDomesticVendor(r)).length;
	const subcon = data.filter((r) => isSubconVendor(r)).length;
	const nonProd = data.filter((r) => isIndirectVendor(r)).length;
	const countries = new Set(
		data
			.map((r) => (r.VND_COUNTRY || "").trim().toUpperCase())
			.filter(Boolean),
	).size;
	const currencies = new Set(
		data
			.map((r) => (r.VND_CURRENCY || "").trim().toUpperCase())
			.filter(Boolean),
	).size;
	const withTax = data.filter(
		(r) => String(r.VND_TAXNO || "").trim() !== "",
	).length;
	const withAgreement = data.filter(
		(r) =>
			String(r.VND_CANO || "").trim() !== "" ||
			String(r.VND_BANO || "").trim() !== "",
	).length;

	const activePct = total ? Math.round((active / total) * 100) : 0;
	const taxPct = total ? Math.round((withTax / total) * 100) : 0;

	$("#kpi-total-vendors").text(total.toLocaleString());
	$("#kpi-active-badge").text(`${activePct}% ACTIVE`);
	$("#kpi-active-count").text(active.toLocaleString());
	$("#kpi-inactive-count").text(inactive.toLocaleString());
	$("#kpi-domestic-count").text(domestic.toLocaleString());
	$("#kpi-oversea-count").text(oversea.toLocaleString());
	$("#kpi-country-count").text(countries.toLocaleString());
	$("#kpi-subcon-count").text(subcon.toLocaleString());
	$("#kpi-nonprod-count").text(`${nonProd.toLocaleString()} Indirect`);
	$("#kpi-currency-count").text(currencies.toLocaleString());
	$("#kpi-tax-pct").text(`${taxPct}%`);
	$("#kpi-agreement-count").text(withAgreement.toLocaleString());

	updateTabCounts(data);
}

async function populateFilterDropdowns(data) {
	const countries = [
		...new Set(
			data.map((r) => (r.VND_COUNTRY || "").trim()).filter(Boolean),
		),
	].sort();
	const currencies = [
		...new Set(
			data.map((r) => (r.VND_CURRENCY || "").trim()).filter(Boolean),
		),
	].sort();

	await destroySelect2("#vendorGroupFilter");
	await destroySelect2("#vendorCountryFilter");
	await destroySelect2("#vendorCurrencyFilter");

	if (!canViewAllTypes()) {
		$("#vendorGroupFilter option").each(function () {
			const v = $(this).val();
			if (v && v !== "6") $(this).remove();
		});
		$('#vendorGroupFilter option[value=""]').text("Indirect Only (6)");
	}

	populateSelectOptions($("#vendorCountryFilter"), countries);
	populateSelectOptions($("#vendorCurrencyFilter"), currencies);

	await initVendorSelect2("#vendorGroupFilter", {
		placeholder: canViewAllTypes()
			? "All Vendor Groups (1–8)"
			: "Indirect Only (6)",
	});
	await initVendorSelect2("#vendorCountryFilter", {
		placeholder: "All Countries",
	});
	await initVendorSelect2("#vendorCurrencyFilter", {
		placeholder: "All Currencies",
	});
}

async function createVendorsTable(data) {
	const opt = { ...tableOpt };
	opt.data = data;
	opt.order = [[0, "asc"]];
	opt.columns = [
		{
			data: "VND_CODE",
			title: "Vendor Code",
			className: "align-top py-3 text-nowrap sticky-column",
			render: (data, type, row) => {
				if (type !== "display") return data || "";
				const code = escapeHtml(data || "-");
				return `
					<div class="flex flex-col gap-1">
						<a href="${process.env.APP_ENV}/vendors/detail/${encodeURIComponent(data || "")}"
							class="link link-hover font-mono font-bold text-primary text-sm text-left">
							${code}
						</a>
					</div>
				`;
			},
		},
		{
			data: "VND_NAME",
			title: "Corporate Entity, Class &amp; Category",
			className: "align-top py-3 min-w-[260px] sticky-column",
			render: (data, type, row) => {
				const showAcc = canViewAccounting();
				if (type !== "display")
					return `${data || ""} ${row.VND_CLASS || ""} ${row.VND_CATEGORY || ""} ${showAcc ? row.VND_TAXNO || "" : ""}`;

				const typeTag = row.VND_TYPE1
					? `<span class="badge badge-sm badge-outline border-base-300 text-secondary font-mono">${escapeHtml(row.VND_TYPE1)}</span>`
					: "";

				const classBadge = row.VND_CLASS
					? `<span class="badge badge-sm badge-secondary font-mono font-bold uppercase">${escapeHtml(row.VND_CLASS)}</span>`
					: "";
				const categoryHtml = row.VND_CATEGORY
					? `<span class="inline-flex items-center gap-1 text-xs font-medium text-secondary">
							<span class="material-symbols-outlined text-[14px] text-mute">category</span>
							<span>${escapeHtml(row.VND_CATEGORY)}</span>
						</span>`
					: "";
				const metaParts = [];
				if (showAcc && row.VND_TAXNO)
					metaParts.push(
						`Tax: <strong class="text-primary">${escapeHtml(row.VND_TAXNO)}</strong>`,
					);
				if (showAcc && row.VND_CANO)
					metaParts.push(
						`CA: <strong class="text-primary">${escapeHtml(row.VND_CANO)}</strong>`,
					);
				if (showAcc && row.VND_BANO)
					metaParts.push(
						`BA: <strong class="text-primary">${escapeHtml(row.VND_BANO)}</strong>`,
					);
				const metaHtml = metaParts.length
					? `<div class="mt-1 text-xs font-mono text-mute flex flex-wrap gap-x-2 gap-y-0.5">${metaParts.join(" • ")}</div>`
					: "";
				return `
					<div class="font-bold text-primary leading-snug mb-1">${escapeHtml(data || "-")}</div>
                    ${getDigitBadge(row.VND_CODE)}
                    ${typeTag}
					${classBadge || categoryHtml ? `<div class="mt-1 flex flex-wrap items-center gap-1.5">${classBadge}${categoryHtml}</div>` : ""}
					${metaHtml}
				`;
			},
		},
		{
			data: "VND_CURRENCY",
			title: "Settlement &amp; Currency",
			visible: canViewAccounting(),
			className: "align-top py-3 text-nowrap vendor-accounting-only",
			render: (data, type, row) => {
				if (type !== "display")
					return `${data || ""} ${row.VND_TERM || ""}`;
				const curr = escapeHtml(data || "-");
				const term = escapeHtml(row.VND_TERM || "-");
				const vtype = row.VND_TYPE2
					? `<div class="text-xs font-mono text-mute">Type: ${escapeHtml(row.VND_TYPE2)}</div>`
					: "";
				return `
					<div class="flex flex-col gap-1">
						<div class="flex items-center gap-1.5">
							<span class="badge badge-sm badge-outline border-primary text-primary font-mono font-bold">${curr}</span>
							<span class="text-xs font-mono text-secondary">Term: <strong class="text-primary">${term}</strong></span>
						</div>
						${vtype}
					</div>
				`;
			},
		},
		{
			data: "VND_COUNTRY",
			title: "Location &amp; Supply Origin",
			className: "align-top py-3 min-w-[210px]",
			render: (data, type, row) => {
				if (type !== "display")
					return `${data || ""} ${row.VND_ORIGIN || ""} ${row.VND_CITY || ""} ${row.VND_STATE || ""}`;
				const cityState = [row.VND_CITY, row.VND_STATE]
					.filter(Boolean)
					.join(", ");
				const addr = [row.VND_ADDRESS1, row.VND_ADDRESS2]
					.filter(Boolean)
					.join(" ");
				const originHtml = row.VND_ORIGIN
					? `<div class="inline-flex items-center gap-1 mt-1 text-xs font-mono text-info font-semibold">
							<span class="material-symbols-outlined text-[14px]">local_shipping</span>
							<span>Origin: ${escapeHtml(row.VND_ORIGIN)}</span>
						</div>`
					: "";
				return `
					<div class="flex items-center gap-1 font-bold text-primary">
						<span class="material-symbols-outlined text-[16px] text-secondary shrink-0">location_on</span>
						<span>${escapeHtml(data || "-")}</span>
					</div>
					${cityState ? `<div class="text-xs text-secondary font-medium">${escapeHtml(cityState)}</div>` : ""}
					${addr ? `<div class="text-xs text-mute truncate max-w-60" title="${escapeHtml(addr)}">${escapeHtml(addr)}</div>` : ""}
					${originHtml}
				`;
			},
		},
		{
			data: "VND_CONTACTNAME",
			title: "Liaison Contact",
			className: "align-top py-3 min-w-[160px]",
			render: (data, type, row) => {
				if (type !== "display")
					return `${data || ""} ${row.VND_PHONE || ""}`;
				const phone = row.VND_PHONE
					? `<div class="flex items-center gap-1 font-mono text-xs text-mute mt-0.5">
							<span class="material-symbols-outlined text-[14px]">call</span>
							<span>${escapeHtml(row.VND_PHONE)}</span>
						</div>`
					: "";
				const fax = row.VND_FAX
					? `<div class="flex items-center gap-1 font-mono text-xs text-mute">
							<span class="material-symbols-outlined text-[14px]">fax</span>
							<span>${escapeHtml(row.VND_FAX)}</span>
						</div>`
					: "";
				return `
					<div class="font-semibold text-primary">${escapeHtml(data || "-")}</div>
					${phone}
					${fax}
				`;
			},
		},
		{
			data: "VND_STATUS",
			title: "Status &amp; Audit",
			className: "align-top py-3 text-center text-nowrap",
			render: (data, type, row) => {
				if (type !== "display") return data ?? "";
				const regDate = formatDateSafe(row.VND_REGISTED, "DD MMM YYYY");
				const updDate = row.UPDATE_AT
					? formatDateSafe(row.UPDATE_AT, "DD MMM YYYY")
					: "";
				return `
					<div class="flex flex-col items-center gap-1">
						${getVendorStatusBadge(data, { includeCreating: true })}
						<span class="text-xs font-mono text-mute">Reg: ${escapeHtml(regDate)}</span>
						${updDate ? `<span class="text-xs font-mono text-secondary">Upd: ${escapeHtml(updDate)}</span>` : ""}
					</div>
				`;
			},
		},
		{
			data: "VND_CODE",
			title: "Actions",
			orderable: false,
			searchable: false,
			className: "align-top py-3 w-36",
			render: (data, type) => {
				if (type !== "display") return data || "";
				const code = encodeURIComponent(data || "");
				return `
					<a href="${process.env.APP_ENV}/vendors/detail/${code}"
						class="btn btn-sm btn-primary font-bold flex items-center justify-center gap-1 text-nowrap">
						<span class="material-symbols-outlined text-[16px]">visibility</span>
						<span>View Profile</span>
					</a>
				`;
			},
		},
	];

	opt.initComplete = async function (settings, json) {
		tableOpt.initComplete.call(this, settings, json);
		$(".dt-search").addClass("hidden");
		$(".dt-length").addClass("hidden");
	};

	opt.drawCallback = function (settings) {
		tableOpt.drawCallback.call(this, settings);
	};

	table = await createTable(opt);
}

export function applyAllFilters() {
	if (!table) return;

	const query = ($("#vendorSearchInput").val() || "")
		.toString()
		.toLowerCase()
		.trim();
	const groupDigit = ($("#vendorGroupFilter").val() || "").toString().trim();
	const country = ($("#vendorCountryFilter").val() || "")
		.toString()
		.trim()
		.toUpperCase();
	const currency = ($("#vendorCurrencyFilter").val() || "")
		.toString()
		.trim()
		.toUpperCase();

	const baseFiltered = allVendorsData.filter((row) => {
		const code = String(row.VND_CODE || "").trim();

		if (groupDigit && !code.startsWith(groupDigit)) return false;
		if (
			country &&
			String(row.VND_COUNTRY || "")
				.trim()
				.toUpperCase() !== country
		)
			return false;
		if (
			currency &&
			String(row.VND_CURRENCY || "")
				.trim()
				.toUpperCase() !== currency
		)
			return false;

		if (query) {
			const showAcc = canViewAccounting();
			const hay = [
				row.VND_CODE,
				row.VND_NAME,
				row.VND_CATEGORY,
				row.VND_CLASS,
				row.VND_ORIGIN,
				showAcc ? row.VND_TAXNO : "",
				showAcc ? row.VND_CANO : "",
				showAcc ? row.VND_BANO : "",
				row.VND_CONTACTNAME,
				row.VND_PHONE,
				row.VND_CITY,
				row.VND_STATE,
				row.VND_COUNTRY,
				showAcc ? row.VND_CURRENCY : "",
				showAcc ? row.VND_TERM : "",
			]
				.filter(Boolean)
				.join(" ")
				.toLowerCase();
			if (!hay.includes(query)) return false;
		}
		return true;
	});

	updateTabCounts(baseFiltered);

	const filtered = baseFiltered.filter((row) => {
		const active = isActiveStatus(row.VND_STATUS);
		if (activeTab === "ACTIVE") return active;
		if (activeTab === "INACTIVE") return !active;
		if (activeTab === "DOMESTIC") return isDomesticVendor(row);
		if (activeTab === "OVERSEA") return isOverseaVendor(row);
		if (activeTab === "INDIRECT") return isIndirectVendor(row);
		if (activeTab === "SUBCON") return isSubconVendor(row);
		return true;
	});

	table.clear();
	table.rows.add(filtered);
	table.draw();

	$("#activeViewSummary").text(
		`Showing ${filtered.length.toLocaleString()} of ${allVendorsData.length.toLocaleString()} Vendor records`,
	);
}

export function setActiveTab($tab) {
	activeTab = $tab.data("filter-tab") || "ALL";
	toggleTabButtons(".vendor-status-tab", $tab);
	applyAllFilters();
}

export function resetAllFilters() {
	$("#vendorSearchInput").val("");
	clearSelect2("#vendorGroupFilter");
	clearSelect2("#vendorCountryFilter");
	clearSelect2("#vendorCurrencyFilter");
	setActiveTab($('.vendor-status-tab[data-filter-tab="ALL"]'));
}

export async function reloadTable() {
	const res = await getVendors();
	const raw = normalizeArray(res);
	allVendorsData = canViewAllTypes()
		? raw
		: raw.filter((r) => isIndirectVendor(r));

	updateKpiAndTabs(allVendorsData);
	await populateFilterDropdowns(allVendorsData);

	if (!table) {
		await createVendorsTable(allVendorsData);
	}
	applyAllFilters();
	applyPagePolicy();
}

export async function exportApprovedList() {
	const data = table ? table.data().toArray() : allVendorsData;
	if (!data.length) {
		await showMessage("No vendor records to export.");
		return;
	}
	let groups = [];
	try {
		groups = normalizeArray(await getVendorGroups());
	} catch {
		groups = [];
	}
	await exportApprovedVendorList(data, groups, {
		filename: `Approved_List_of_Suppliers_${formatDate(new Date(), "YYYYMMDD")}.xlsx`,
	});
}

export async function exportVendorExcel() {
	const data = table ? table.data().toArray() : allVendorsData;
	const result = await extractDataForExport(data);
	const template = await getTemplate("export_vendors.xlsx");
	await exportExcel(result, template, {
		filename: "Vendors List.xlsx",
	});
}
