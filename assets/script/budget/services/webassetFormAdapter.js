/**
 * Phase 7: `@amec/webasset` Documents Form Adapter for `IEBGP_` Budget Approval Forms.
 *
 * - In Mock Mode (`USE_MOCK === true`): delegates directly to `budgetApi.createApprovalForm()`,
 *   which generates a realistic 5-field composite key `{ nno, vorgno, cyear, cyear2, runno }`
 *   and saves to mock `IEBGP_*` tables.
 * - In Real API Mode (`USE_MOCK === false`): calls `createForm()` from `@amec/webasset/api/webform`
 *   to register the Documents Form workflow first, extracts the 5 composite keys, and persists
 *   the normalized `IEBGP_FORM` / `IEBGP_FORM_DETAIL` / `IEBGP_PAYMENT_PLAN` payload via
 *   `POST /api/budget/forms/iebgp`.
 */
import { createForm } from "@amec/webasset/api/webform";
import { USE_MOCK, createApprovalForm } from "./budgetApi.js";

/** TODO(API): Confirm production Documents Form number & org code for IEBGP_ Budget Approval Form. */
const IEBGP_DOC_CONFIG = {
	NFRMNO: 27,
	VORGNO: "000101",
};

/**
 * Create & submit a Documents Form (`IEBGP_`) for a budget plan.
 * @param {{ iebgpPayload:object, user:object }} params
 * @returns {Promise<{ key:{ nno:number|string, vorgno:string, cyear:string, cyear2:string, runno:number|string }, status:string }>}
 */
export async function submitBudgetApprovalForm({ iebgpPayload, user }) {
	if (USE_MOCK) {
		return createApprovalForm(iebgpPayload);
	}

	// TODO(API): Verify `createForm` payload fields (NFRMNO, VORGNO, CYEAR, REQBY, INPUTBY, REMARK, DRAFT)
	// against the production Documents Form definition before cutover.
	const fy = iebgpPayload.header?.fiscal_year || new Date().getFullYear();
	const formRes = await createForm({
		NFRMNO: IEBGP_DOC_CONFIG.NFRMNO,
		VORGNO: IEBGP_DOC_CONFIG.VORGNO,
		CYEAR: String(fy).slice(-2),
		REQBY: user?.empno || "",
		INPUTBY: user?.empno || "",
		REMARK: iebgpPayload.remarks || "",
		DRAFT: "1", // 1 = wait for approval (IN_REVIEW)
	});

	if (!formRes?.status || !formRes?.data) {
		throw new Error(formRes?.message?.message || "Documents Form createForm() failed.");
	}

	const d = formRes.data;
	const key = {
		nno: d.NFRMNO,
		vorgno: d.VORGNO,
		cyear: d.CYEAR,
		cyear2: d.CYEAR2,
		runno: d.NRUNNO,
	};

	// TODO(API): Pass the 5 composite keys from Documents Form to backend `POST /api/budget/forms/iebgp`.
	return createApprovalForm({ ...iebgpPayload, key });
}
