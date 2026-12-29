/**
 * Phase 5: Budget Plan List (/budget/plans)
 * Filterable hub for 5-year budget plans, IEBGP_ approval forms, and approved snapshots.
 */
import "@amec/webasset/css/dataTable.min.css";
import { createTable } from "@amec/webasset/dataTable";
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { tableOpt, escapeHtml } from "../../utils.js";
import { initSelect2, syncSelect2Value } from "../../select2.js";
import { initBudgetShell, budgetUrl } from "../shell.js";
import { getCycles, getPlans, createPlan } from "../services/budgetApi.js";
import { can, isCompanyWide } from "../utils/roleGuard.js";
import { fiscalYearLabel } from "../utils/fiscalCalendar.js";
import {
	cycleBadge,
	statusBadge,
	formatTHB,
	formKeyText,
	formKeyPath,
	formatDateTime,
} from "../utils/formatters.js";

let dt = null;
const state = {
	user: null,
	org: null,
	allowed: false,
	cycles: [],
	openCycle: null,
	allScopedPlans: [],
};

async function populateOrgFilters() {
	const { user, org } = state;
	const $div = $("#plans-f-division").empty();

	if (isCompanyWide(user)) {
		$div.append(new Option("All Divisions", "")).prop("disabled", false);
		(org?.divisions || []).forEach((d) => $div.append(new Option(`${d.id} — ${d.name}`, d.id)));
	} else {
		const ownDiv = org?.divisions?.find((d) => d.id === user.divisionId);
		$div.append(new Option(ownDiv ? `${ownDiv.id} — ${ownDiv.name}` : user.divisionId, user.divisionId, true, true)).prop("disabled", true);
	}

	await initSelect2("#plans-f-division, #plans-f-cycle, #plans-f-status");
	await syncDeptFilter();
	await syncCcFilter();
}

async function syncDeptFilter() {
	const { user, org } = state;
	const divId = $("#plans-f-division").val();
	const $dept = $("#plans-f-dept").empty();

	if (user.role === "DEPT") {
		const ownDept = org?.departments?.find((d) => d.id === user.deptId);
		$dept.append(new Option(ownDept ? `${ownDept.id} — ${ownDept.name}` : user.deptId, user.deptId, true, true)).prop("disabled", true);
	} else {
		$dept.append(new Option("All Departments", "")).prop("disabled", false);
		(org?.departments || [])
			.filter((d) => !divId || d.divisionId === divId)
			.forEach((d) => $dept.append(new Option(`${d.id} — ${d.name}`, d.id)));
	}
	await initSelect2("#plans-f-dept");
}

async function syncCcFilter() {
	const { org } = state;
	const divId = $("#plans-f-division").val();
	const deptId = $("#plans-f-dept").val();
	const $cc = $("#plans-f-cc").empty().append(new Option("All Cost Centers", ""));
	(org?.costCenters || [])
		.filter((c) => (!divId || c.divisionId === divId) && (!deptId || c.deptId === deptId))
		.forEach((c) => $cc.append(new Option(`${c.id} · ${c.name}`, c.id)));
	await initSelect2("#plans-f-cc");
}

async function populateFyFilter(cycles) {
	const cur = $("#plans-f-fy").val();
	const fys = [...new Set(cycles.map((c) => c.fiscalYear))].sort((a, b) => b - a);
	const $fy = $("#plans-f-fy").empty().append(new Option("All FY", ""));
	fys.forEach((fy) => $fy.append(new Option(fiscalYearLabel(fy), String(fy), false, String(fy) === cur)));
	await initSelect2("#plans-f-fy");
}

function syncCreateButton() {
	const { user, openCycle, allScopedPlans } = state;
	const $btn = $("#plans-create-btn");
	const $hint = $("#plans-create-hint");

	$("#plans-open-cycle-badge")
		.text(openCycle ? `OPEN CYCLE: ${openCycle.cycleType} FY${openCycle.fiscalYear}` : "OPEN CYCLE: NONE")
		.toggleClass("badge-info", Boolean(openCycle))
		.toggleClass("badge-neutral", !openCycle);

	if (!openCycle) {
		$btn.prop("disabled", true);
		$hint.text("No budget cycle is currently OPEN.");
		return;
	}
	if (!can(user, "editPlan")) {
		$btn.prop("disabled", true);
		$hint.text("You do not have permission to create a Cost Center plan.");
		return;
	}
	const exists = allScopedPlans.some(
		(p) =>
			p.fiscalYear === openCycle.fiscalYear &&
			p.cycleType === openCycle.cycleType &&
			p.costCenterId === user.costCenterId,
	);
	if (exists) {
		$btn.prop("disabled", true);
		$hint.text(`${user.costCenterId} already has a ${openCycle.cycleType} FY${openCycle.fiscalYear} plan.`);
		return;
	}

	$btn.prop("disabled", false);
	$hint.text(`Ready to create ${openCycle.cycleType} FY${openCycle.fiscalYear} for ${user.costCenterId}`);
}

function isEditableRow(row) {
	const { user, openCycle } = state;
	return (
		openCycle &&
		row.fiscalYear === openCycle.fiscalYear &&
		row.cycleType === openCycle.cycleType &&
		can(user, "editPlan") &&
		row.costCenterId === user.costCenterId &&
		["DRAFT", "REJECTED"].includes(row.status)
	);
}

function renderActionButtons(row) {
	const btns = [];
	const editUrl = budgetUrl(`plan_edit/${encodeURIComponent(row.id)}`);

	if (isEditableRow(row)) {
		btns.push(`<a href="${escapeHtml(editUrl)}" class="btn btn-sm btn-primary gap-1">
			<span class="material-symbols-outlined text-[16px]">edit_square</span>
			<span>Edit Draft</span>
		</a>`);
	} else if (row.isSnapshot || row.status === "APPROVED") {
		btns.push(`<a href="${escapeHtml(editUrl)}" class="btn btn-sm btn-outline gap-1">
			<span class="material-symbols-outlined text-[16px]">visibility</span>
			<span>View Snapshot</span>
		</a>`);
	} else {
		btns.push(`<a href="${escapeHtml(editUrl)}" class="btn btn-sm btn-outline gap-1">
			<span class="material-symbols-outlined text-[16px]">visibility</span>
			<span>View Plan</span>
		</a>`);
	}

	if (row.formKey) {
		const fUrl = budgetUrl(formKeyPath(row.formKey));
		btns.push(`<a href="${escapeHtml(fUrl)}" class="btn btn-sm btn-outline gap-1">
			<span class="material-symbols-outlined text-[16px]">approval</span>
			<span>Approval Form</span>
		</a>`);
	}

	return `<div class="flex flex-wrap justify-end gap-1.5">${btns.join("")}</div>`;
}

async function renderTable(rows) {
	$("#plans-table-count").text(rows.length);

	if (dt) {
		dt.destroy();
		$("#plans-table tbody").empty();
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: rows,
		pageLength: 15,
		ordering: false,
		columns: [
			{
				data: "id",
				render: (id, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(id)}</div>
					<div class="text-xs text-mute font-mono">${row.lineCount || 0} Leaf line(s)</div>
				`,
			},
			{
				data: "cycleType",
				render: (type, __, row) => `
					<div class="flex items-center gap-1.5">
						<span class="font-mono font-bold text-primary">${escapeHtml(fiscalYearLabel(row.fiscalYear))}</span>
						${cycleBadge(type)}
					</div>
				`,
			},
			{
				data: "costCenterId",
				render: (ccId, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(ccId)}</div>
					<div class="text-xs text-mute">${escapeHtml(row.costCenterName || "")}</div>
				`,
			},
			{
				data: "totals",
				className: "text-right font-mono",
				render: (t) => `
					<div class="font-bold text-primary">${formatTHB(t?.y0 || 0, { digit: 0 })}</div>
					<div class="text-xs text-mute">Y1: ${formatTHB(t?.y1 || 0, { digit: 0 })}</div>
				`,
			},
			{
				data: "formKey",
				render: (key) => {
					if (!key) return `<span class="text-xs text-mute font-mono">—</span>`;
					const href = budgetUrl(formKeyPath(key));
					return `<a href="${escapeHtml(href)}" class="font-mono text-xs text-info hover:underline font-semibold">${escapeHtml(formKeyText(key))}</a>`;
				},
			},
			{
				data: "status",
				className: "text-center",
				render: (st, __, row) => `
					<div class="flex flex-col items-center gap-1">
						${statusBadge(st)}
						${row.isSnapshot ? `<span class="text-xs font-mono text-mute">SNAPSHOT</span>` : ""}
					</div>
				`,
			},
			{
				data: "updatedAt",
				render: (at) => `<span class="font-mono text-xs">${formatDateTime(at)}</span>`,
			},
			{
				data: "id",
				className: "text-right",
				render: (_, __, row) => renderActionButtons(row),
			},
		],
	};

	dt = await createTable("#plans-table", opt);
}

async function loadPlans() {
	if (!state.allowed) return;
	try {
		const [cycles, allScopedPlans] = await Promise.all([getCycles(), getPlans()]);
		state.cycles = cycles;
		state.openCycle = cycles.find((c) => c.status === "OPEN") || null;
		state.allScopedPlans = allScopedPlans;
		await populateFyFilter(cycles);
		syncCreateButton();

		const filtered = await getPlans({
			fiscalYear: $("#plans-f-fy").val() ? Number($("#plans-f-fy").val()) : undefined,
			cycleType: $("#plans-f-cycle").val() || undefined,
			divisionId: $("#plans-f-division").val() || undefined,
			deptId: $("#plans-f-dept").val() || undefined,
			costCenterId: $("#plans-f-cc").val() || undefined,
			status: $("#plans-f-status").val() || undefined,
		});

		await renderTable(filtered);
	} catch (err) {
		showErrorMessage(err.message);
	}
}

async function handleCreatePlan() {
	const { user, openCycle } = state;
	if (!openCycle || !can(user, "editPlan")) return;

	const ok = await showConfirm({
		title: `Create ${openCycle.cycleType} FY${openCycle.fiscalYear} Plan?`,
		message: `Create a new draft budget plan for ${user.costCenterId} in ${openCycle.cycleType} FY${openCycle.fiscalYear}?`,
		acceptText: "Create & Open Workspace",
		cancelText: "Cancel",
	});
	if (!ok) return;

	const $btn = $("#plans-create-btn").prop("disabled", true);
	try {
		const created = await createPlan({
			cycleId: openCycle.id,
			fiscalYear: openCycle.fiscalYear,
			cycleType: openCycle.cycleType,
			costCenterId: user.costCenterId,
			divId: user.divisionId,
			deptId: user.deptId,
		});
		showMessage(`Created draft plan ${created.id}.`, "success");
		await loadPlans();
	} catch (err) {
		showErrorMessage(err.message);
		$btn.prop("disabled", false);
	}
}

function bindEvents() {
	$(document).on("change", "#plans-f-division", async () => {
		await syncDeptFilter();
		await syncCcFilter();
		loadPlans();
	});
	$(document).on("change", "#plans-f-dept", async () => {
		await syncCcFilter();
		loadPlans();
	});
	$(document).on("change", "#plans-f-fy, #plans-f-cycle, #plans-f-cc, #plans-f-status", () => loadPlans());
	$(document).on("click", "#plans-f-reset", async () => {
		syncSelect2Value("#plans-f-fy", "");
		syncSelect2Value("#plans-f-cycle", "");
		syncSelect2Value("#plans-f-status", "");
		await populateOrgFilters();
		loadPlans();
	});
	$(document).on("click", "#plans-create-btn", handleCreatePlan);
}

$(async function () {
	bindEvents();
	await initBudgetShell({
		onRoleChange: async ({ user, org, allowed }) => {
			state.user = user;
			state.org = org;
			state.allowed = allowed;
			if (!allowed) return;
			await populateOrgFilters();
			await loadPlans();
		},
	});
});
