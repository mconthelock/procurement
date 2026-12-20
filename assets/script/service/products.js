import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/pursys/products`;

export async function getProducts(id = "") {
	const url = id ? `${BASE_URL}/${encodeURIComponent(id)}` : BASE_URL;
	return fetchUtils({ url, method: "GET" });
}

export async function getProductsServerSide(data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/server-side`,
		method: "POST",
		data,
	});
}

export async function getProductsSummary() {
	return fetchUtils({
		url: `${BASE_URL}/summary`,
		method: "GET",
	});
}

export async function createProduct(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updateProduct(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function saveProduct(payload = {}, id = null) {
	return id ? updateProduct(id, payload) : createProduct(payload);
}

export async function updateProductStatus(id, status) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/status`,
		method: "PATCH",
		data: { STATUS: status },
	});
}

export async function deleteProduct(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "DELETE",
	});
}

export async function getProductPrices(productId, activeOnly = false) {
	const qs = activeOnly ? "?activeOnly=true" : "";
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(productId)}/prices${qs}`,
		method: "GET",
	});
}

export async function getProductPriceHistory(productId) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(productId)}/price-history`,
		method: "GET",
	});
}
