import $ from "jquery";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import { showLoader } from "@amec/webasset/preloader";
import { createCategory, updateCategory, collectSubtreeIds } from "./data.js";
import { extractApiError, initParentCategorySelect2 } from "./shared.js";

export const modalCategory = {
	treeNodes: [],
	flatCategories: [],
	onSaved: null,

	init({ onSaved }) {
		this.onSaved = onSaved;
		this.bindEvents();
	},

	setCategories(treeNodes = [], flatCategories = []) {
		this.treeNodes = treeNodes;
		this.flatCategories = flatCategories;
	},

	getDialog() {
		return document.getElementById("modal-category");
	},

	async openCreate(defaultParentId = "") {
		formRemoveError("#form-category");
		$("#modal-category-title").text("New Category");
		$("#cat-modal-id").val("");
		$("#cat-modal-name").val("");

		const dialog = this.getDialog();
		if (dialog && !dialog.open) {
			dialog.showModal();
		}

		await initParentCategorySelect2({
			selector: "#cat-modal-parent",
			flatCategories: this.flatCategories,
			excludeIds: [],
			selectedValue: defaultParentId ? String(defaultParentId) : "",
			dropdownParent: "#modal-category",
		});
	},

	async openEdit(category) {
		formRemoveError("#form-category");
		$("#modal-category-title").text(
			`Edit Category #${category.CATEGORY_ID}`,
		);
		$("#cat-modal-id").val(category.CATEGORY_ID);
		$("#cat-modal-name").val(category.CATEGORY_NAME || "");

		const dialog = this.getDialog();
		if (dialog && !dialog.open) {
			dialog.showModal();
		}

		const excludeIds = collectSubtreeIds(
			this.treeNodes,
			category.CATEGORY_ID,
		);
		await initParentCategorySelect2({
			selector: "#cat-modal-parent",
			flatCategories: this.flatCategories,
			excludeIds,
			selectedValue: category.PARENT_ID ? String(category.PARENT_ID) : "",
			dropdownParent: "#modal-category",
		});
	},

	close() {
		const dialog = this.getDialog();
		if (dialog && dialog.open) {
			dialog.close();
		}
	},

	bindEvents() {
		const self = this;

		$(document)
			.off(
				"click.cat-modal",
				"#btn-close-category-modal, #btn-cancel-category-modal",
			)
			.on(
				"click.cat-modal",
				"#btn-close-category-modal, #btn-cancel-category-modal",
				() => self.close(),
			);

		$(document)
			.off("submit.cat-modal", "#form-category")
			.on("submit.cat-modal", "#form-category", async function (e) {
				e.preventDefault();
				const form = $("#form-category");
				if (!requiredForm(form)) return;

				const id = $("#cat-modal-id").val();
				const name = ($("#cat-modal-name").val() || "").trim();
				const parentVal = $("#cat-modal-parent").val();
				const payload = {
					CATEGORY_NAME: name,
					PARENT_ID: parentVal ? Number(parentVal) : null,
				};

				showLoader({ show: true });
				try {
					if (id) {
						await updateCategory(id, payload);
						showMessage("Category updated successfully", "success");
					} else {
						await createCategory(payload);
						showMessage("Category created successfully", "success");
					}
					self.close();
					if (typeof self.onSaved === "function") {
						await self.onSaved();
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to save category"),
					);
				} finally {
					showLoader({ show: false });
				}
			});
	},
};
