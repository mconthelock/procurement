import { clearSelect2 } from "@amec/webasset/select2";
import { escapeHtml } from "../utils.js";
import { formatDateSafe, exportCsv, initVendorSelect2 } from "./shared.js";
import { getCurrentVendor } from "./detail-render.js";

const MODE_META = {
	A: { label: "ADD", class: "badge-success" },
	U: { label: "UPDATE", class: "badge-info" },
	E: { label: "UPDATE", class: "badge-info" },
	D: { label: "DELETE", class: "badge-error" },
};

const FORM_STATUS_META = {
	0: { label: "Draft", class: "badge-ghost" },
	1: { label: "In-Progress", class: "badge-warning" },
	2: { label: "Approved", class: "badge-success" },
	3: { label: "Rejected", class: "badge-error" },
};

const DIFF_FIELD_LABELS = [
	["VENDNAME", "Vendor Name (EN)"],
	["VENDGROUPTYPE", "Vendor Group Type"],
	["VENDCAT", "Vendor Category"],
	["VND_CLASS", "Vendor Class"],
	["VND_ORIGIN", "Vendor Origin"],
	["TAXID", "TAX. ID / Swift Code"],
	["CANO", "CA No."],
	["BANO", "BA No."],
	["CURCODE", "Currency Code"],
	["TERMCODE", "Terms Code"],
	["TRADE_CODE", "Trade Term / Ship-to"],
	["VTYPE", "Vendor Type (FIN)"],
	["VPAYTO", "Pay to Vendor"],
	["V1TIME", "One-Time Vendor"],
	["HOLD_VENDOR", "Hold Vendor"],
	["V1099", "1099 Vendor"],
	["CONTACT", "Contact Name"],
	["EMAIL", "Email"],
	["TELNO", "Telephone No."],
	["FAX", "Fax No."],
	["WEBSITE", "Website"],
	["ADDR1", "Address Line 1 (EN)"],
	["ADDR2", "Address Line 2 (EN)"],
	["CITY", "City"],
	["STATE", "State"],
	["POSTCODE", "Postcode"],
	["COUNTRY", "Country"],
	["BANKNAME", "Bank Name"],
	["BRANCH", "Branch Name"],
	["ACCNUMBER", "Bank Account No."],
];

let allRevisions = [];
let activeDiffRev = null;

function computeChangedFields(prevSnap = {}, currSnap = {}) {
	const changed = [];
	DIFF_FIELD_LABELS.forEach(([key, label]) => {
		const before = prevSnap[key] ?? "";
		const after = currSnap[key] ?? "";
		if (String(before).trim() !== String(after).trim()) {
			changed.push({
				key,
				label,
				before: before || "-",
				after: after || "-",
			});
		}
	});
	return changed;
}

function buildFallbackRevision(vendorData) {
	const snap = {
		VENDNAME: vendorData.VND_NAME || "",
		VENDGROUPTYPE: vendorData.VENDGROUPTYPE || vendorData.VND_TYPE1 || "",
		VENDCAT: vendorData.VND_CATEGORY || "",
		TAXID: vendorData.VND_TAXNO || vendorData.TAXID || "",
		CANO: vendorData.VND_CANO || "",
		BANO: vendorData.VND_BANO || "",
		CURCODE: vendorData.VND_CURRENCY || vendorData.CURCODE || "",
		TERMCODE: vendorData.VND_TERM || vendorData.TERMCODE || "",
		VTYPE: vendorData.VND_TYPE2 || vendorData.VTYPE || "",
		CONTACT: vendorData.VND_CONTACTNAME || vendorData.VND_SALE || "",
		TELNO: vendorData.VND_PHONE || vendorData.ADDR_PHONE || "",
		FAX: vendorData.VND_FAX || "",
		ADDR1: vendorData.VND_ADDRESS1 || "",
		ADDR2: vendorData.VND_ADDRESS2 || "",
		CITY: vendorData.VND_CITY || "",
		STATE: vendorData.VND_STATE || "",
		COUNTRY: vendorData.VND_COUNTRY || "",
	};

	return [
		{
			revNo: 1,
			formNo: vendorData.INITIAL_FORM_NO || "MASTER-INIT",
			evaNo: vendorData.EVANO || "",
			mode: "A",
			status: 2,
			approvedDate:
				vendorData.VND_REGDATE ||
				vendorData.VND_REGISTED ||
				vendorData.CREATE_AT,
			approvals: [
				{
					role: "In-charge (Buyer)",
					user: vendorData.VND_REGNAME || vendorData.CREATE_BY || "-",
					action: "Issued",
					timestamp:
						vendorData.VND_REGDATE || vendorData.VND_REGISTED || "-",
				},
			],
			prevSnapshot: {},
			currSnapshot: snap,
		},
	];
}

function renderHistoryTable(revisions = []) {
	const $tbody = $("#view-history-container").empty();
	$("#historySummaryCount").text(
		`Showing ${revisions.length} revision transaction${revisions.length === 1 ? "" : "s"}`,
	);

	if (!revisions.length) {
		$tbody.append(`
			<tr>
				<td colspan="6" class="py-8 text-center text-mute italic">
					No revision transactions match the selected filters.
				</td>
			</tr>
		`);
		return;
	}

	revisions.forEach((rev, index) => {
		const modeKey = String(rev.mode || "U").toUpperCase();
		const modeMeta = MODE_META[modeKey] || MODE_META.U;
		const statusMeta = FORM_STATUS_META[rev.status] || FORM_STATUS_META[2];
		const diffs = computeChangedFields(rev.prevSnapshot, rev.currSnapshot);

		const diffPills =
			modeKey === "A"
				? '<span class="badge badge-sm badge-outline border-success text-success font-mono">Initial Master Creation</span>'
				: diffs.length
					? diffs
							.slice(0, 3)
							.map(
								(d) =>
									`<span class="badge badge-sm badge-outline border-base-300 text-secondary font-mono">${escapeHtml(d.label)}</span>`,
							)
							.join(" ") +
						(diffs.length > 3
							? ` <span class="badge badge-sm badge-ghost font-mono">+${diffs.length - 3} more</span>`
							: "")
					: '<span class="text-mute italic">Metadata / Attachment update</span>';

		const trailHtml = (rev.approvals || [])
			.map(
				(ap) =>
					`<div class="flex items-center gap-1.5 text-xs font-mono">
						<span class="font-bold text-primary">${escapeHtml(ap.role)}:</span>
						<span class="text-secondary">${escapeHtml(ap.user || "-")}</span>
						<span class="text-mute">(${escapeHtml(formatDateSafe(ap.timestamp))})</span>
					</div>`,
			)
			.join("");

		$tbody.append(`
			<tr class="hover:bg-base-200/60 transition-colors">
				<td class="py-3 align-top">
					<div class="flex flex-col gap-1">
						<span class="font-mono font-bold text-primary">Rev #${escapeHtml(rev.revNo ?? revisions.length - index)}</span>
						<span class="badge badge-sm ${modeMeta.class} font-mono font-bold w-fit">${modeMeta.label}</span>
					</div>
				</td>
				<td class="py-3 align-top">
					<div class="font-mono font-bold text-primary">${escapeHtml(rev.formNo || "-")}</div>
					${rev.evaNo ? `<div class="text-xs font-mono text-info mt-0.5">Ref EVA: ${escapeHtml(rev.evaNo)}</div>` : ""}
					<div class="text-xs font-mono text-mute mt-0.5">${escapeHtml(formatDateSafe(rev.approvedDate))}</div>
				</td>
				<td class="py-3 align-top">
					<div class="flex flex-wrap gap-1">${diffPills}</div>
				</td>
				<td class="py-3 align-top space-y-0.5">
					${trailHtml || '<span class="text-mute italic">-</span>'}
				</td>
				<td class="py-3 text-center align-top">
					<span class="badge badge-sm ${statusMeta.class} font-mono font-bold uppercase">${statusMeta.label}</span>
				</td>
				<td class="py-3 text-center align-top">
					<button type="button" data-rev-index="${rev._uid}"
						class="btn-view-diff btn btn-sm btn-primary gap-1 text-nowrap">
						<span class="material-symbols-outlined text-[16px]">difference</span>
						<span>View Diff</span>
					</button>
				</td>
			</tr>
		`);
	});
}

export async function initHistoryFilters() {
	await initVendorSelect2("#historyModeFilter", {
		placeholder: "All Modes (A / U / D)",
	});
	await initVendorSelect2("#historyStatusFilter", {
		placeholder: "All Statuses",
	});
}

export function applyHistoryFilters() {
	const query = ($("#historySearchInput").val() || "")
		.toString()
		.toLowerCase()
		.trim();
	const mode = ($("#historyModeFilter").val() || "").toString().toUpperCase();
	const status = ($("#historyStatusFilter").val() || "").toString();

	const filtered = allRevisions.filter((rev) => {
		const revMode = String(rev.mode || "").toUpperCase();
		const normalizedMode = revMode === "E" ? "U" : revMode;
		const matchMode = !mode || normalizedMode === mode;
		const matchStatus = !status || String(rev.status) === status;
		const haystack = JSON.stringify(rev).toLowerCase();
		const matchQuery = !query || haystack.includes(query);
		return matchMode && matchStatus && matchQuery;
	});

	renderHistoryTable(filtered);
}

export function resetHistoryFilters() {
	$("#historySearchInput").val("");
	clearSelect2("#historyModeFilter");
	clearSelect2("#historyStatusFilter");
	applyHistoryFilters();
}

export function renderDiffDrawerContent(rev, changedOnly = true) {
	if (!rev) return;

	const currentVendor = getCurrentVendor();
	const modeKey = String(rev.mode || "U").toUpperCase();
	const modeMeta = MODE_META[modeKey] || MODE_META.U;
	const statusMeta = FORM_STATUS_META[rev.status] || FORM_STATUS_META[2];

	$("#diff-mode-badge")
		.attr(
			"class",
			`badge badge-sm ${modeMeta.class} font-mono font-bold uppercase`,
		)
		.text(modeMeta.label);
	$("#diff-status-badge")
		.attr(
			"class",
			`badge badge-sm ${statusMeta.class} font-mono font-bold uppercase`,
		)
		.text(statusMeta.label);
	$("#diff-rev-date").text(formatDateSafe(rev.approvedDate));
	$("#diff-form-no").text(rev.formNo || "-");
	$("#diff-open-form-link").attr("href", rev.formUrl || "#");

	const prevSnap = rev.prevSnapshot || {};
	const currSnap = rev.currSnapshot || {};
	const $diffBody = $("#diff-table-body").empty();

	let renderedCount = 0;
	DIFF_FIELD_LABELS.forEach(([key, label]) => {
		const before = prevSnap[key] ?? "";
		const after = currSnap[key] ?? "";
		const isChanged = String(before).trim() !== String(after).trim();

		if (changedOnly && !isChanged) return;
		if (!changedOnly && !before && !after) return;

		renderedCount += 1;
		$diffBody.append(`
			<tr class="${isChanged ? "bg-warning/5" : ""}">
				<td class="font-bold text-primary py-2 align-top">${escapeHtml(label)}</td>
				<td class="font-mono py-2 align-top ${isChanged ? "bg-error/10 text-error line-through" : "text-mute"}">
					${escapeHtml(before || "-")}
				</td>
				<td class="font-mono py-2 align-top ${isChanged ? "bg-success/10 text-primary font-bold" : "text-secondary"}">
					${escapeHtml(after || "-")}
				</td>
			</tr>
		`);
	});

	if (!renderedCount) {
		$diffBody.append(`
			<tr>
				<td colspan="3" class="py-6 text-center text-mute italic">
					No field differences detected for this revision.
				</td>
			</tr>
		`);
	}

	const $apvBody = $("#diff-approval-body").empty();
	(rev.approvals || []).forEach((ap) => {
		$apvBody.append(`
			<tr>
				<td class="font-bold text-primary py-2">${escapeHtml(ap.role || "-")}</td>
				<td class="font-mono text-secondary py-2">${escapeHtml(ap.user || "-")}</td>
				<td class="py-2"><span class="badge badge-sm badge-success font-mono uppercase">${escapeHtml(ap.action || "Approved")}</span></td>
				<td class="text-right font-mono text-mute py-2">${escapeHtml(formatDateSafe(ap.timestamp))}</td>
			</tr>
		`);
	});

	const groupType = (
		currSnap.VENDGROUPTYPE ||
		currentVendor?.VENDGROUPTYPE ||
		"Direct"
	).toLowerCase();
	const ccGroup = groupType.includes("subcon")
		? "SC_Sect@MitsubishiElevatorAsia.co.th + Mgr."
		: groupType.includes("indirect")
			? "PADmember@MitsubishiElevatorAsia.co.th + Mgr."
			: modeKey === "A"
				? "Buyer In-charge + SPU Mgr."
				: "Buyer In-charge + SPU_BUYER@mitsubishielevatorasia.co.th + SPU Mgr.";

	$("#diff-email-details").html(`
		<div><strong class="text-primary">To (ACC):</strong> Accounting@MitsubishiElevatorAsia.co.th</div>
		<div><strong class="text-primary">CC (Group / Mode ${escapeHtml(modeKey)}):</strong> ${escapeHtml(ccGroup)}</div>
		<div><strong class="text-primary">Requester Notification:</strong> ${rev.evaNo ? `NVF / EVA Requester (${escapeHtml(rev.evaNo)})` : "Buyer In-charge"}</div>
	`);
}

export function openDiffDrawerByUid(uid) {
	const rev = allRevisions.find((r) => r._uid === Number(uid));
	if (!rev) return;
	activeDiffRev = rev;
	renderDiffDrawerContent(rev, $("#toggleChangedOnly").is(":checked"));
	$("#revisionDiffDrawer").removeClass("hidden");
}

export function toggleDiffChangedOnly(changedOnly) {
	if (activeDiffRev) {
		renderDiffDrawerContent(activeDiffRev, changedOnly);
	}
}

export function closeDiffDrawer() {
	$("#revisionDiffDrawer").addClass("hidden");
	activeDiffRev = null;
}

export function isDiffDrawerOpen() {
	return Boolean(activeDiffRev);
}

export function hydrateRevisions(revisions = [], vendorData = {}) {
	const list = revisions.length ? revisions : buildFallbackRevision(vendorData);
	allRevisions = list.map((rev, i) => ({ ...rev, _uid: i }));

	$("#badge-count-history").text(allRevisions.length);
	$("#kpi-revision-count").text(allRevisions.length);

	const latest = allRevisions[0];
	if (latest) {
		const modeKey = String(latest.mode || "A").toUpperCase();
		const modeMeta = MODE_META[modeKey] || MODE_META.U;
		$("#kpi-latest-mode")
			.attr(
				"class",
				`badge badge-sm ${modeMeta.class} font-mono font-bold uppercase`,
			)
			.text(`MODE: ${modeMeta.label}`);
	}

	const pending = allRevisions.find((r) => String(r.status) === "1");
	if (pending) {
		$("#pending-form-no").text(pending.formNo || "-");
		$("#pending-form-mode").text(
			MODE_META[pending.mode]?.label || pending.mode || "UPDATE",
		);
		$("#pending-form-step").text(pending.pendingStep || "PUR Manager");
		$("#pending-cover-banner").removeClass("hidden").addClass("flex");
		$("#btn-inspect-pending-form").data("rev-index", pending._uid);
	}

	applyHistoryFilters();
}

export function exportVendorHistoryCsv() {
	if (!allRevisions.length) return;
	const currentVendor = getCurrentVendor();
	const code = currentVendor?.VND_CODE || currentVendor?.VND_ID || "VENDOR";
	exportCsv(
		`Vendor_Audit_History_${code}.csv`,
		[
			"REV",
			"MODE",
			"COVER FORM NO",
			"REF EVA",
			"STATUS",
			"APPROVED DATE",
			"CHANGED FIELDS",
		],
		allRevisions.map((r) => [
			r.revNo || "",
			r.mode || "",
			r.formNo || "",
			r.evaNo || "",
			FORM_STATUS_META[r.status]?.label || r.status || "",
			formatDateSafe(r.approvedDate),
			computeChangedFields(r.prevSnapshot, r.currSnapshot)
				.map((d) => d.label)
				.join("; "),
		]),
	);
}
