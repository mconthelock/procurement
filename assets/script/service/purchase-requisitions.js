import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/purchase-requisitions`;
const BUDGET_PLANS_URL = `${process.env.APP_API}/budget/plans`;

function buildQuery(params = {}) {
	const search = new URLSearchParams();
	Object.entries(params).forEach(([key, value]) => {
		if (value !== undefined && value !== null && String(value).trim() !== "") {
			search.set(key, String(value).trim());
		}
	});
	const qs = search.toString();
	return qs ? `?${qs}` : "";
}

export async function getPurchaseRequisitions(params = {}) {
	return fetchUtils({
		url: `${BASE_URL}${buildQuery(params)}`,
		method: "GET",
	});
}

export async function getPurchaseRequisitionById(id, empno = "") {
	const qs = empno ? `?empno=${encodeURIComponent(empno)}` : "";
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}${qs}`,
		method: "GET",
	});
}

export async function previewPrApproval(data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/preview-approval`,
		method: "POST",
		data,
	});
}

export async function createPurchaseRequisition(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updatePurchaseRequisition(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function submitPurchaseRequisition(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/submit`,
		method: "POST",
		data,
	});
}

export async function resubmitPurchaseRequisition(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/resubmit`,
		method: "POST",
		data,
	});
}

export async function cancelPurchaseRequisition(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/cancel`,
		method: "POST",
		data,
	});
}

export async function recreatePurchaseRequisition(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/recreate`,
		method: "POST",
		data,
	});
}

export async function getBudgetPlansByFiscalYear(fiscalYear, costCenterId = "") {
	return fetchUtils({
		url: `${BUDGET_PLANS_URL}${buildQuery({ fiscalYear, costCenterId })}`,
		method: "GET",
	});
}
