import { fetchUtils } from "@amec/webasset/api/fetch-utils";

const RECEIVING_BASE = () => `${process.env.APP_API}/pursys/receiving`;

export async function searchReceivings(data = {}) {
	return fetchUtils({
		url: `${RECEIVING_BASE()}/search`,
		method: "POST",
		data,
	});
}

export async function getReceivingKpis(deptCode = "") {
	const qs = deptCode ? `?deptCode=${encodeURIComponent(deptCode)}` : "";
	return fetchUtils({
		url: `${RECEIVING_BASE()}/kpis${qs}`,
		method: "GET",
	});
}

export async function getReceivingDetail(id) {
	return fetchUtils({
		url: `${RECEIVING_BASE()}/${encodeURIComponent(id)}`,
		method: "GET",
	});
}

export async function syncAs400Receivings(actorEmpNo = "") {
	return fetchUtils({
		url: `${RECEIVING_BASE()}/sync/as400`,
		method: "POST",
		data: actorEmpNo ? { actorEmpNo } : {},
	});
}
