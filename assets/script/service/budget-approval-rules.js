import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/budget/approval-rules`;
const BUDGET_BASE_URL = `${process.env.APP_API}/budget`;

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

export async function getBudgetApprovalRules(params = {}) {
	return fetchUtils({
		url: `${BASE_URL}${buildQuery(params)}`,
		method: "GET",
	});
}

export async function getBudgetApprovalRuleById(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "GET",
	});
}

export async function createBudgetApprovalRule(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updateBudgetApprovalRule(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function saveBudgetApprovalRule(payload = {}, id = null) {
	return id
		? updateBudgetApprovalRule(id, payload)
		: createBudgetApprovalRule(payload);
}

export async function deleteBudgetApprovalRule(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "DELETE",
	});
}

export async function getBudgetMainTypes() {
	return fetchUtils({
		url: `${BUDGET_BASE_URL}/main-types`,
		method: "GET",
	});
}

export async function getBudgetCategoryTree() {
	return fetchUtils({
		url: `${BUDGET_BASE_URL}/categories/tree`,
		method: "GET",
	});
}
