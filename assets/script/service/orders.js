import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const ORDERS_BASE = () => `${process.env.APP_API}/pursys/orders`;

export async function getPurchaseOrders(data = {}) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/search`,
		method: "POST",
		data,
	});
}

export async function searchPurchaseOrderReport(data = {}) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/report`,
		method: "POST",
		data,
	});
}

export async function getPurchaseOrderKpis() {
	return fetchUtils({
		url: `${ORDERS_BASE()}/kpis`,
		method: "GET",
	});
}

export async function getPurchaseOrderDetail(idOrPoNo) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}`,
		method: "GET",
	});
}

export async function getPurchaseOrderAuditLogs(idOrPoNo) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}/audit-logs`,
		method: "GET",
	});
}

export async function getPurchaseOrderReceivings(idOrPoNo) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}/receivings`,
		method: "GET",
	});
}

export async function getPurchaseOrderClaims(ordId) {
	return fetchUtils({
		url: `${process.env.APP_API}/pursys/claims/order/${encodeURIComponent(ordId)}`,
		method: "GET",
	});
}

export async function getPurchaseOrderDebitNotes(ordId) {
	return fetchUtils({
		url: `${process.env.APP_API}/pursys/debit-notes/order/${encodeURIComponent(ordId)}`,
		method: "GET",
	});
}

export async function getPurchaseOrderEdi(idOrPoNo) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}/export/edi`,
		method: "GET",
	});
}

export async function revisePurchaseOrder(id, data = {}) {
	return fetchUtils({
		url: `${ORDERS_BASE()}/${encodeURIComponent(id)}/revise`,
		method: "POST",
		data,
	});
}

export function getPurchaseOrderPdfUrl(idOrPoNo) {
	return `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}/export/pdf`;
}

export function getPurchaseOrderAuditCsvUrl(idOrPoNo) {
	return `${ORDERS_BASE()}/${encodeURIComponent(idOrPoNo)}/audit-logs/export`;
}
