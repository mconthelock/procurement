/**
 * Phase 7: `@amec/webasset` Documents Form Adapter for `IEIBR_` Budget Approval Forms.
 *
 * - In Mock Mode (`USE_MOCK === true`): delegates directly to `budgetApi.createApprovalForm()`,
 *   which generates a realistic 5-field composite key `{ nno, vorgno, cyear, cyear2, runno }`
 *   and saves to mock `IEIBR_*` tables.
 * - In Real API Mode (`USE_MOCK === false`): calls `createForm()` from `@amec/webasset/api/webform`
 *   to register the Documents Form workflow first, extracts the 5 composite keys, and persists
 *   the normalized `IEIBR_FORM` / `IEIBR_FORM_DETAIL` / `IEIBR_PAYMENT_PLAN` payload via
 *   `POST /api/budget/forms/ieibr`.
 */
import { createForm } from "@amec/webasset/api/webform";
import { USE_MOCK, createApprovalForm } from "./budgetApi.js";

/** TODO(API): Confirm production Documents Form number & org code for IEIBR_ Budget Approval Form. */
const IEIBR_DOC_CONFIG = {
	NFRMNO: 27,
	VORGNO: "000101",
};

/**
 * Create & submit a Documents Form (`IEIBR_`) for a budget plan.
 * @param {{ ieibrPayload:object, user:object }} params
 * @returns {Promise<{ key:{ nno:number|string, vorgno:string, cyear:string, cyear2:string, runno:number|string }, status:string }>}
 */
export async function submitBudgetApprovalForm({ ieibrPayload, user }) {
	if (USE_MOCK) {
		return createApprovalForm(ieibrPayload);
	}

	// TODO(API): Verify `createForm` payload fields (NFRMNO, VORGNO, CYEAR, REQBY, INPUTBY, REMARK, DRAFT)
	// against the production Documents Form definition before cutover.
	const fy = ieibrPayload.header?.fiscal_year || new Date().getFullYear();
	const formRes = await createForm({
		NFRMNO: IEIBR_DOC_CONFIG.NFRMNO,
		VORGNO: IEIBR_DOC_CONFIG.VORGNO,
		CYEAR: String(fy).slice(-2),
		REQBY: user?.empno || "",
		INPUTBY: user?.empno || "",
		REMARK: ieibrPayload.remarks || "",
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

	// TODO(API): Pass the 5 composite keys from Documents Form to backend `POST /api/budget/forms/ieibr`.
	return createApprovalForm({ ...ieibrPayload, key });
}
