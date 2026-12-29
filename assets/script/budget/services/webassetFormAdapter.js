/**
 * `@amec/webasset` Documents Form Adapter for `IEBGP_` Budget Approval Forms.
 *
 * Calls `createForm()` from `@amec/webasset/api/webform` to register the Documents Form
 * workflow first, extracts the 5 composite keys (`NFRMNO, VORGNO, CYEAR, CYEAR2, NRUNNO`),
 * and persists + submits the normalized `IEBGP_` payload via `/webform/ieform/ie-bgp`.
 */
import { createForm } from "@amec/webasset/api/webform";
import { createApprovalForm } from "./budgetApi.js";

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
	const fy = iebgpPayload.header?.fiscal_year || new Date().getFullYear();
	const formRes = await createForm({
		NFRMNO: IEBGP_DOC_CONFIG.NFRMNO,
		VORGNO: IEBGP_DOC_CONFIG.VORGNO,
		CYEAR: String(fy).slice(-2),
		REQBY: user?.empno || "",
		INPUTBY: user?.empno || "",
		REMARK: iebgpPayload.remarks || "",
		DRAFT: "1",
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

	return createApprovalForm({ ...iebgpPayload, key });
}
