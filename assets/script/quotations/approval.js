import $ from "jquery";
import Swal from "sweetalert2";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import {
	submitQuotation,
	approveQuotation,
	rejectQuotation,
	deleteQuotation,
} from "./data.js";
import { extractApiError, getAppEnv } from "./shared.js";

async function resolveCurrentUserCode() {
	try {
		const user = await currentUser();
		return (
			user?.SEMPNO ||
			user?.empno ||
			user?.SNAME ||
			user?.name ||
			"SYSTEM"
		);
	} catch {
		return "SYSTEM";
	}
}

export const approvalController = {
	quotationId: null,
	onStatusChanged: null,

	init({ quotationId, onStatusChanged }) {
		this.quotationId = quotationId;
		this.onStatusChanged = onStatusChanged;
		this.bindEvents();
	},

	setQuotationId(id) {
		this.quotationId = id;
	},

	updateActionBar(status, quotationId) {
		const isNew = !quotationId;
		const isDraft = status === "DRAFT" || isNew;
		const isPending = status === "PENDING";

		$("#btn-qt-save").toggleClass("hidden", !isDraft);
		$("#btn-qt-delete").toggleClass("hidden", isNew || !isDraft);
		$("#btn-qt-submit").toggleClass("hidden", isNew || !isDraft);
		$("#btn-qt-approve").toggleClass("hidden", !isPending);
		$("#btn-qt-reject").toggleClass("hidden", !isPending);
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("click.qt-approval", "#btn-qt-submit")
			.on("click.qt-approval", "#btn-qt-submit", async () => {
				if (!self.quotationId) return;
				const confirmed = await showConfirm({
					title: "Submit for Approval?",
					text: "Once submitted (PENDING), this quotation will be locked for editing until approved or rejected.",
				});
				if (!confirmed?.isConfirmed && confirmed !== true) return;

				showLoader({ show: true });
				try {
					await submitQuotation(self.quotationId);
					showMessage("Quotation submitted for approval", "success");
					if (typeof self.onStatusChanged === "function") {
						await self.onStatusChanged();
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to submit quotation"),
					);
				} finally {
					showLoader({ show: false });
				}
			});

		$(document)
			.off("click.qt-approval", "#btn-qt-approve")
			.on("click.qt-approval", "#btn-qt-approve", async () => {
				if (!self.quotationId) return;
				const confirmed = await showConfirm({
					title: "Approve Quotation & Sync Prices?",
					text: "Approving will activate all line item prices in PRODUCT_PRICES and record immutable snapshots in PRODUCT_PRICE_HISTORY.",
				});
				if (!confirmed?.isConfirmed && confirmed !== true) return;

				showLoader({ show: true });
				try {
					const approver = await resolveCurrentUserCode();
					const res = await approveQuotation(self.quotationId, {
						APPROVED_BY: String(approver),
					});
					const syncedCount = res?.pricingSync?.syncedPrices?.length ?? 0;
					showMessage(
						`Quotation approved (${syncedCount} price record(s) synced to Price Master)`,
						"success",
					);
					if (typeof self.onStatusChanged === "function") {
						await self.onStatusChanged();
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to approve quotation"),
					);
				} finally {
					showLoader({ show: false });
				}
			});

		$(document)
			.off("click.qt-approval", "#btn-qt-reject")
			.on("click.qt-approval", "#btn-qt-reject", async () => {
				if (!self.quotationId) return;
				const prompt = await Swal.fire({
					title: "Reject Quotation",
					input: "textarea",
					inputLabel: "Rejection Reason (Required)",
					inputPlaceholder: "Enter reason for rejecting this quotation...",
					showCancelButton: true,
					confirmButtonText: "Reject Quotation",
					inputValidator: (value) => {
						if (!value || !value.trim()) {
							return "Please provide a rejection reason";
						}
						return null;
					},
				});

				if (!prompt.isConfirmed || !prompt.value) return;

				showLoader({ show: true });
				try {
					const user = await resolveCurrentUserCode();
					await rejectQuotation(self.quotationId, {
						REASON: prompt.value.trim(),
						REJECTED_BY: String(user),
					});
					showMessage("Quotation rejected", "success");
					if (typeof self.onStatusChanged === "function") {
						await self.onStatusChanged();
					}
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to reject quotation"),
					);
				} finally {
					showLoader({ show: false });
				}
			});

		$(document)
			.off("click.qt-approval", "#btn-qt-delete")
			.on("click.qt-approval", "#btn-qt-delete", async () => {
				if (!self.quotationId) return;
				const confirmed = await showConfirm({
					title: "Delete Draft Quotation?",
					text: "Are you sure you want to permanently delete this DRAFT quotation?",
				});
				if (!confirmed?.isConfirmed && confirmed !== true) return;

				showLoader({ show: true });
				try {
					await deleteQuotation(self.quotationId);
					showMessage("Draft quotation deleted", "success");
					window.location.href = `${getAppEnv()}/Quotations`;
				} catch (error) {
					showErrorMessage(
						extractApiError(error, "Failed to delete quotation"),
					);
				} finally {
					showLoader({ show: false });
				}
			});
	},
};
