import $ from "jquery";
import "@amec/webasset/css/dataTable.min.css";
import { createTable, destroyTable } from "@amec/webasset/dataTable";
import { escapeHtml, tableOpt } from "../utils.js";
import { renderDataTypeBadge, renderOptionSourceBadge } from "./shared.js";

const TABLE_ID = "attributes-table";

export const attributesTable = {
	instance: null,
	rows: [],
	canEdit: true,
	onEdit: null,
	onDelete: null,
	onOverride: null,

	init({ onEdit, onDelete, onOverride }) {
		this.onEdit = onEdit;
		this.onDelete = onDelete;
		this.onOverride = onOverride;
		this.bindEvents();
	},

	setCanEdit(canEdit) {
		this.canEdit = Boolean(canEdit);
	},

	async render(rows = []) {
		this.rows = Array.isArray(rows) ? rows : [];
		$("#attr-count-badge").text(String(this.rows.length));

		if (this.instance) {
			await destroyTable(TABLE_ID);
			this.instance = null;
		}

		const opt = {
			...tableOpt,
			data: this.rows,
			paging: true,
			pageLength: 15,
			searching: false,
			ordering: true,
			order: [[0, "asc"]],
			dom: '<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>',
			columns: [
				{
					data: "NAME",
					title: "Attribute Name",
					render: (val, _type, row) => {
						const inheritedTag = row.IS_INHERITED
							? `<span class="badge badge-sm badge-warning font-mono ml-2">Inherited</span>`
							: "";
						return `<span class="font-mono font-semibold text-primary">${escapeHtml(val)}</span>${inheritedTag}`;
					},
				},
				{
					data: "DATA_TYPE",
					title: "Data Type",
					render: (val) => renderDataTypeBadge(val),
				},
				{
					data: "IS_REQUIRED",
					title: "Required",
					render: (val) =>
						val
							? `<span class="badge badge-sm badge-error font-mono">Required</span>`
							: `<span class="badge badge-sm badge-outline font-mono">Optional</span>`,
				},
				{
					data: "OPTION_SOURCE",
					title: "Option Source",
					render: (val) => renderOptionSourceBadge(val),
				},
				{
					data: null,
					title: "Options / Function",
					orderable: false,
					render: (_val, _type, row) => {
						if (row.OPTION_SOURCE === "fixed") {
							const opts = Array.isArray(row.FIXED_OPTIONS)
								? row.FIXED_OPTIONS
								: [];
							if (!opts.length) return `<span class="text-mute">-</span>`;
							const preview = opts
								.slice(0, 4)
								.map(
									(o) =>
										`<span class="badge badge-sm badge-outline font-mono">${escapeHtml(o)}</span>`,
								)
								.join(" ");
							const more =
								opts.length > 4
									? ` <span class="text-xs text-mute font-mono">+${opts.length - 4}</span>`
									: "";
							return `<div class="flex flex-wrap gap-1">${preview}${more}</div>`;
						}
						if (row.OPTION_SOURCE === "function") {
							return `<span class="font-mono text-sm text-primary">${escapeHtml(row.FUNCTION_NAME || "-")}()</span>`;
						}
						return `<span class="text-mute">-</span>`;
					},
				},
				{
					data: "SOURCE_CATEGORY_NAME",
					title: "Source Category",
					render: (val, _type, row) => {
						const label = val || `#${row.CATEGORY_ID}`;
						return row.IS_INHERITED
							? `<span class="text-sm text-secondary">${escapeHtml(label)}</span>`
							: `<span class="text-sm font-semibold text-primary">This Category</span>`;
					},
				},
				{
					data: null,
					title: "Actions",
					orderable: false,
					className: "text-right",
					render: (_val, _type, row) => {
						if (!this.canEdit) {
							return `<span class="text-xs text-mute font-mono">Read-Only</span>`;
						}
						if (row.IS_INHERITED) {
							return `
								<div class="flex items-center justify-end gap-1">
									<button type="button" class="btn-attr-override btn btn-sm btn-outline border-primary" data-id="${row.ID}" title="Override in this category">
										<span class="material-symbols-outlined text-[16px]">edit_note</span>
										<span>Override</span>
									</button>
								</div>
							`;
						}
						return `
							<div class="flex items-center justify-end gap-1">
								<button type="button" class="btn-attr-edit btn btn-sm btn-outline border-base-300" data-id="${row.ID}" title="Edit Attribute">
									<span class="material-symbols-outlined text-[16px]">edit</span>
								</button>
								<button type="button" class="btn-attr-delete btn btn-sm btn-outline btn-error" data-id="${row.ID}" data-name="${escapeHtml(row.NAME)}" title="Delete Attribute">
									<span class="material-symbols-outlined text-[16px]">delete</span>
								</button>
							</div>
						`;
					},
				},
			],
		};

		this.instance = await createTable(opt, { id: `#${TABLE_ID}` });
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("click.attr-table", ".btn-attr-edit")
			.on("click.attr-table", ".btn-attr-edit", function () {
				const id = Number($(this).data("id"));
				const attr = self.rows.find((r) => Number(r.ID) === id);
				if (attr && typeof self.onEdit === "function") {
					self.onEdit(attr);
				}
			});

		$(document)
			.off("click.attr-table", ".btn-attr-override")
			.on("click.attr-table", ".btn-attr-override", function () {
				const id = Number($(this).data("id"));
				const attr = self.rows.find((r) => Number(r.ID) === id);
				if (attr && typeof self.onOverride === "function") {
					self.onOverride(attr);
				}
			});

		$(document)
			.off("click.attr-table", ".btn-attr-delete")
			.on("click.attr-table", ".btn-attr-delete", function () {
				const id = Number($(this).data("id"));
				const name = $(this).data("name");
				if (typeof self.onDelete === "function") {
					self.onDelete(id, name);
				}
			});
	},
};
