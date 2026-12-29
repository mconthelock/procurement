import $ from "jquery";
import { currentUser } from "@amec/webasset/api/amec";
import { showLoader } from "@amec/webasset/preloader";
import {
	showMessage,
	showErrorMessage,
	showConfirm,
} from "@amec/webasset/utils";
import { can, scopeOf } from "../service/permission.js";
import {
	getPurchaseRequisitionById,
	submitPurchaseRequisition,
	cancelPurchaseRequisition,
	recreatePurchaseRequisition,
} from "../service/purchase-requisitions.js";
import {
	escapeHtml,
	formatMoney,
	getAppBaseUrl,
	getCurrentEmpno,
	renderApprovalGroupBadge,
	renderStatusBadge,
} from "./shared.js";

let detailData = null;
const userCtx = {
	empno: "",
	deptCode: "",
	divCode: "",
};

function isPrCreator(pr) {
	const actor = userCtx.empno || String(getCurrentEmpno() || "").trim();
	if (!actor) return false;
	const creator = String(
		pr?.INPUTER_EMPNO || pr?.REQUESTER_EMPNO || "",
	).trim();
	return creator === actor;
}

function renderStepStatus(cstepst) {
	const map = {
		"3": '<span class="badge badge-sm badge-info font-mono">READY</span>',
		"5": '<span class="badge badge-sm badge-success font-mono">APPROVED</span>',
		"6": '<span class="badge badge-sm badge-error font-mono">REJECTED</span>',
		"9": '<span class="badge badge-sm badge-warning font-mono">RETURNED</span>',
	};
	return map[String(cstepst)] || '<span class="badge badge-sm badge-ghost font-mono">PENDING</span>';
}

function renderDetail(res) {
	detailData = res;
	const { pr, isQuotationExpired, formUrl, flowTree, permissions, splitPrWarning } = res;
	const appBase = getAppBaseUrl();

	const readScope = scopeOf("pr:read");
	if (readScope !== "ALL") {
		const outsideDiv =
			readScope === "DIV" &&
			userCtx.divCode &&
			pr?.DIV_ID &&
			String(pr.DIV_ID).trim() !== userCtx.divCode;
		const outsideDept =
			readScope !== "DIV" &&
			userCtx.deptCode &&
			pr?.COST_CENTER_ID &&
			String(pr.COST_CENTER_ID).trim() !== userCtx.deptCode &&
			String(pr.DEPT_ID || "").trim() !== userCtx.deptCode;
		if (outsideDiv || outsideDept) {
			showErrorMessage("คุณไม่มีสิทธิ์เข้าดูข้อมูล PR ของหน่วยงานอื่น");
			window.location.href = `${appBase}/PurchaseReq`;
			return;
		}
	}

	const allowManage = can("pr:write") && isPrCreator(pr);

	$("#detail-pr-no").text(pr.PR_NO);
	$("#detail-status-badge").html(renderStatusBadge(pr.STATUS));
	$("#detail-group-badge").html(renderApprovalGroupBadge(pr.CURRENT_APPROVAL_GROUP));
	$("#detail-subtitle").text(
		`Quotation ${pr.QUOTATION_NO} • Vendor ${pr.VENDOR_CODE} ${pr.VENDOR_NAME || ""} • Version ${pr.VERSION}`,
	);

	// Warnings
	const warnings = [];
	if (isQuotationExpired) {
		warnings.push(`
			<div class="bg-error/10 border-l-4 border-error p-3 text-sm text-error font-semibold flex items-center gap-2">
				<span class="material-symbols-outlined text-[20px]">warning</span>
				<span>Quotation Expired: ${escapeHtml(pr.QUOTATION_NO)} expired on ${escapeHtml(pr.QUOTATION_VALID_TO)}.</span>
			</div>`);
	}
	if (pr.IS_OVER_BUDGET_WARN) {
		warnings.push(`
			<div class="bg-warning/10 border-l-4 border-warning p-3 text-sm text-primary font-semibold flex items-center gap-2">
				<span class="material-symbols-outlined text-[20px] text-warning">account_balance_wallet</span>
				<span>Over-Budget Warning: One or more items exceed YTD available budget.</span>
			</div>`);
	}
	if (splitPrWarning?.isSuspectedSplit) {
		const relatedSummary = (splitPrWarning.relatedPrs || [])
			.map((r) => `${escapeHtml(r.PR_NO)} (${formatMoney(r.TOTAL_AMOUNT_THB)} THB)`)
			.join(", ");
		warnings.push(`
			<div class="bg-error/10 border-l-4 border-error p-3 text-sm text-error space-y-1">
				<div class="font-bold flex items-center gap-2">
					<span class="material-symbols-outlined text-[20px]">gpp_maybe</span>
					<span>Suspected Split PR: ยอดรวมกับ PR ที่เกี่ยวข้องในรอบ ${splitPrWarning.windowDays} วัน = ${formatMoney(splitPrWarning.combinedTotalThb)} THB (&ge; 100,000 THB) โดยไม่มีเลขที่ Budget Requisition Form</span>
				</div>
				<div class="text-xs font-mono text-primary">Related PR(s): ${relatedSummary}</div>
			</div>`);
	}
	if (warnings.length > 0) {
		$("#detail-warnings").html(warnings.join("")).removeClass("hidden");
	} else {
		$("#detail-warnings").addClass("hidden");
	}

	// Header action buttons
	if (formUrl) {
		$("#btn-open-in-form").attr("href", formUrl).removeClass("hidden");
	} else {
		$("#btn-open-in-form").addClass("hidden");
	}
	if (permissions?.canEdit && allowManage) {
		$("#btn-edit-pr")
			.attr("href", `${appBase}/PurchaseReq/edit/${pr.ID}`)
			.removeClass("hidden");
	} else {
		$("#btn-edit-pr").addClass("hidden");
	}
	$("#btn-detail-submit").toggleClass("hidden", !(permissions?.canSubmit && allowManage));
	$("#btn-detail-cancel").toggleClass("hidden", !(permissions?.canCancel && allowManage));
	$("#btn-detail-recreate").toggleClass("hidden", !(permissions?.canRecreate && allowManage));

	// Summary
	$("#info-form-no").text(pr.FORM_NO || "Not Submitted");
	$("#info-requester").text(pr.REQUESTER_EMPNO);
	$("#info-cost-center").text(pr.COST_CENTER_ID);
	$("#info-pr-date").text(pr.PR_DATE);
	$("#info-req-date").text(pr.REQUIRED_DATE);
	$("#info-buyer").text(pr.ASSIGNED_BUYER_EMPNO || "-");
	$("#info-budget-req-form-no").text(pr.BUDGET_REQ_FORM_NO || "-");
	$("#info-purpose").text(pr.PURPOSE);
	$("#info-qt-no").text(pr.QUOTATION_NO);
	$("#info-qt-valid").text(pr.QUOTATION_VALID_TO);
	const distinctVendors = Array.from(
		new Set(
			(pr.items || [])
				.map((it) => String(it.VENDOR_CODE || pr.VENDOR_CODE || "").trim())
				.filter(Boolean),
		),
	);
	$("#info-vendor").text(
		distinctVendors.length > 1
			? `MULTI-VENDOR (${distinctVendors.length}): ${distinctVendors.join(", ")}`
			: `${pr.VENDOR_CODE} ${pr.VENDOR_NAME || ""}`,
	);
	$("#info-total-thb").text(formatMoney(pr.TOTAL_AMOUNT_THB));

	if (pr.quotation?.DOCUMENT_URL) {
		$("#info-qt-pdf").attr("href", pr.quotation.DOCUMENT_URL).removeClass("hidden");
	}

	// Items
	const itemsHtml = (pr.items || [])
		.map((it) => {
			const catLabel = it.budgetLine?.category
				? `${it.budgetLine.category.CODE} - ${it.budgetLine.category.NAME_TH}`
				: `Line #${it.BUDGET_LINE_ID}`;
			return `
				<tr>
					<td class="text-center font-mono">${it.LINE_NO}</td>
					<td>
						<div class="font-mono font-semibold text-primary">${escapeHtml(it.SKU_SNAPSHOT)}</div>
						<div class="text-xs text-mute">${escapeHtml(it.PRODUCT_NAME_SNAPSHOT)}</div>
					</td>
					<td class="font-mono text-xs text-primary">${escapeHtml(it.VENDOR_CODE || pr.VENDOR_CODE || "-")}</td>
					<td class="text-right font-mono">${Number(it.QUANTITY)}</td>
					<td class="font-mono">${escapeHtml(it.UNIT_CODE)}</td>
					<td class="text-right font-mono">${formatMoney(it.UNIT_PRICE)} ${escapeHtml(it.CURRENCY_CODE)}</td>
					<td class="text-right font-mono font-bold">${formatMoney(it.LINE_TOTAL_THB)}</td>
					<td class="text-xs font-mono">${escapeHtml(catLabel)}</td>
					<td class="text-xs text-mute">${escapeHtml(it.REMARKS || "-")}</td>
				</tr>`;
		})
		.join("");
	$("#detail-items-tbody").html(itemsHtml);

	// Flow Tree
	if (Array.isArray(flowTree) && flowTree.length > 0) {
		const flowHtml = flowTree
			.map(
				(step) => `
				<div class="border border-base-200 p-3 flex items-center justify-between gap-2">
					<div>
						<div class="flex items-center gap-2">
							<span class="font-mono text-xs font-bold text-primary">Step ${escapeHtml(step.CSTEPNO)}</span>
							${renderApprovalGroupBadge(step.CEXTDATA)}
						</div>
						<div class="text-xs font-mono text-mute mt-1">
							Approver: ${escapeHtml(step.VAPVNO)} ${step.VREALAPV ? `(Action by: ${escapeHtml(step.VREALAPV)})` : ""}
						</div>
						${step.VREMARK ? `<div class="text-xs text-secondary mt-1">Remark: ${escapeHtml(step.VREMARK)}</div>` : ""}
					</div>
					<div>${renderStepStatus(step.CSTEPST)}</div>
				</div>`,
			)
			.join("");
		$("#detail-flow-tree").html(flowHtml);
	} else {
		$("#detail-flow-tree").html('<p class="text-mute">Not submitted to Webform yet.</p>');
	}

	// Logs & Diffs
	const logs = pr.logs || [];
	if (logs.length > 0) {
		const logsHtml = logs
			.map((log) => {
				let diffHtml = "";
				if (log.DIFF_SUMMARY_JSON) {
					diffHtml = `<pre class="mt-1 p-2 bg-base-200 text-xs font-mono overflow-x-auto">${escapeHtml(log.DIFF_SUMMARY_JSON)}</pre>`;
				}
				return `
					<div class="border-l-2 border-primary pl-3 py-1">
						<div class="flex items-center justify-between text-xs font-mono">
							<strong class="text-primary">${escapeHtml(log.EVENT_TYPE)} (Rev ${log.REVISION_NO})</strong>
							<span class="text-mute">${escapeHtml(log.SOURCE_APP)} • ${escapeHtml(log.ACTOR_EMPNO)}</span>
						</div>
						${log.REMARK ? `<div class="text-xs text-secondary mt-0.5">${escapeHtml(log.REMARK)}</div>` : ""}
						${diffHtml}
					</div>`;
			})
			.join("");
		$("#detail-logs").html(logsHtml);
	}
}

async function loadDetail() {
	const prId = $("#pr-id").val();
	if (!prId) return;
	showLoader({ show: true });
	try {
		const res = await getPurchaseRequisitionById(prId, getCurrentEmpno());
		renderDetail(res);
	} catch (err) {
		showErrorMessage(err?.message || "Failed to load PR details");
	} finally {
		showLoader({ show: false });
	}
}

$(async function () {
	if (window.appReady) {
		await window.appReady;
	}
	try {
		const u = await currentUser();
		userCtx.empno = String(u?.empno || u?.info?.SEMPNO || "").trim();
		userCtx.deptCode = String(u?.info?.SDEPCODE || "").trim();
		userCtx.divCode = String(u?.info?.SDIVCODE || "").trim();
	} catch {
		userCtx.empno = String(getCurrentEmpno() || "").trim();
	}
	loadDetail();

	$(document).on("click", "#btn-detail-submit", async () => {
		const pr = detailData?.pr;
		if (
			Number(pr?.TOTAL_AMOUNT_THB || 0) >= 100000 &&
			!String(pr?.BUDGET_REQ_FORM_NO || "").trim()
		) {
			showErrorMessage(
				"ยอดเงินรวมตั้งแต่ 100,000 บาทขึ้นไป กรุณากด Edit PR เพื่อระบุเลขที่ Budget Requisition Form ก่อนส่งอนุมัติ",
			);
			return;
		}
		const confirmed = await showConfirm("Submit this PR for 3-group approval?");
		if (!confirmed) return;
		showLoader({ show: true });
		try {
			const actor = getCurrentEmpno() || detailData?.pr?.REQUESTER_EMPNO;
			await submitPurchaseRequisition(detailData.pr.ID, {
				ACTOR_EMPNO: actor,
				SOURCE_APP: "PROCUREMENT",
			});
			showMessage("PR submitted for approval");
			await loadDetail();
		} catch (err) {
			showErrorMessage(err?.message || "Failed to submit PR");
		} finally {
			showLoader({ show: false });
		}
	});

	$(document).on("click", "#btn-detail-cancel", async () => {
		const confirmed = await showConfirm("Cancel this PR and release any committed budget?");
		if (!confirmed) return;
		showLoader({ show: true });
		try {
			const actor = getCurrentEmpno() || detailData?.pr?.REQUESTER_EMPNO;
			await cancelPurchaseRequisition(detailData.pr.ID, {
				ACTOR_EMPNO: actor,
				SOURCE_APP: "PROCUREMENT",
			});
			showMessage("PR cancelled");
			await loadDetail();
		} catch (err) {
			showErrorMessage(err?.message || "Failed to cancel PR");
		} finally {
			showLoader({ show: false });
		}
	});

	$(document).on("click", "#btn-detail-recreate", async () => {
		const confirmed = await showConfirm("Create a new DRAFT PR cloned from this rejected PR?");
		if (!confirmed) return;
		showLoader({ show: true });
		try {
			const actor = getCurrentEmpno() || detailData?.pr?.REQUESTER_EMPNO;
			const cloned = await recreatePurchaseRequisition(detailData.pr.ID, {
				ACTOR_EMPNO: actor,
			});
			showMessage(`Created ${cloned.PR_NO}`);
			window.location.href = `${getAppBaseUrl()}/PurchaseReq/edit/${cloned.ID}`;
		} catch (err) {
			showErrorMessage(err?.message || "Failed to recreate PR");
		} finally {
			showLoader({ show: false });
		}
	});
});
