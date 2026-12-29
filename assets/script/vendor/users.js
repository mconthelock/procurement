import "@amec/webasset/css/dataTable.min.css";
import { showLoader } from "@amec/webasset/preloader";
import { showMessage } from "@amec/webasset/utils";
import { applyPagePolicy } from "../service/index.js";
import {
	reloadUsers,
	findUserById,
	applyUserFilters,
	setUserStatusTab,
	resetUserFilters,
	updateSelectedCounter,
	exportVendorUsersCsv,
} from "./users-table.js";
import {
	getSelectedUser,
	openUserDrawer,
	closeUserDrawer,
	openUserModal,
	closeUserModal,
	handleResetUserPassword,
	handleDeleteUser,
	handleRetrySync,
	handleSubmitUserForm,
} from "./users-modal.js";

$(document).on("click", ".user-status-tab", function () {
	setUserStatusTab($(this));
});

$(document).on("input", "#user-search", applyUserFilters);
$(document).on(
	"change",
	"#user-vendor-filter, #user-role-filter",
	applyUserFilters,
);

$(document).on("click", "#user-filter-reset", resetUserFilters);

$(document).on("change", "#user-header-checkbox", function () {
	const checked = $(this).is(":checked");
	$("#table tbody .user-row-select").prop("checked", checked);
	updateSelectedCounter();
});

$(document).on("change", ".user-row-select", updateSelectedCounter);

$(document).on("click", "#select-all-users-btn", function () {
	const $master = $("#user-header-checkbox");
	$master.prop("checked", !$master.is(":checked")).trigger("change");
});

$(document).on("click", ".js-open-user-drawer", function () {
	const user = findUserById($(this).data("id"));
	if (user) openUserDrawer(user);
});

$(document).on("click", ".js-close-user-drawer", closeUserDrawer);

$(document).on("click", "#open-create-user-modal", () => openUserModal(null));

$(document).on("click", ".js-edit-user", function () {
	const user = findUserById($(this).data("id"));
	if (user) openUserModal(user);
});

$(document).on("click", ".js-delete-user", function () {
	const user = findUserById($(this).data("id"));
	if (user) handleDeleteUser(user, reloadUsers);
});

$(document).on("click", "#drawer-btn-edit", () => {
	const user = getSelectedUser();
	if (!user) return;
	closeUserDrawer();
	openUserModal(user);
});

$(document).on("click", "#drawer-btn-delete", () => {
	const user = getSelectedUser();
	if (!user) return;
	handleDeleteUser(user, reloadUsers);
});

$(document).on("click", ".js-retry-vusr-sync", function () {
	const reqId = $(this).data("id");
	if (reqId) handleRetrySync(reqId, reloadUsers);
});

$(document).on("click", ".js-close-user-modal", closeUserModal);
$(document).on("click", "#drawer-btn-reset-pw", handleResetUserPassword);

$(document).on("submit", "#vendorUserForm", (e) => {
	e.preventDefault();
	return handleSubmitUserForm(reloadUsers);
});

$(document).on("click", "#export-vendor-users", exportVendorUsersCsv);

$(document).ready(async () => {
	try {
		await showLoader();
		await window.appReady;
		applyPagePolicy("nav-vendors-users");
		await reloadUsers();
	} catch (error) {
		console.error(error);
		await showMessage(
			error.message || "Error initializing Vendor Users page",
		);
	} finally {
		await showLoader({ show: false });
	}
});
