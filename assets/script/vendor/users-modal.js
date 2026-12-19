import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showConfirm,
	requiredForm,
	resetForm,
	formRemoveError,
} from "@amec/webasset/utils";
import { withLock } from "@amec/webasset/lock";
import { changeDataSelect2, clearSelect2 } from "@amec/webasset/select2";
import { escapeHtml, escapeAttribute } from "../utils.js";
import {
	createVendorUser,
	updateVendorUser,
	resetVendorUserPassword,
} from "../service/index.js";
import { formatDateSafe } from "./shared.js";
import { STATUS_CONFIG, normalizeUserStatus } from "./users-table.js";

let selectedUser = null;

export function getSelectedUser() {
	return selectedUser;
}

export function openUserDrawer(user) {
	selectedUser = user;
	const statusKey = normalizeUserStatus(user.USER_STATUS);
	const statusCfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.INACTIVE;
	const positionLabel =
		String(
			user.USER_POSITION || user.USER_ROLE || user.USER_DEPT || "",
		).trim() || "-";

	$("#drawer-user-login").text(user.USER_LOGIN || "-");
	$("#drawer-user-status")
		.removeClass("badge-success badge-warning badge-error badge-ghost")
		.addClass(statusCfg.badge)
		.text(statusCfg.label);
	$("#drawer-user-subtitle").text(
		`${user.VND_NAME || "Registered Vendor"} • Mitsubishi Elevator Asia Co., Ltd. (AMEC)`,
	);
	$("#drawer-user-name").text(user.USER_NAME || "-");
	$("#drawer-user-role").text(positionLabel);
	$("#drawer-user-vndcode").text(user.VND_CODE || "-");
	$("#drawer-user-lastlogin").text(
		user.LAST_LOGIN
			? formatDateSafe(user.LAST_LOGIN, "YYYY-MM-DD HH:mm")
			: "Never",
	);
	$("#drawer-user-vndname").text(user.VND_NAME || "-");
	$("#drawer-user-email").text(user.USER_EMAIL || "-");
	$("#drawer-user-phone").text(user.USER_PHONE || "-");
	$("#drawer-user-dept").text(user.USER_DEPT || positionLabel);

	const $alert = $("#drawer-user-alert");
	if (statusKey === "INACTIVE") {
		$("#drawer-alert-title").text("ACCOUNT SUSPENDED / LOCKED");
		$("#drawer-alert-text").text(
			"This vendor portal account is currently restricted from signing in. Verify authorization before reactivating.",
		);
		$alert.removeClass("hidden").addClass("flex");
	} else if (statusKey === "PENDING") {
		$("#drawer-alert-title").text("ACTIVATION PENDING");
		$("#drawer-alert-text").text(
			"This account has not completed initial sign-in. You may resend a password activation email below.",
		);
		$alert.removeClass("hidden").addClass("flex");
	} else {
		$alert.addClass("hidden").removeClass("flex");
	}

	$("#vendorUserDrawer").removeClass("hidden");
}

export function closeUserDrawer() {
	$("#vendorUserDrawer").addClass("hidden");
}

export function openUserModal(user = null) {
	formRemoveError("#vendorUserForm");

	if (user) {
		$("#modal-user-title").text("Edit Vendor User Account");
		$("#modal-user-id").val(user.USER_ID || "");
		changeDataSelect2("#modal-user-vendor", user.VND_CODE || "");
		$("#modal-user-name").val(user.USER_NAME || "");
		$("#modal-user-login").val(user.USER_LOGIN || "");
		$("#modal-user-email").val(user.USER_EMAIL || "");
		$("#modal-user-phone").val(user.USER_PHONE || "");

		const posVal = String(
			user.USER_POSITION || user.USER_ROLE || user.USER_DEPT || "",
		).trim();
		const $modalRole = $("#modal-user-role");
		if (
			posVal &&
			$modalRole.find(`option[value="${escapeAttribute(posVal)}"]`)
				.length === 0
		) {
			$modalRole.append(
				`<option value="${escapeAttribute(posVal)}">${escapeHtml(posVal)}</option>`,
			);
		}
		changeDataSelect2("#modal-user-role", posVal);
		$("#modal-user-status").val(normalizeUserStatus(user.USER_STATUS));
	} else {
		$("#modal-user-title").text("Provision New Vendor User");
		resetForm("#vendorUserForm");
		$("#modal-user-id").val("");
		clearSelect2("#modal-user-vendor");
		clearSelect2("#modal-user-role");
		$("#modal-user-status").val("PENDING");
	}

	$("#vendorUserModal").removeClass("hidden").addClass("flex");
}

export function closeUserModal() {
	$("#vendorUserModal").addClass("hidden").removeClass("flex");
}

export async function handleResetUserPassword() {
	if (!selectedUser) return;
	const ok = await showConfirm({
		title: "Send Password Reset?",
		message: `Send password reset instructions to ${selectedUser.USER_EMAIL || selectedUser.USER_LOGIN}?`,
		acceptText: "Send Reset Link",
		cancelText: "Cancel",
	});
	if (!ok) return;

	return withLock(async () => {
		try {
			await showLoader();
			await resetVendorUserPassword(selectedUser.USER_ID);
			await showMessage("Password reset link dispatched successfully.");
		} catch (error) {
			console.error(error);
			await showMessage(error.message || "Failed to send password reset.");
		} finally {
			await showLoader({ show: false });
		}
	});
}

export async function handleSubmitUserForm(onSaved) {
	const isValid = await requiredForm("#vendorUserForm");
	if (!isValid) return;

	const id = $("#modal-user-id").val();
	const payload = {
		VND_CODE: $("#modal-user-vendor").val(),
		USER_NAME: $("#modal-user-name").val().trim(),
		USER_LOGIN: $("#modal-user-login").val().trim(),
		USER_EMAIL: $("#modal-user-email").val().trim(),
		USER_PHONE: $("#modal-user-phone").val().trim(),
		USER_ROLE: $("#modal-user-role").val(),
		USER_STATUS: $("#modal-user-status").val(),
	};

	return withLock(async () => {
		try {
			await showLoader();
			if (id) {
				await updateVendorUser(id, payload);
			} else {
				await createVendorUser(payload);
			}
			closeUserModal();
			await onSaved();
		} catch (error) {
			console.error(error);
			await showMessage(
				error.message || "Failed to save vendor user account.",
			);
		} finally {
			await showLoader({ show: false });
		}
	});
}
