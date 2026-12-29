import $ from "jquery";
import { escapeHtml } from "../utils.js";

export const categoryTreeUI = {
	nodes: [],
	selectedId: null,
	searchTerm: "",
	collapsedIds: new Set(),
	onSelect: null,
	onAddChild: null,

	init({ onSelect, onAddChild }) {
		this.onSelect = onSelect;
		this.onAddChild = onAddChild;
		this.bindEvents();
	},

	setData(treeNodes = [], totalCount = 0) {
		this.nodes = Array.isArray(treeNodes) ? treeNodes : [];
		$("#tree-total-badge").text(String(totalCount));
		this.render();
	},

	setSelected(categoryId) {
		this.selectedId = categoryId ? Number(categoryId) : null;
		this.render();
	},

	matchesFilter(node, term) {
		if (!term) return true;
		const nameMatch = String(node.CATEGORY_NAME || "")
			.toLowerCase()
			.includes(term);
		if (nameMatch) return true;
		return (node.CHILDREN || []).some((child) =>
			this.matchesFilter(child, term),
		);
	},

	renderNode(node) {
		const term = this.searchTerm.trim().toLowerCase();
		if (!this.matchesFilter(node, term)) return "";

		const id = Number(node.CATEGORY_ID);
		const children = Array.isArray(node.CHILDREN) ? node.CHILDREN : [];
		const hasChildren = children.length > 0;
		const isCollapsed = !term && this.collapsedIds.has(id);
		const isSelected = this.selectedId === id;

		const rowClass = isSelected
			? "bg-primary text-white font-semibold"
			: "hover:bg-base-200 text-primary";

		const toggleBtn = hasChildren
			? `<button type="button" class="btn-tree-toggle btn btn-sm btn-ghost px-1 min-h-0 h-7 ${isSelected ? "text-white" : "text-mute"}" data-id="${id}" title="Expand / Collapse">
					<span class="material-symbols-outlined text-[18px]">${isCollapsed ? "chevron_right" : "expand_more"}</span>
			   </button>`
			: `<span class="inline-block w-7 shrink-0"></span>`;

		const childrenHtml =
			hasChildren && !isCollapsed
				? `<ul class="pl-4 border-l border-base-300 ml-3 mt-1 space-y-1">
						${children.map((child) => this.renderNode(child)).join("")}
				   </ul>`
				: "";

		return `
			<li>
				<div class="flex items-center justify-between gap-1 px-2 py-1.5 border border-transparent ${rowClass} transition-colors">
					<div class="flex items-center gap-1 min-w-0 grow">
						${toggleBtn}
						<button type="button" class="btn-tree-select flex items-center gap-1.5 text-left min-w-0 grow cursor-pointer" data-id="${id}" data-name="${escapeHtml(node.CATEGORY_NAME)}">
							<span class="material-symbols-outlined text-[18px] shrink-0">${hasChildren ? "folder" : "label"}</span>
							<span class="truncate text-sm">${escapeHtml(node.CATEGORY_NAME)}</span>
						</button>
					</div>
					<div class="flex items-center gap-1 shrink-0">
						${hasChildren ? `<span class="badge badge-sm ${isSelected ? "bg-base-100 text-primary" : "badge-outline"} font-mono">${children.length}</span>` : ""}
						<button type="button" class="btn-tree-add-child category-write-any btn btn-sm btn-ghost px-1 min-h-0 h-7 ${isSelected ? "text-white" : "text-secondary"}" data-id="${id}" title="Add Sub-Category">
							<span class="material-symbols-outlined text-[16px]">add</span>
						</button>
					</div>
				</div>
				${childrenHtml}
			</li>
		`;
	},

	render() {
		const $container = $("#category-tree-container");
		if (!this.nodes.length) {
			$container.html(
				`<div class="text-center py-8 text-mute text-sm">No categories found. Click <strong>New Category</strong> to create one.</div>`,
			);
			return;
		}

		const html = this.nodes.map((node) => this.renderNode(node)).join("");
		$container.html(
			html
				? `<ul class="space-y-1">${html}</ul>`
				: `<div class="text-center py-8 text-mute text-sm">No matching categories.</div>`,
		);
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("input.cat-tree", "#tree-search-input")
			.on("input.cat-tree", "#tree-search-input", function () {
				self.searchTerm = $(this).val() || "";
				self.render();
			});

		$(document)
			.off("click.cat-tree", "#btn-tree-clear-filter")
			.on("click.cat-tree", "#btn-tree-clear-filter", function () {
				self.searchTerm = "";
				self.selectedId = null;
				$("#tree-search-input").val("");
				self.render();
				if (typeof self.onSelect === "function") {
					self.onSelect(null, null);
				}
			});

		$(document)
			.off("click.cat-tree", ".btn-tree-toggle")
			.on("click.cat-tree", ".btn-tree-toggle", function (e) {
				e.stopPropagation();
				const id = Number($(this).data("id"));
				if (self.collapsedIds.has(id)) {
					self.collapsedIds.delete(id);
				} else {
					self.collapsedIds.add(id);
				}
				self.render();
			});

		$(document)
			.off("click.cat-tree", ".btn-tree-select")
			.on("click.cat-tree", ".btn-tree-select", function () {
				const id = Number($(this).data("id"));
				const name = $(this).data("name");
				self.selectedId = self.selectedId === id ? null : id;
				self.render();
				if (typeof self.onSelect === "function") {
					self.onSelect(self.selectedId, self.selectedId ? name : null);
				}
			});

		$(document)
			.off("click.cat-tree", ".btn-tree-add-child")
			.on("click.cat-tree", ".btn-tree-add-child", function (e) {
				e.stopPropagation();
				const parentId = Number($(this).data("id"));
				if (typeof self.onAddChild === "function") {
					self.onAddChild(parentId);
				}
			});
	},
};
