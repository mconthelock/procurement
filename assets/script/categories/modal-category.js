import $ from "jquery";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import { showLoader } from "@amec/webasset/preloader";
import { createCategory, updateCategory, collectSubtreeIds } from "./data.js";
import {
	extractApiError,
	initParentCategorySelect2,
	initCategoryOwnersSelect2,
} from "./shared.js";
import { can, applyPagePolicy } from "../service/permission.js";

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

	syncRootConstraints(allowRoot) {
		$("#cat-modal-parent-req").toggleClass("hidden", allowRoot);
		$("#cat-modal-parent-help").text(
			allowRoot
				? "Leave empty to create a top-level root category. Circular parent references are blocked automatically."
				: "สิทธิ์ของคุณสามารถเพิ่มได้เฉพาะหมวดย่อย กรุณาเลือก Parent Category",
		);
	},

	async openCreate(defaultParentId = "") {
		const allowRoot = can("category:write_root");
		if (!allowRoot && !can("category:write_sub")) {
			showErrorMessage("คุณไม่มีสิทธิ์สร้างหมวดหมู่สินค้า");
			return;
		}

		formRemoveError("#form-category");
		$("#modal-category-title").text(
			allowRoot ? "New Category" : "New Sub-Category",
		);
		$("#cat-modal-id").val("");
		$("#cat-modal-name").val("");
		this.syncRootConstraints(allowRoot);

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
			allowRoot,
		});

		if (allowRoot) {
			await initCategoryOwnersSelect2({
				selector: "#cat-modal-owners",
				selectedValues: defaultParentId ? [] : ["ALL"],
				dropdownParent: "#modal-category",
				disabled: false,
			});
		}
		applyPagePolicy();
	},

	async openEdit(category) {
		const allowRoot = can("category:write_root");
		const isRootCat = category.PARENT_ID == null;
		if (isRootCat && !allowRoot) {
			showErrorMessage("เฉพาะ Admin / PAD เท่านั้นที่สามารถแก้ไขหมวด Root ได้");
			return;
		}
		if (!allowRoot && !can("category:write_sub")) {
			showErrorMessage("คุณไม่มีสิทธิ์แก้ไขหมวดหมู่สินค้า");
			return;
		}

		formRemoveError("#form-category");
		$("#modal-category-title").text(
			`Edit Category #${category.CATEGORY_ID}`,
		);
		$("#cat-modal-id").val(category.CATEGORY_ID);
		$("#cat-modal-name").val(category.CATEGORY_NAME || "");
		this.syncRootConstraints(allowRoot);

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
			allowRoot,
		});

		if (allowRoot) {
			await initCategoryOwnersSelect2({
				selector: "#cat-modal-owners",
				selectedValues: Array.isArray(category.OWNERS)
					? category.OWNERS
					: [],
				dropdownParent: "#modal-category",
				disabled: false,
			});
		}
		applyPagePolicy();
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

				const allowRoot = can("category:write_root");
				const id = $("#cat-modal-id").val();
				const name = ($("#cat-modal-name").val() || "").trim();
				const parentVal = $("#cat-modal-parent").val();

				if (!allowRoot && !parentVal) {
					showErrorMessage(
						"กรุณาเลือก Parent Category (สิทธิ์ของคุณสร้างได้เฉพาะหมวดย่อย)",
					);
					return;
				}

				const payload = {
					CATEGORY_NAME: name,
					PARENT_ID: parentVal ? Number(parentVal) : null,
				};

				if (allowRoot) {
					const ownersVal = $("#cat-modal-owners").val();
					payload.OWNERS =
						Array.isArray(ownersVal) && ownersVal.length > 0
							? ownersVal
							: null;
				}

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
