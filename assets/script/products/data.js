import {
	getProducts,
	getProductsServerSide,
	getProductsSummary,
	createProduct,
	updateProduct,
	updateProductStatus,
	deleteProduct,
	getProductPrices,
	getProductPriceHistory,
	uploadProductImages,
} from "../service/products.js";
import {
	getCategoryTree,
	getResolvedCategoryAttributes,
} from "../service/categories.js";
import { setPreferredVendorPrice } from "../service/product-prices.js";
import { flattenCategoryTree } from "../categories/data.js";

export {
	getProducts,
	getProductsServerSide,
	getProductsSummary,
	createProduct,
	updateProduct,
	updateProductStatus,
	deleteProduct,
	getProductPrices,
	getProductPriceHistory,
	uploadProductImages,
	getCategoryTree,
	getResolvedCategoryAttributes,
	setPreferredVendorPrice,
	flattenCategoryTree,
};
