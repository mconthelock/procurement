import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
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
	deleteVendorUser,
	resetVendorUserPassword,
	retryVendorUserRequestSync,
	can,
} from "../service/index.js";
import { formatDateSafe } from "./shared.js";
import {
	STATUS_CONFIG,
	normalizeUserStatus,
	getVendorNameByCode,
} from "./users-table.js";

let selectedUser = null;

function getCurrentEmpno() {
	return (
		String(
			$("body").attr("empno") ||
				localStorage.getItem("amecUserLogin") ||
				"",
		).trim() || ""
	);
}

function assertManagePermission() {
	if (!can("vendor:manage_users")) {
		showErrorMessage(
			"เฉพาะ Admin / PAD / PUR เท่านั้นที่สามารถเพิ่ม แก้ไข หรือลบผู้ใช้งานคู่ค้าได้",
		);
		return false;
	}
	return true;
}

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

	const hasPending = Boolean(user.PENDING_REQUEST);
	$("#drawer-btn-edit, #drawer-btn-delete")
		.prop("disabled", hasPending)
		.toggleClass("btn-disabled opacity-50", hasPending);

	const $alert = $("#drawer-user-alert");
	if (hasPending) {
		$("#drawer-alert-title").text(
			`PENDING APPROVAL (${user.PENDING_REQUEST.FORM_NO || user.PENDING_REQUEST.ACTION_TYPE})`,
		);
		$("#drawer-alert-text").text(
			"บัญชีนี้มีคำขอเปลี่ยนแปลงที่อยู่ระหว่างรอผู้อนุมัติ (Approver) ตรวจสอบ จึงยังไม่สามารถส่งคำขอซ้ำได้จนกว่าเอกสารเดิมจะเสร็จสิ้น",
		);
		$alert.removeClass("hidden").addClass("flex");
	} else if (statusKey === "INACTIVE") {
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
	if (!assertManagePermission()) return;
	formRemoveError("#vendorUserForm");

	if (user) {
		if (user.PENDING_REQUEST) {
			showMessage(
				`บัญชีนี้มีคำขออนุมัติที่รอดำเนินการอยู่แล้ว (${user.PENDING_REQUEST.FORM_NO || ""})`,
			);
			return;
		}
		$("#modal-user-title").text("Request Edit Vendor User (PUR-VUSR)");
		$("#modal-user-id").val(user.USER_ID || "");
		changeDataSelect2("#modal-user-vendor", user.VND_CODE || "");
		$("#modal-user-name").val(user.USER_NAME || "");
		$("#modal-user-login").val(user.USER_LOGIN || "");
		$("#modal-user-email").val(user.USER_EMAIL || "");
		$("#modal-user-phone").val(user.USER_PHONE || "");
		$("#modal-user-remark").val("");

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
		$("#modal-user-title").text("Request New Vendor User (PUR-VUSR)");
		resetForm("#vendorUserForm");
		$("#modal-user-id").val("");
		$("#modal-user-remark").val("");
		clearSelect2("#modal-user-vendor");
		clearSelect2("#modal-user-role");
		$("#modal-user-status").val("ACTIVE");
	}

	$("#vendorUserModal").removeClass("hidden").addClass("flex");
}

export function closeUserModal() {
	$("#vendorUserModal").addClass("hidden").removeClass("flex");
}

export async function handleResetUserPassword() {
	if (!assertManagePermission()) return;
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
			await showErrorMessage(
				error.message || "Failed to send password reset.",
			);
		} finally {
			await showLoader({ show: false });
		}
	});
}

export async function handleDeleteUser(user, onSaved) {
	if (!assertManagePermission()) return;
	if (!user) return;
	if (user.PENDING_REQUEST) {
		await showMessage(
			`บัญชีนี้มีคำขออนุมัติที่รอดำเนินการอยู่แล้ว (${user.PENDING_REQUEST.FORM_NO || ""})`,
		);
		return;
	}

	const empno = getCurrentEmpno();
	if (!empno) {
		await showErrorMessage("ไม่พบรหัสพนักงานผู้ทำรายการ กรุณาเข้าสู่ระบบใหม่");
		return;
	}

	const ok = await showConfirm({
		title: "สร้างคำขอระงับ/ลบบัญชีคู่ค้า (PUR-VUSR)?",
		message: `ต้องการส่งคำขอระงับการใช้งานบัญชี '${user.USER_LOGIN}' (${user.USER_NAME || ""}) เข้าสู่ขั้นตอนอนุมัติหรือไม่? ข้อมูลในตาราง SCM.USERS จะถูกปรับเป็น Inactive หลังผู้อนุมัติอนุมัติแล้ว`,
		acceptText: "Submit Approval Request",
		cancelText: "Cancel",
	});
	if (!ok) return;

	return withLock(async () => {
		try {
			await showLoader();
			const res = await deleteVendorUser(user.USER_ID, {
				REQUESTER_EMPNO: empno,
				REMARK: `Request deactivate vendor user ${user.USER_LOGIN}`,
			});
			closeUserDrawer();
			await showMessage(
				res?.message ||
					`ส่งคำขอระงับบัญชี (${res?.formNo || "PUR-VUSR"}) เข้าสู่สายอนุมัติแล้ว`,
			);
			await onSaved();
		} catch (error) {
			console.error(error);
			await showErrorMessage(
				error.message || "Failed to submit delete approval request.",
			);
		} finally {
			await showLoader({ show: false });
		}
	});
}

export async function handleRetrySync(requestId, onSaved) {
	if (!assertManagePermission()) return;
	const ok = await showConfirm({
		title: "Retry Sync to SCM.USERS?",
		message: `ต้องการซิงก์คำขอ #${requestId} ที่อนุมัติแล้วไปยังระบบ SCM อีกครั้งหรือไม่?`,
		acceptText: "Retry Sync",
		cancelText: "Cancel",
	});
	if (!ok) return;

	return withLock(async () => {
		try {
			await showLoader();
			await retryVendorUserRequestSync(requestId);
			await showMessage("ซิงก์ข้อมูลไปยังตาราง SCM.USERS เรียบร้อยแล้ว");
			await onSaved();
		} catch (error) {
			console.error(error);
			await showErrorMessage(error.message || "Failed to retry SCM sync.");
		} finally {
			await showLoader({ show: false });
		}
	});
}

export async function handleSubmitUserForm(onSaved) {
	if (!assertManagePermission()) return;
	const isValid = await requiredForm("#vendorUserForm");
	if (!isValid) return;

	const empno = getCurrentEmpno();
	if (!empno) {
		await showErrorMessage("ไม่พบรหัสพนักงานผู้ทำรายการ กรุณาเข้าสู่ระบบใหม่");
		return;
	}

	const id = $("#modal-user-id").val();
	const vndCode = $("#modal-user-vendor").val();
	const payload = {
		VND_CODE: vndCode,
		VND_NAME: getVendorNameByCode(vndCode),
		USER_NAME: $("#modal-user-name").val().trim(),
		USER_LOGIN: $("#modal-user-login").val().trim(),
		USER_EMAIL: $("#modal-user-email").val().trim(),
		USER_PHONE: $("#modal-user-phone").val().trim(),
		USER_ROLE: $("#modal-user-role").val(),
		USER_STATUS: $("#modal-user-status").val(),
		REMARK: $("#modal-user-remark").val().trim(),
		REQUESTER_EMPNO: empno,
	};

	return withLock(async () => {
		try {
			await showLoader();
			const res = id
				? await updateVendorUser(id, payload)
				: await createVendorUser(payload);
			closeUserModal();
			await showMessage(
				res?.message ||
					`สร้างเอกสารขออนุมัติ ${res?.formNo || "PUR-VUSR"} เรียบร้อยแล้ว`,
			);
			await onSaved();
		} catch (error) {
			console.error(error);
			await showErrorMessage(
				error.message || "Failed to submit vendor user approval request.",
			);
		} finally {
			await showLoader({ show: false });
		}
	});
}
