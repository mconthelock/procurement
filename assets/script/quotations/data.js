import {
	getQuotations,
	getQuotationById,
	createQuotation,
	updateQuotation,
	deleteQuotation,
	submitQuotation,
	approveQuotation,
	rejectQuotation,
	parseQuotationDocument,
	rematchQuotationProducts,
} from "../service/quotations.js";
import { getProducts } from "../service/products.js";

export {
	getQuotations,
	getQuotationById,
	createQuotation,
	updateQuotation,
	deleteQuotation,
	submitQuotation,
	approveQuotation,
	rejectQuotation,
	parseQuotationDocument,
	rematchQuotationProducts,
	getProducts,
};

export const CURRENCY_OPTIONS = [
	{ value: "Bt.", label: "Bt. (THB)" },
	{ value: "USD", label: "USD" },
	{ value: "JPY", label: "JPY" },
	{ value: "EUR", label: "EUR" },
	{ value: "SGD", label: "SGD" },
];
