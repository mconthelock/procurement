import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const BASE_URL = `${process.env.APP_API}/pursys/categories`;

function buildOwnerQuery(ownerCodes) {
	if (!Array.isArray(ownerCodes) || ownerCodes.length === 0) return "";
	return `?ownerCodes=${encodeURIComponent(ownerCodes.join(","))}`;
}

export async function getCategories(id = "", ownerCodes = null) {
	const url = id
		? `${BASE_URL}/${encodeURIComponent(id)}`
		: `${BASE_URL}${buildOwnerQuery(ownerCodes)}`;
	return fetchUtils({ url, method: "GET" });
}

export async function getCategoryTree(ownerCodes = null) {
	return fetchUtils({
		url: `${BASE_URL}/tree${buildOwnerQuery(ownerCodes)}`,
		method: "GET",
	});
}

export async function getCategoryDescendants(id) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}/descendants`,
		method: "GET",
	});
}

export async function createCategory(data = {}) {
	return fetchUtils({
		url: BASE_URL,
		method: "POST",
		data,
	});
}

export async function updateCategory(id, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}`,
		method: "PATCH",
		data,
	});
}

export async function saveCategories(payload = {}, id = null) {
	return id ? updateCategory(id, payload) : createCategory(payload);
}

export async function deleteCategory(id, force = false) {
	const qs = force ? "?force=true" : "";
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(id)}${qs}`,
		method: "DELETE",
	});
}

export async function getCategoryAttributes(categoryId) {
	if (!categoryId) return [];
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(categoryId)}/attributes`,
		method: "GET",
	});
}

export async function getResolvedCategoryAttributes(categoryId) {
	if (!categoryId) return [];
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(categoryId)}/attributes/resolved`,
		method: "GET",
	});
}

export async function getAttributeFunctions() {
	return fetchUtils({
		url: `${BASE_URL}/attribute-functions`,
		method: "GET",
	});
}

export async function createCategoryAttribute(categoryId, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/${encodeURIComponent(categoryId)}/attributes`,
		method: "POST",
		data,
	});
}

export async function updateCategoryAttribute(attributeId, data = {}) {
	return fetchUtils({
		url: `${BASE_URL}/attributes/${encodeURIComponent(attributeId)}`,
		method: "PATCH",
		data,
	});
}

export async function deleteCategoryAttribute(attributeId) {
	return fetchUtils({
		url: `${BASE_URL}/attributes/${encodeURIComponent(attributeId)}`,
		method: "DELETE",
	});
}
