import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/pursys/quotations`;

export async function getQuotations(params = {}) {
	const search = new URLSearchParams();
	Object.entries(params).forEach(([key, value]) => {
		if (value !== undefined && value !== null && String(value).trim() !== "") {
			search.set(key, String(value).trim());
		}
	});
	const qs = search.toString() ? `?${search.toString()}` : "";
	return fetchUtils({
		url: `${BASE_URL}${qs}`,
		method: "GET",
	});
}

export async function getQuotationById(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "GET",
	});
}

export async function createQuotation(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updateQuotation(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function saveQuotation(payload = {}, id = null) {
	return id ? updateQuotation(id, payload) : createQuotation(payload);
}

export async function deleteQuotation(id, requestedBy = "") {
	const qs = requestedBy
		? `?requestedBy=${encodeURIComponent(String(requestedBy).trim())}`
		: "";
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}${qs}`,
		method: "DELETE",
	});
}

export async function submitQuotation(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/submit`,
		method: "POST",
	});
}

export async function approveQuotation(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/approve`,
		method: "POST",
		data,
	});
}

export async function rejectQuotation(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/reject`,
		method: "POST",
		data,
	});
}

export async function parseQuotationDocument(formData) {
	return fetchUtils({
		url: `${BASE_URL}/parse-document`,
		method: "POST",
		data: formData,
		timeout: 180000,
	});
}

export async function rematchQuotationProducts(data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/match-products`,
		method: "POST",
		data,
	});
}
