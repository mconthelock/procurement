import $ from "jquery";
import select2 from "select2";
import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";

select2();

/**
 * Initialize or re-initialize Select2 on one or more `<select>` elements using `@amec/webasset/select2`.
 * Automatically handles:
 * - destroying prior Select2 instance before re-init
 * - `dropdownParent` for selects inside `<dialog>` modals
 * - `emptyValue: false` so existing `<option value="">` options are not duplicated
 * - `clear` enabled when an empty `<option value="">` exists, disabled otherwise
 * - width matching (`"100%"` for `w-full`, `"resolve"` otherwise)
 */
export async function initSelect2(selector, options = {}) {
	const $els = typeof selector === "string" ? $(selector) : $(selector);
	if (!$els.length) return $els;

	for (const el of $els.toArray()) {
		const $el = $(el);
		if (!$el.is("select")) continue;

		if ($el.hasClass("select2-hidden-accessible")) {
			await destroySelect2($el);
		}

		const $dialog = $el.closest("dialog");
		const hasEmptyOption = $el.find('option[value=""]').length > 0;
		const firstOptionText = $el.find("option").first().text().trim();

		const {
			placeholder = hasEmptyOption
				? firstOptionText
				: ($el.attr("placeholder") || "Please select"),
			clear = hasEmptyOption,
			emptyValue = false,
			width = $el.hasClass("w-full") ? "100%" : "resolve",
			dropdownParent = $dialog.length ? $dialog : undefined,
			...rest
		} = options;

		await setSelect2({
			element: $el,
			placeholder,
			clear,
			emptyValue,
			width,
			...(dropdownParent ? { dropdownParent } : {}),
			...rest,
		});
	}

	return $els;
}

/**
 * Sync a Select2 element's displayed value without firing external `change` listeners.
 */
export function syncSelect2Value(selector, value) {
	const $el = typeof selector === "string" ? $(selector) : $(selector);
	if (!$el.length) return $el;
	$el.val(value ?? "");
	if ($el.hasClass("select2-hidden-accessible")) {
		$el.trigger("change.select2");
	}
	return $el;
}

export { setSelect2, destroySelect2 };
