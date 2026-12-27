import $ from "jquery";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { initSelect2, syncSelect2Value } from "../select2.js";
import {
	showMessage,
	showErrorMessage,
	requiredForm,
	formRemoveError,
} from "@amec/webasset/utils";
import { showLoader } from "@amec/webasset/preloader";
import { escapeHtml } from "../utils.js";
import {
	createCategoryAttribute,
	updateCategoryAttribute,
} from "./data.js";
import { extractApiError } from "./shared.js";

export const modalAttribute = {
	categoryId: null,
	registeredFunctions: [],
	fixedOptions: [],
	onSaved: null,

	init({ categoryId, registeredFunctions = [], onSaved }) {
		this.categoryId = categoryId;
		this.registeredFunctions = registeredFunctions;
		this.onSaved = onSaved;
		this.bindEvents();
	},

	setContext({ categoryId, registeredFunctions }) {
		if (categoryId !== undefined) this.categoryId = categoryId;
		if (registeredFunctions !== undefined) {
			this.registeredFunctions = registeredFunctions;
		}
	},

	getDialog() {
		return document.getElementById("modal-attribute");
	},

	syncOptionSourceUI() {
		const source = $("#attr-modal-option-source").val() || "none";
		$("#attr-fixed-options-group").toggleClass("hidden", source !== "fixed");
		$("#attr-function-name-group").toggleClass("hidden", source !== "function");
	},

	renderFixedChips() {
		const $chips = $("#attr-fixed-options-chips");
		if (!this.fixedOptions.length) {
			$chips.html(
				`<span class="text-xs text-mute">No options added yet.</span>`,
			);
		} else {
			$chips.html(
				this.fixedOptions
					.map(
						(val, idx) => `
						<span class="badge badge-sm badge-primary gap-1 font-mono">
							<span>${escapeHtml(val)}</span>
							<button type="button" class="btn-remove-fixed-opt cursor-pointer font-bold" data-index="${idx}" title="Remove">&times;</button>
						</span>
					`,
					)
					.join(""),
			);
		}
		$("#attr-modal-fixed-json").val(JSON.stringify(this.fixedOptions));
	},

	async populateFunctionSelect2(selectedFn = "") {
		const selector = "#attr-modal-function-name";
		const $el = $(selector);
		if ($el.hasClass("select2-hidden-accessible")) {
			destroySelect2(selector);
		}
		$el.empty();
		$el.append(`<option value="">-- Select Registered Function --</option>`);
		this.registeredFunctions.forEach((fnName) => {
			$el.append(
				`<option value="${escapeHtml(fnName)}">${escapeHtml(fnName)}()</option>`,
			);
		});

		await setSelect2({
			element: $el,
			placeholder: "-- Select Registered Function --",
			allowClear: true,
			width: "100%",
			dropdownParent: $("#modal-attribute"),
		});
		$el.val(selectedFn || "").trigger("change");
	},

	async openCreate(prefill = null) {
		formRemoveError("#form-attribute");
		const isOverride = Boolean(prefill && prefill.IS_INHERITED);
		$("#modal-attribute-title").text(
			isOverride
				? `Override Inherited Attribute: ${prefill.NAME}`
				: "Add Dynamic Attribute",
		);
		$("#attr-modal-id").val("");
		$("#attr-modal-name")
			.val(prefill?.NAME || "")
			.prop("readonly", isOverride);
		$("#attr-modal-data-type").val(prefill?.DATA_TYPE || "text");
		$("#attr-modal-option-source").val(prefill?.OPTION_SOURCE || "none");
		$("#attr-modal-required").prop("checked", Boolean(prefill?.IS_REQUIRED));
		$("#attr-fixed-option-input").val("");

		this.fixedOptions = Array.isArray(prefill?.FIXED_OPTIONS)
			? [...prefill.FIXED_OPTIONS]
			: [];
		this.renderFixedChips();
		this.syncOptionSourceUI();

		const dialog = this.getDialog();
		if (dialog && !dialog.open) {
			dialog.showModal();
		}

		await initSelect2("#attr-modal-data-type, #attr-modal-option-source");
		await this.populateFunctionSelect2(prefill?.FUNCTION_NAME || "");
	},

	async openEdit(attr) {
		formRemoveError("#form-attribute");
		$("#modal-attribute-title").text(`Edit Attribute: ${attr.NAME}`);
		$("#attr-modal-id").val(attr.ID);
		$("#attr-modal-name").val(attr.NAME || "").prop("readonly", false);
		$("#attr-modal-data-type").val(attr.DATA_TYPE || "text");
		$("#attr-modal-option-source").val(attr.OPTION_SOURCE || "none");
		$("#attr-modal-required").prop("checked", Boolean(attr.IS_REQUIRED));
		$("#attr-fixed-option-input").val("");

		this.fixedOptions = Array.isArray(attr.FIXED_OPTIONS)
			? [...attr.FIXED_OPTIONS]
			: [];
		this.renderFixedChips();
		this.syncOptionSourceUI();

		const dialog = this.getDialog();
		if (dialog && !dialog.open) {
			dialog.showModal();
		}

		await initSelect2("#attr-modal-data-type, #attr-modal-option-source");
		await this.populateFunctionSelect2(attr.FUNCTION_NAME || "");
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
				"click.attr-modal",
				"#btn-close-attribute-modal, #btn-cancel-attribute-modal",
			)
			.on(
				"click.attr-modal",
				"#btn-close-attribute-modal, #btn-cancel-attribute-modal",
				() => self.close(),
			);

		$(document)
			.off("change.attr-modal", "#attr-modal-option-source")
			.on("change.attr-modal", "#attr-modal-option-source", () => {
				self.syncOptionSourceUI();
			});

		$(document)
			.off("change.attr-modal", "#attr-modal-data-type")
			.on("change.attr-modal", "#attr-modal-data-type", function () {
				const type = $(this).val();
				if (type === "option" && $("#attr-modal-option-source").val() === "none") {
					syncSelect2Value("#attr-modal-option-source", "fixed");
					self.syncOptionSourceUI();
				} else if (type !== "option") {
					syncSelect2Value("#attr-modal-option-source", "none");
					self.syncOptionSourceUI();
				}
			});

		$(document)
			.off("click.attr-modal", "#btn-add-fixed-option")
			.on("click.attr-modal", "#btn-add-fixed-option", () => {
				const val = ($("#attr-fixed-option-input").val() || "").trim();
				if (!val) return;
				if (!self.fixedOptions.includes(val)) {
					self.fixedOptions.push(val);
					self.renderFixedChips();
				}
				$("#attr-fixed-option-input").val("").focus();
			});

		$(document)
			.off("click.attr-modal", ".btn-remove-fixed-opt")
			.on("click.attr-modal", ".btn-remove-fixed-opt", function () {
				const idx = Number($(this).data("index"));
				self.fixedOptions.splice(idx, 1);
				self.renderFixedChips();
			});

		$(document)
			.off("blur.attr-modal", "#attr-modal-fixed-json")
			.on("blur.attr-modal", "#attr-modal-fixed-json", function () {
				const raw = ($(this).val() || "").trim();
				if (!raw) {
					self.fixedOptions = [];
					self.renderFixedChips();
					return;
				}
				try {
					const parsed = JSON.parse(raw);
					if (Array.isArray(parsed)) {
						self.fixedOptions = parsed
							.map((v) => String(v).trim())
							.filter(Boolean);
						self.renderFixedChips();
					} else {
						showErrorMessage("FIXED_OPTIONS must be a JSON array");
					}
				} catch {
					showErrorMessage("Invalid JSON format in Fixed Options");
				}
			});

		$(document)
			.off("submit.attr-modal", "#form-attribute")
			.on("submit.attr-modal", "#form-attribute", async function (e) {
				e.preventDefault();
				const form = $("#form-attribute");
				if (!requiredForm(form)) return;

				const attrId = $("#attr-modal-id").val();
				const optionSource = $("#attr-modal-option-source").val() || "none";
				const payload = {
					NAME: ($("#attr-modal-name").val() || "").trim(),
					DATA_TYPE: $("#attr-modal-data-type").val() || "text",
					IS_REQUIRED: $("#attr-modal-required").is(":checked"),
					OPTION_SOURCE: optionSource,
					FIXED_OPTIONS: null,
					FUNCTION_NAME: null,
				};

				if (optionSource === "fixed") {
					try {
						const parsed = JSON.parse(
							($("#attr-modal-fixed-json").val() || "[]").trim(),
						);
						if (!Array.isArray(parsed) || parsed.length === 0) {
							showErrorMessage(
								"Please provide at least one option for Fixed Options",
							);
							return;
						}
						payload.FIXED_OPTIONS = parsed.map((v) => String(v));
					} catch {
						showErrorMessage("Fixed Options must be a valid JSON array");
						return;
					}
				} else if (optionSource === "function") {
					const fnName = ($("#attr-modal-function-name").val() || "").trim();
					if (!fnName) {
						showErrorMessage("Please select a registered lookup function");
						return;
					}
					payload.FUNCTION_NAME = fnName;
				}

				showLoader({ show: true });
				try {
					if (attrId) {
						await updateCategoryAttribute(attrId, payload);
						showMessage("Attribute updated successfully", "success");
					} else {
						await createCategoryAttribute(self.categoryId, payload);
						showMessage("Attribute created successfully", "success");
					}
					self.close();
					if (typeof self.onSaved === "function") {
						await self.onSaved();
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to save attribute"),
					);
				} finally {
					showLoader({ show: false });
				}
			});
	},
};
