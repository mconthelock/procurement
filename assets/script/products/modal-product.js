import $ from "jquery";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import { showLoader } from "@amec/webasset/preloader";
import { createProduct } from "./data.js";
import {
	extractApiError,
	getAppEnv,
	initCategorySelect2,
} from "./shared.js";

export const modalProduct = {
	flatCategories: [],
	onCreated: null,

	init({ onCreated }) {
		this.onCreated = onCreated;
		this.bindEvents();
	},

	setCategories(flatCategories = []) {
		this.flatCategories = flatCategories;
	},

	getDialog() {
		return document.getElementById("modal-product");
	},

	async open() {
		formRemoveError("#form-modal-product");
		$("#form-modal-product")[0]?.reset();
		$("#prod-modal-unit").val("Pce");
		$("#prod-modal-type").val("GOODS");
		$("#prod-modal-status").val("ACTIVE");

		const dialog = this.getDialog();
		if (dialog && !dialog.open) {
			dialog.showModal();
		}

		await initCategorySelect2({
			selector: "#prod-modal-category",
			flatCategories: this.flatCategories,
			selectedValue: "",
			placeholder: "-- Uncategorized --",
			dropdownParent: "#modal-product",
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
				"click.prod-modal",
				"#btn-close-product-modal, #btn-cancel-product-modal",
			)
			.on(
				"click.prod-modal",
				"#btn-close-product-modal, #btn-cancel-product-modal",
				() => self.close(),
			);

		$(document)
			.off("submit.prod-modal", "#form-modal-product")
			.on("submit.prod-modal", "#form-modal-product", async function (e) {
				e.preventDefault();
				const form = $("#form-modal-product");
				if (!requiredForm(form)) return;

				const catVal = $("#prod-modal-category").val();
				const payload = {
					SKU: ($("#prod-modal-sku").val() || "").trim(),
					NAME: ($("#prod-modal-name").val() || "").trim(),
					UNIT_CODE: ($("#prod-modal-unit").val() || "Pce").trim(),
					PRODUCT_TYPE: $("#prod-modal-type").val() || "GOODS",
					STATUS: $("#prod-modal-status").val() || "ACTIVE",
					CATEGORY_ID: catVal ? Number(catVal) : null,
					DEFAULT_VENDOR_CODE:
						($("#prod-modal-vendor").val() || "").trim() || null,
					DESCRIPTION:
						($("#prod-modal-description").val() || "").trim() || null,
				};

				showLoader({ show: true });
				try {
					const created = await createProduct(payload);
					showMessage("Product created successfully", "success");
					self.close();
					if (typeof self.onCreated === "function") {
						await self.onCreated(created);
					}
					if (created?.ID) {
						window.location.href = `${getAppEnv()}/Products/detail/${encodeURIComponent(created.ID)}`;
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to create product"),
					);
				} finally {
					showLoader({ show: false });
				}
			});
	},
};
