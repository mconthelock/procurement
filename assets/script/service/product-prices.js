import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/pursys`;

export async function getPricesByProduct(productId, activeOnly = false) {
	const qs = activeOnly ? "?activeOnly=true" : "";
	return fetchUtils({
		url: `${BASE_URL}/products/${encodeURIComponent(productId)}/prices${qs}`,
		method: "GET",
	});
}

export async function getPriceHistoryByProduct(productId) {
	return fetchUtils({
		url: `${BASE_URL}/products/${encodeURIComponent(productId)}/price-history`,
		method: "GET",
	});
}

export async function setPreferredVendorPrice(
	priceId,
	isPreferred,
	syncDefaultVendor = true,
) {
	return fetchUtils({
		url: `${BASE_URL}/product-prices/${encodeURIComponent(priceId)}/preferred`,
		method: "PATCH",
		data: {
			IS_PREFERRED_VENDOR: Boolean(isPreferred),
			syncDefaultVendor: Boolean(syncDefaultVendor),
		},
	});
}

export async function resolveProductPrice(payload = {}) {
	return fetchUtils({
		url: `${BASE_URL}/product-prices/resolve`,
		method: "POST",
		data: payload,
	});
}
