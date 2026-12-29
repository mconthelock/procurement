/**
 * Add / Edit Category Dialog Modal controller.
 * Uses Select2 (`@amec/webasset/select2`) with `dropdownParent` for Pool Owner selection.
 */
import select2 from "select2";
import "select2/dist/css/select2.min.css";
import "@amec/webasset/css/select2.min.css";
import { setSelect2, destroySelect2 } from "@amec/webasset/select2";
import { showMessage, showErrorMessage, showConfirm } from "@amec/webasset/utils";
import { saveCategory } from "../services/budgetApi.js";
import { initSelect2 } from "../../select2.js";

select2();

let modalOrg = null;
let modalParent = null;
let onSavedCb = null;

function getDialog() {
	return document.getElementById("cat-modal");
}

function closeModal() {
	const dlg = getDialog();
	if (dlg?.open) dlg.close();
}

async function initPoolOwnerSelect(selectedId = "") {
	destroySelect2("#cat-f-pool-owner");
	const options = (modalOrg?.costCenters || []).map((cc) => ({
		id: cc.id,
		text: `${cc.id} — ${cc.name}`,
	}));
	await setSelect2({
		id: "cat-f-pool-owner",
		data: options,
		defaultValue: selectedId || "",
		placeholder: "Select Pool Owner Cost Center",
		dropdownParent: $("#cat-modal"),
	});
}

function syncPoolOwnerVisibility() {
	const isPool = $("#cat-f-scope").val() === "SHARED_POOL";
	$("#cat-f-pool-owner-wrap").toggleClass("hidden", !isPool);
}

/**
 * Open modal in one of 3 modes: "create-main", "create-child", "edit".
 */
export async function openCategoryModal({ mode, node = null, parent = null, user, org, onSaved }) {
	modalOrg = org;
	modalParent = parent;
	onSavedCb = onSaved;

	// Guardrail: Warn & confirm before converting a Leaf node with existing budget lines into a parent
	let confirmConvertLeaf = false;
	if (mode === "create-child" && parent?.isLeaf && parent.budgetLineCount > 0) {
		const ok = await showConfirm({
			title: "Convert Leaf Category to Parent?",
			message: `"${parent.code} ${parent.name}" is currently a Leaf node used in ${parent.budgetLineCount} budget line(s). Adding a child will turn it into a parent roll-up node. Continue?`,
			acceptText: "Yes, Convert & Add Child",
			cancelText: "Cancel",
		});
		if (!ok) return;
		confirmConvertLeaf = true;
	}

	// Reset fields
	$("#cat-f-id").val(mode === "edit" ? node.id : "");
	$("#cat-f-parent-id").val(mode === "create-child" ? parent.id : mode === "edit" ? node.parentId || "" : "");
	$("#cat-f-confirm-convert").val(confirmConvertLeaf ? "1" : "");
	$("#cat-f-code").val("");
	$("#cat-f-name").val(mode === "edit" ? node.name : "");

	// Title & mode-specific controls
	if (mode === "create-main") {
		$("#cat-modal-title").text("New Main Budget Type (2-Char)");
		$("#cat-f-parent-box").addClass("hidden");
		$("#cat-f-code-wrap").removeClass("hidden");
		$("#cat-f-code").prop("required", true);
		$("#cat-f-scope-wrap").addClass("hidden");
		$("#cat-f-scope").val("SHARED_DEF");
	} else if (mode === "create-child") {
		$("#cat-modal-title").text("Add Sub-Category");
		$("#cat-f-parent-box").removeClass("hidden");
		$("#cat-f-parent-label").text(`${parent.code} — ${parent.name}`);
		$("#cat-f-code-wrap").addClass("hidden");
		$("#cat-f-code").prop("required", false);
		$("#cat-f-scope-wrap").removeClass("hidden");

		const $scope = $("#cat-f-scope");
		if (user.role === "DEPT") {
			$scope.val("DEPT").prop("disabled", true);
			$("#cat-f-scope-help").text(`สร้างหมวดย่อยภายใต้แผนกของคุณ (${user.deptId})`);
		} else {
			const defaultScope = parent.scope === "SHARED_POOL" ? "SHARED_POOL" : "SHARED_DEF";
			$scope.val(defaultScope).prop("disabled", false);
			$("#cat-f-scope-help").text("ฝ่ายบัญชีเลือกกำหนดเป็น SHARED_DEF หรือ SHARED_POOL ได้");
		}
	} else {
		$("#cat-modal-title").text(`Edit Category — ${node.code}`);
		$("#cat-f-parent-box").toggleClass("hidden", !parent);
		if (parent) $("#cat-f-parent-label").text(`${parent.code} — ${parent.name}`);
		$("#cat-f-code-wrap").addClass("hidden");
		$("#cat-f-code").prop("required", false);
		$("#cat-f-scope-wrap").removeClass("hidden");
		$("#cat-f-scope").val(node.scope).prop("disabled", true);
		$("#cat-f-scope-help").text("Scope cannot be changed after creation.");
	}

	// Leaf conversion banner inside modal
	if (confirmConvertLeaf) {
		$("#cat-f-leaf-warning").removeClass("hidden");
		$("#cat-f-leaf-warning-text").text(
			`Confirmed: "${parent.code} ${parent.name}" (${parent.budgetLineCount} budget line(s)) will become a parent node.`,
		);
	} else {
		$("#cat-f-leaf-warning").addClass("hidden");
	}

	await initPoolOwnerSelect(mode === "edit" ? node.poolOwnerCostCenterId : "");
	syncPoolOwnerVisibility();

	getDialog()?.showModal();
	await initSelect2("#cat-f-scope");
	$("#cat-f-name").trigger("focus");
}

export function bindCategoryModalEvents() {
	$(document)
		.off("click.catModalClose", "#cat-modal-close, #cat-modal-cancel")
		.on("click.catModalClose", "#cat-modal-close, #cat-modal-cancel", closeModal);

	$(document)
		.off("change.catScope", "#cat-f-scope")
		.on("change.catScope", "#cat-f-scope", syncPoolOwnerVisibility);

	$(document)
		.off("submit.catForm", "#cat-form")
		.on("submit.catForm", "#cat-form", async function (e) {
			e.preventDefault();
			const id = $("#cat-f-id").val() || undefined;
			const parentId = $("#cat-f-parent-id").val() || null;
			const code = $("#cat-f-code").val()?.trim().toUpperCase();
			const name = $("#cat-f-name").val()?.trim();
			const scope = $("#cat-f-scope").val();
			const poolOwnerCostCenterId = scope === "SHARED_POOL" ? $("#cat-f-pool-owner").val() || null : null;
			const confirmConvertLeaf = $("#cat-f-confirm-convert").val() === "1";

			if (!name) {
				showMessage("Category name is required.", "warning");
				return;
			}
			if (!id && !parentId && !/^[A-Z0-9]{2}$/.test(code || "")) {
				showMessage("Main Type code must be exactly 2 alphanumeric characters.", "warning");
				return;
			}
			if (scope === "SHARED_POOL" && !poolOwnerCostCenterId) {
				showMessage("Please select a Pool Owner Cost Center for Shared Pool.", "warning");
				return;
			}

			const $btn = $("#cat-modal-submit").prop("disabled", true);
			try {
				const dto = id
					? { id, name, poolOwnerCostCenterId }
					: {
							parentId,
							mainTypeCode: modalParent?.mainTypeCode,
							code: parentId ? undefined : code,
							name,
							scope,
							poolOwnerCostCenterId,
							confirmConvertLeaf,
						};
				await saveCategory(dto);
				closeModal();
				showMessage(id ? "Category updated." : "Category created.", "success");
				await onSavedCb?.(parentId);
			} catch (err) {
				showErrorMessage(err.message);
			} finally {
				$btn.prop("disabled", false);
			}
		});
}
