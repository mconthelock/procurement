import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/purchase-requisitions/purchaser-map`;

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

export async function getPurchaserMappings(params = {}) {
	return fetchUtils({
		url: `${BASE_URL}${buildQuery(params)}`,
		method: "GET",
	});
}

export async function createPurchaserMapping(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updatePurchaserMapping(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function savePurchaserMapping(payload = {}, id = null) {
	return id
		? updatePurchaserMapping(id, payload)
		: createPurchaserMapping(payload);
}

export async function deletePurchaserMapping(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "DELETE",
	});
}
