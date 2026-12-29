export const STATUS_CONFIG = {
	DRAFT_APPROVAL: {
		code: 0,
		label: "Draft Approval",
		badge: "badge-ghost",
		group: "APPROVAL",
	},
	PENDING_APPROVAL: {
		code: 10,
		label: "Pending Approval",
		badge: "badge-warning",
		group: "APPROVAL",
	},
	RETURNED: {
		code: 11,
		label: "Returned",
		badge: "badge-error",
		group: "APPROVAL",
	},
	REJECTED: {
		code: 12,
		label: "Rejected",
		badge: "badge-error",
		group: "APPROVAL",
	},
	ISSUED: {
		code: 1,
		label: "Issued",
		badge: "badge-error",
		group: "AWAITING_SUPPLIER",
	},
	READ: {
		code: 2,
		label: "Read by Supplier",
		badge: "badge-info",
		group: "AWAITING_SUPPLIER",
	},
	ACKNOWLEDGED: {
		code: 3,
		label: "Acknowledged",
		badge: "badge-primary",
		group: "IN_PROGRESS",
	},
	PARTIAL_SHIPPED: {
		code: 4,
		label: "Partial Shipped",
		badge: "badge-warning",
		group: "IN_PROGRESS",
	},
	SHIPPED: {
		code: 5,
		label: "Shipped",
		badge: "badge-success",
		group: "COMPLETED",
	},
	CLOSED: {
		code: 6,
		label: "Closed",
		badge: "badge-success",
		group: "COMPLETED",
	},
	CANCELLED: {
		code: 13,
		label: "Cancelled",
		badge: "badge-ghost",
		group: "CANCELLED",
	},
};

export const STATUS_CODE_TO_NAME = Object.fromEntries(
	Object.entries(STATUS_CONFIG).map(([name, cfg]) => [cfg.code, name]),
);

export const REVISABLE_STATUSES = new Set([
	"ISSUED",
	"READ",
	"ACKNOWLEDGED",
	"PARTIAL_SHIPPED",
	"SHIPPED",
]);

export function normalizeStatus(status) {
	if (typeof status === "number" && STATUS_CODE_TO_NAME[status]) {
		return STATUS_CODE_TO_NAME[status];
	}
	const key = String(status ?? "ISSUED")
		.toUpperCase()
		.trim();
	if (STATUS_CONFIG[key]) return key;
	if (!Number.isNaN(Number(key)) && STATUS_CODE_TO_NAME[Number(key)]) {
		return STATUS_CODE_TO_NAME[Number(key)];
	}
	return "ISSUED";
}

export function getStatusGroup(status) {
	const key = normalizeStatus(status);
	return STATUS_CONFIG[key]?.group || "AWAITING_SUPPLIER";
}

export function canReviseOrder(order) {
	if (!order?.id) return false;
	return REVISABLE_STATUSES.has(normalizeStatus(order.status));
}

export function normalizeOrder(raw = {}) {
	const items = Array.isArray(raw.items)
		? raw.items.map((item, idx) => {
				const orderedQty = Number(item.orderedQty ?? item.ORDD_QTY ?? 0);
				const unitPrice = Number(item.unitPrice ?? item.ORDD_PRICE ?? 0);
				const shippedQty = Number(
					item.shippedQty ?? item.ORDD_SHIPPED_QTY ?? 0,
				);
				const receivedQty = Number(
					item.receivedQty ?? item.ORDD_RECEIVED_QTY ?? 0,
				);
				return {
					id: item.id ?? item.ORDD_ID ?? null,
					lineNo: item.lineNo ?? item.ORDD_LINE ?? idx + 1,
					partNo: item.partNo ?? item.ORDD_ITEMCODE ?? item.ORDD_ITEM ?? "",
					description: item.description ?? item.ORDD_DESCRIPTION ?? "",
					extraDesc: item.extraDesc ?? item.ORDD_EXTRADESC ?? null,
					drawingNo: item.drawingNo ?? item.ORDD_DRAWING ?? null,
					boi: item.boi ?? item.ORDD_BOI ?? null,
					orderedQty,
					shippedQty,
					remainingQty:
						item.remainingQty ?? Math.max(0, orderedQty - shippedQty),
					receivedQty,
					unit: item.unit ?? item.ORDD_UNIT ?? "PCS",
					unitPrice,
					lineTotal:
						item.lineTotal ?? Number((orderedQty * unitPrice).toFixed(4)),
					dueDate: item.dueDate ?? "",
					status: item.status ?? item.ORDD_STATUS ?? 1,
					isCancelled: Boolean(item.isCancelled ?? item.ORDD_CANCEL),
					buyerComment: item.buyerComment ?? item.ORDD_BUYERCOMMENT ?? null,
					vendorComment: item.vendorComment ?? item.ORDD_VENDORCOMMENT ?? null,
					shipmentSchedules: Array.isArray(item.shipmentSchedules)
						? item.shipmentSchedules
						: [],
				};
			})
		: [];

	const dueDates = items
		.map((it) => it.dueDate)
		.filter(Boolean)
		.sort();

	const status = normalizeStatus(raw.status ?? raw.statusCode ?? raw.ORD_STATUS);
	const statusCode =
		raw.statusCode ?? raw.ORD_STATUS ?? STATUS_CONFIG[status]?.code ?? 1;

	return {
		id: raw.id ?? raw.ORD_ID ?? null,
		parentOrdId: raw.parentOrdId ?? raw.PARENT_ORD_ID ?? null,
		poNo: raw.poNo ?? raw.ORD_PONO ?? "",
		revision: Number(raw.revision ?? raw.ORD_REVISION ?? 0),
		docRev: Number(raw.docRev ?? raw.ORD_DOCREV ?? 1),
		type: Number(raw.type ?? raw.ORD_TYPE ?? 1),
		issueDate: raw.issueDate ?? "",
		targetDeliveryDate: raw.targetDeliveryDate || dueDates[0] || "",
		refNo: raw.refNo ?? raw.ORD_REFNO ?? null,
		plantCode: raw.plantCode ?? raw.ORD_SHIPTO ?? "",
		shipBy: raw.shipBy ?? raw.ORD_SHIPBY ?? null,
		dockGate: raw.dockGate ?? "Gate B Dock",
		currency: raw.currency ?? raw.ORD_CURRENCY ?? "THB",
		paymentTerms: raw.paymentTerms ?? raw.ORD_PAYMENT ?? null,
		tradeTerms: raw.tradeTerms ?? raw.ORD_TRADE ?? null,
		vendorCode: raw.vendorCode ?? raw.VENDORCODE ?? "",
		vendorId: raw.vendorId ?? raw.VENDOR ?? null,
		buyerCode: raw.buyerCode ?? raw.BUYERCODE ?? null,
		buyerName: raw.buyerName ?? raw.BUYER ?? raw.buyerCode ?? "",
		totalAmount: Number(raw.totalAmount ?? raw.ORD_AMOUNT ?? 0),
		status,
		statusCode,
		isClosed: Boolean(raw.isClosed ?? raw.ORD_CLOSED),
		isLatest: raw.isLatest !== undefined ? Boolean(raw.isLatest) : true,
		isRead: Boolean(raw.isRead ?? raw.FIRST_READ_AT),
		firstReadAt: raw.firstReadAt ?? raw.FIRST_READ_AT ?? null,
		acknowledgedAt: raw.acknowledgedAt ?? raw.ACKNOWLEDGED_AT ?? null,
		approvedAt: raw.approvedAt ?? raw.APPROVED_AT ?? null,
		approvedBy: raw.approvedBy ?? raw.APPROVED_BY ?? null,
		buyerComment: raw.buyerComment ?? raw.ORD_BUYERCOMMENT ?? null,
		vendorComment: raw.vendorComment ?? raw.ORD_VENDORCOMMENT ?? null,
		wfFormKey: raw.wfFormKey || null,
		itemCount: raw.itemCount ?? items.length,
		items,
		asns: Array.isArray(raw.asns) ? raw.asns : [],
	};
}

export function getOrderItems(order) {
	return Array.isArray(order?.items) ? order.items : [];
}

export function summarizeOrderItems(order) {
	const items = getOrderItems(order);
	const primary = items[0] || {
		lineNo: 1,
		partNo: "-",
		description: "-",
		drawingNo: null,
		orderedQty: 0,
		shippedQty: 0,
		receivedQty: 0,
		unit: "PCS",
		unitPrice: 0,
		lineTotal: 0,
	};
	const extraCount = Math.max(0, items.length - 1);
	const totalQty = items.reduce(
		(acc, item) => acc + Number(item.orderedQty || 0),
		0,
	);
	const totalShipped = items.reduce(
		(acc, item) => acc + Number(item.shippedQty || 0),
		0,
	);
	const totalReceived = items.reduce(
		(acc, item) => acc + Number(item.receivedQty || 0),
		0,
	);
	const units = [
		...new Set(items.map((item) => String(item.unit || "PCS").toUpperCase())),
	];
	const hasMixedUnits = units.length > 1;
	const sharedUnit = units[0] || "PCS";

	return {
		items,
		primary,
		lineCount: items.length || Number(order?.itemCount || 0),
		extraCount,
		totalQty,
		totalShipped,
		totalReceived,
		hasMixedUnits,
		sharedUnit,
	};
}

export function formatWebformKey(wfFormKey) {
	if (!wfFormKey || !wfFormKey.NRUNNO) return "";
	return `${wfFormKey.NFRMNO || ""}-${wfFormKey.CYEAR2 || wfFormKey.CYEAR || ""}-${String(wfFormKey.NRUNNO).padStart(6, "0")}`;
}

export function getDetailUrl(orderOrId) {
	const key =
		typeof orderOrId === "object"
			? orderOrId?.id || orderOrId?.poNo || ""
			: orderOrId || "";
	return `${process.env.APP_ENV}/orders/detail/${encodeURIComponent(key)}`;
}

export function formatCurrency(amount, currency = "THB") {
	const num = Number(amount || 0);
	const symbol = currency === "USD" ? "$" : currency === "JPY" ? "¥" : "฿";
	return `${symbol}${num.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;
}

export function formatCompactCurrency(amount) {
	const num = Number(amount || 0);
	if (num >= 1_000_000) {
		return `฿${(num / 1_000_000).toFixed(2)}M THB`;
	}
	return `฿${num.toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	})} THB`;
}

export function triggerFileDownload(url) {
	window.open(url, "_blank", "noopener");
}
