import {
	getCategories,
	getCategoryTree,
	getCategoryDescendants,
	createCategory,
	updateCategory,
	deleteCategory,
	getCategoryAttributes,
	getResolvedCategoryAttributes,
	getAttributeFunctions,
	createCategoryAttribute,
	updateCategoryAttribute,
	deleteCategoryAttribute,
} from "../service/categories.js";

export {
	getCategories,
	getCategoryTree,
	getCategoryDescendants,
	createCategory,
	updateCategory,
	deleteCategory,
	getCategoryAttributes,
	getResolvedCategoryAttributes,
	getAttributeFunctions,
	createCategoryAttribute,
	updateCategoryAttribute,
	deleteCategoryAttribute,
};

export function flattenCategoryTree(nodes = [], parentName = "") {
	const result = [];
	for (const node of nodes) {
		const children = Array.isArray(node.CHILDREN) ? node.CHILDREN : [];
		result.push({
			CATEGORY_ID: node.CATEGORY_ID,
			CATEGORY_NAME: node.CATEGORY_NAME,
			PARENT_ID: node.PARENT_ID ?? null,
			PARENT_NAME: parentName || "-",
			OWNERS: Array.isArray(node.OWNERS) ? node.OWNERS : null,
			EFFECTIVE_OWNERS: Array.isArray(node.EFFECTIVE_OWNERS)
				? node.EFFECTIVE_OWNERS
				: ["ALL"],
			PATH: node.PATH || node.CATEGORY_NAME,
			DEPTH: Number(node.DEPTH ?? 0),
			CHILDREN_COUNT: children.length,
		});
		if (children.length > 0) {
			result.push(...flattenCategoryTree(children, node.CATEGORY_NAME));
		}
	}
	return result;
}

export function collectSubtreeIds(nodes = [], targetId) {
	const found = [];
	const walk = (list, collecting) => {
		for (const node of list) {
			const match = collecting || Number(node.CATEGORY_ID) === Number(targetId);
			if (match) {
				found.push(Number(node.CATEGORY_ID));
			}
			if (Array.isArray(node.CHILDREN) && node.CHILDREN.length > 0) {
				walk(node.CHILDREN, match);
			}
		}
	};
	walk(nodes, false);
	return found;
}
