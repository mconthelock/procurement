/**
 * GL Account Mapping DataTable (`@amec/webasset/dataTable` + inline searchable `Select2`).
 */
import "@amec/webasset/css/dataTable.min.css";
import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import select2 from "select2";
import { createTable } from "@amec/webasset/dataTable";
import { tableOpt, escapeHtml } from "../../utils.js";
import { scopeBadge } from "../utils/formatters.js";

select2();

let dt = null;
let currentGlAccounts = [];
let currentOrg = null;
let selectedIds = new Set();
let onSelectionChangeCb = null;
let onInlineSaveCb = null;

function deptName(deptId) {
	if (!deptId) return "Company-wide";
	return currentOrg?.departments?.find((d) => d.id === deptId)?.name || deptId;
}

function buildGlOptionsHtml(selectedCode) {
	const blank = `<option value="">— Unmapped —</option>`;
	const hasSelected = selectedCode && currentGlAccounts.some((g) => g.code === selectedCode);
	const list = hasSelected || !selectedCode
		? currentGlAccounts
		: [{ code: selectedCode, name: selectedCode }, ...currentGlAccounts];
	const opts = list
		.map((g) => {
			const sel = g.code === selectedCode ? " selected" : "";
			return `<option value="${escapeHtml(g.code)}"${sel}>${escapeHtml(g.code)} — ${escapeHtml(g.name)}</option>`;
		})
		.join("");
	return blank + opts;
}

function initInlineSelects() {
	$("#gl-mapping-table tbody .gl-row-select").each(function () {
		const $el = $(this);
		if ($el.hasClass("select2-hidden-accessible")) {
			$el.select2("destroy");
		}
		$el.select2({
			width: "100%",
			placeholder: "Select or enter GL Account...",
			allowClear: true,
			tags: true,
		});
	});
}

function syncSelectAllCheckbox() {
	const $boxes = $("#gl-mapping-table tbody .gl-row-check");
	const total = $boxes.length;
	const checked = $boxes.filter(":checked").length;
	$("#gl-select-all")
		.prop("checked", total > 0 && checked === total)
		.prop("indeterminate", checked > 0 && checked < total);
}

export function getSelectedCategoryIds() {
	return [...selectedIds];
}

export function clearSelectedCategories() {
	selectedIds.clear();
	$("#gl-mapping-table tbody .gl-row-check").prop("checked", false);
	syncSelectAllCheckbox();
	onSelectionChangeCb?.([]);
}

export function bindTableEvents({ onSelectionChange, onInlineSave }) {
	onSelectionChangeCb = onSelectionChange;
	onInlineSaveCb = onInlineSave;

	$(document)
		.off("change.glSelectAll", "#gl-select-all")
		.on("change.glSelectAll", "#gl-select-all", function () {
			const checked = $(this).is(":checked");
			$("#gl-mapping-table tbody .gl-row-check").each(function () {
				const id = $(this).data("id");
				$(this).prop("checked", checked);
				if (checked) selectedIds.add(id);
				else selectedIds.delete(id);
			});
			onSelectionChangeCb?.([...selectedIds]);
		});

	$(document)
		.off("change.glRowCheck", "#gl-mapping-table tbody .gl-row-check")
		.on("change.glRowCheck", "#gl-mapping-table tbody .gl-row-check", function () {
			const id = $(this).data("id");
			if ($(this).is(":checked")) selectedIds.add(id);
			else selectedIds.delete(id);
			syncSelectAllCheckbox();
			onSelectionChangeCb?.([...selectedIds]);
		});

	$(document)
		.off("change.glRowSelect", "#gl-mapping-table tbody .gl-row-select")
		.on("change.glRowSelect", "#gl-mapping-table tbody .gl-row-select", async function () {
			const $el = $(this);
			const categoryId = $el.data("id");
			const glAccountCode = $el.val() || null;
			await onInlineSaveCb?.(categoryId, glAccountCode);
		});
}

export async function renderGlMappingTable({ rows = [], glAccounts = [], org = null }) {
	currentGlAccounts = glAccounts;
	currentOrg = org;

	// Prune selection to IDs still in the filtered list
	const validSet = new Set(rows.map((r) => r.id));
	selectedIds = new Set([...selectedIds].filter((id) => validSet.has(id)));
	onSelectionChangeCb?.([...selectedIds]);

	$("#gl-table-count").text(rows.length);

	if (dt) {
		$("#gl-mapping-table tbody .gl-row-select").each(function () {
			if ($(this).hasClass("select2-hidden-accessible")) $(this).select2("destroy");
		});
		dt.destroy();
		$("#gl-mapping-table tbody").empty();
	}

	const opt = {
		...tableOpt,
		dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
		data: rows,
		pageLength: 15,
		order: [[1, "asc"], [2, "asc"]],
		columns: [
			{
				data: "id",
				orderable: false,
				className: "text-center",
				render: (id) => {
					const checked = selectedIds.has(id) ? " checked" : "";
					return `<input type="checkbox" class="gl-row-check checkbox checkbox-sm checkbox-primary" data-id="${escapeHtml(id)}"${checked} />`;
				},
			},
			{
				data: "mainTypeCode",
				render: (code) => `<span class="badge badge-sm badge-primary font-mono font-bold">${escapeHtml(code)}</span>`,
			},
			{
				data: "code",
				render: (_, __, row) => `
					<div class="font-mono font-bold text-primary">${escapeHtml(row.code)} — <span class="font-sans font-semibold">${escapeHtml(row.name)}</span></div>
					<div class="text-xs text-mute">${escapeHtml(row.path || "")}</div>
				`,
			},
			{
				data: "scope",
				render: (scope, __, row) => `
					<div class="flex flex-col gap-1 items-start">
						${scopeBadge(scope)}
						<span class="text-xs text-mute font-mono">${escapeHtml(deptName(row.ownerDeptId))}</span>
					</div>
				`,
			},
			{
				data: "glAccountCode",
				orderable: false,
				render: (code, __, row) => `
					<select class="gl-row-select select select-sm border-base-300 w-full" data-id="${escapeHtml(row.id)}" aria-label="GL Account for ${escapeHtml(row.code)}">
						${buildGlOptionsHtml(code)}
					</select>
				`,
			},
			{
				data: "glAccountCode",
				className: "text-center",
				render: (code) =>
					code
						? `<span class="badge badge-sm badge-success font-mono font-bold">Mapped</span>`
						: `<span class="badge badge-sm badge-warning badge-outline font-mono font-bold">Unmapped</span>`,
			},
		],
		drawCallback: () => {
			initInlineSelects();
			syncSelectAllCheckbox();
		},
	};

	dt = await createTable("#gl-mapping-table", opt);
}
