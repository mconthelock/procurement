import $ from "jquery";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { escapeHtml } from "../utils.js";
import { getResolvedCategoryAttributes } from "./data.js";

export const dynamicSpecs = {
	schema: [],
	baseExtra: {},

	async loadForCategory(categoryId, currentValues = {}) {
		this.baseExtra =
			currentValues && typeof currentValues === "object"
				? { ...currentValues }
				: {};

		const $container = $("#dynamic-specs-container");
		// Destroy any previously initialized select2 inside specs container
		$container.find("select.dynamic-spec-select").each(function () {
			if ($(this).hasClass("select2-hidden-accessible")) {
				destroySelect2(`#${this.id}`);
			}
		});

		if (!categoryId) {
			this.schema = [];
			$("#dynamic-specs-count").text("0 fields");
			$container.html(
				`<div class="md:col-span-12 text-sm text-mute py-4 text-center">Select a Category above to load its inherited &amp; category-specific technical attributes.</div>`,
			);
			return;
		}

		$container.html(
			`<div class="md:col-span-12 flex items-center justify-center gap-2 py-4 text-sm text-mute"><span class="loading loading-spinner loading-sm"></span><span>Loading category attributes...</span></div>`,
		);

		const attrs = await getResolvedCategoryAttributes(categoryId);
		this.schema = Array.isArray(attrs) ? attrs : [];
		$("#dynamic-specs-count").text(`${this.schema.length} fields`);

		if (!this.schema.length) {
			$container.html(
				`<div class="md:col-span-12 text-sm text-mute py-4 text-center">No dynamic attributes defined for this category.</div>`,
			);
			return;
		}

		const selectInitQueue = [];
		const html = this.schema
			.map((attr, idx) => {
				const inputId = `dyn-spec-${idx}`;
				const val = this.baseExtra[attr.NAME] ?? "";
				const reqMark = attr.IS_REQUIRED
					? ` <span class="text-error">*</span>`
					: "";
				const reqClass = attr.IS_REQUIRED ? "req" : "";
				const inheritedTag = attr.IS_INHERITED
					? `<span class="badge badge-sm badge-warning font-mono ml-1">Inherited</span>`
					: "";

				let controlHtml = "";
				if (
					attr.DATA_TYPE === "option" &&
					(attr.OPTION_SOURCE === "fixed" ||
						attr.OPTION_SOURCE === "function")
				) {
					const opts = Array.isArray(attr.RESOLVED_OPTIONS)
						? attr.RESOLVED_OPTIONS
						: [];
					const optionsHtml = [
						`<option value="">-- Select ${escapeHtml(attr.NAME)} --</option>`,
						...opts.map(
							(o) =>
								`<option value="${escapeHtml(o.value)}" ${String(val) === String(o.value) ? "selected" : ""}>${escapeHtml(o.label ?? o.value)}</option>`,
						),
					].join("");

					controlHtml = `
						<select id="${inputId}"
								class="dynamic-spec-input dynamic-spec-select select select-sm select-bordered w-full text-sm ${reqClass}"
								data-attr-name="${escapeHtml(attr.NAME)}"
								data-attr-type="option"
								${attr.IS_REQUIRED ? "required" : ""}>
							${optionsHtml}
						</select>
					`;
					selectInitQueue.push({ id: inputId, selected: val });
				} else if (attr.DATA_TYPE === "number") {
					controlHtml = `
						<input type="number"
							   step="any"
							   id="${inputId}"
							   class="dynamic-spec-input input input-sm input-bordered w-full font-mono bg-base-100 text-sm ${reqClass}"
							   data-attr-name="${escapeHtml(attr.NAME)}"
							   data-attr-type="number"
							   value="${escapeHtml(val)}"
							   ${attr.IS_REQUIRED ? "required" : ""} />
					`;
				} else {
					controlHtml = `
						<input type="text"
							   id="${inputId}"
							   class="dynamic-spec-input input input-sm input-bordered w-full bg-base-100 text-sm ${reqClass}"
							   data-attr-name="${escapeHtml(attr.NAME)}"
							   data-attr-type="text"
							   value="${escapeHtml(val)}"
							   ${attr.IS_REQUIRED ? "required" : ""} />
					`;
				}

				return `
					<fieldset class="fieldset md:col-span-4">
						<label for="${inputId}" class="label text-sm font-semibold text-primary flex items-center justify-between">
							<span><span class="font-mono">${escapeHtml(attr.NAME)}</span>${reqMark}</span>
							${inheritedTag}
						</label>
						${controlHtml}
					</fieldset>
				`;
			})
			.join("");

		$container.html(html);

		for (const item of selectInitQueue) {
			await setSelect2({
				element: $(`#${item.id}`),
				placeholder: "-- Select --",
				allowClear: true,
				width: "100%",
			});
			if (item.selected !== "" && item.selected !== null && item.selected !== undefined) {
				$(`#${item.id}`).val(String(item.selected)).trigger("change.select2");
			}
		}
	},

	serialize() {
		const out = { ...this.baseExtra };
		$("#dynamic-specs-container .dynamic-spec-input").each(function () {
			const name = $(this).data("attr-name");
			const type = $(this).data("attr-type");
			const raw = $(this).val();

			if (raw === "" || raw === null || raw === undefined) {
				delete out[name];
				return;
			}
			if (type === "number") {
				const num = Number(raw);
				out[name] = Number.isFinite(num) ? num : raw;
			} else {
				out[name] = String(raw).trim();
			}
		});
		return out;
	},
};
