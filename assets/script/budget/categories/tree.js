/**
 * Pure tree data helpers + recursive HTML renderer for Category Tree Manager.
 * Pure functions (`buildCategoryTree`, `filterCategoryTree`, `getNodePermissions`) are
 * dependency-free of DOM so they can be unit tested in Node.
 */
import { escapeHtml } from "../../utils.js";
import { scopeBadge } from "../utils/formatters.js";

/**
 * Convert flat category array into sorted recursive tree (`node.children[]`).
 * @param {Array<object>} flat
 */
export function buildCategoryTree(flat = []) {
	const map = new Map();
	flat.forEach((c) => map.set(c.id, { ...c, children: [] }));
	const roots = [];
	map.forEach((node) => {
		if (node.parentId && map.has(node.parentId)) {
			map.get(node.parentId).children.push(node);
		} else {
			roots.push(node);
		}
	});
	const sortNodes = (nodes) => {
		nodes.sort((a, b) => String(a.code).localeCompare(String(b.code)));
		nodes.forEach((n) => sortNodes(n.children));
	};
	sortNodes(roots);
	return roots;
}

/**
 * Filter tree by search text (code/name/glAccountCode) and scope while preserving ancestor paths.
 * Returns `{ roots, matchedIds }` where `matchedIds` are nodes directly matching the filter.
 */
export function filterCategoryTree(roots = [], { search = "", scope = "ALL" } = {}) {
	const q = String(search || "").trim().toLowerCase();
	const hasQuery = Boolean(q || (scope && scope !== "ALL"));
	const matchedIds = new Set();

	const matchesSelf = (node) => {
		const scopeOk = !scope || scope === "ALL" || node.scope === scope;
		if (!scopeOk) return false;
		if (!q) return true;
		return (
			String(node.code || "").toLowerCase().includes(q) ||
			String(node.name || "").toLowerCase().includes(q) ||
			String(node.glAccountCode || "").toLowerCase().includes(q) ||
			String(node.glAccountName || "").toLowerCase().includes(q)
		);
	};

	const walk = (nodes) => {
		const out = [];
		for (const node of nodes) {
			const filteredChildren = walk(node.children || []);
			const selfHit = matchesSelf(node);
			if (selfHit && hasQuery) matchedIds.add(node.id);
			if (selfHit || filteredChildren.length > 0) {
				out.push({ ...node, children: filteredChildren });
			}
		}
		return out;
	};

	return {
		roots: hasQuery ? walk(roots) : roots,
		matchedIds,
		isFiltered: hasQuery,
	};
}

/**
 * Compute per-node action permissions matching backend rules (`budgetMockHandlers.js`).
 */
export function getNodePermissions(user, node) {
	if (!user || !node) return { canAddChild: false, canEdit: false, canToggleActive: false };
	const role = user.role;
	const isAdmin = role === "ADMIN";
	const isAcc = role === "ACCOUNTING";
	const isDept = role === "DEPT";

	let canAddChild = false;
	if (node.isActive) {
		if (isAdmin) {
			canAddChild = true;
		} else if (isAcc) {
			canAddChild = node.scope !== "DEPT";
		} else if (isDept) {
			canAddChild = node.scope === "SHARED_DEF" || (node.scope === "DEPT" && node.ownerDeptId === user.deptId);
		}
	}

	let canEdit = false;
	if (isAdmin) {
		canEdit = true;
	} else if (isAcc) {
		canEdit = node.isMainType || node.scope === "SHARED_DEF" || node.scope === "SHARED_POOL";
	} else if (isDept) {
		canEdit = !node.isMainType && node.scope === "DEPT" && node.ownerDeptId === user.deptId;
	}

	return {
		canAddChild,
		canEdit,
		canToggleActive: canEdit,
	};
}

function ownerLabel(node, org) {
	if (node.scope === "SHARED_POOL" && node.poolOwnerCostCenterId) {
		const cc = org?.costCenters?.find((c) => c.id === node.poolOwnerCostCenterId);
		return cc ? `Pool Owner: ${cc.id} (${cc.name})` : `Pool Owner: ${node.poolOwnerCostCenterId}`;
	}
	if (node.scope === "DEPT" && node.ownerDeptId) {
		const dept = org?.departments?.find((d) => d.id === node.ownerDeptId);
		return dept ? `Dept: ${dept.name}` : `Dept: ${node.ownerDeptId}`;
	}
	return "";
}

/**
 * Render recursive category tree HTML.
 */
export function renderCategoryTree({ roots, expandedIds, matchedIds, isFiltered, user, org }) {
	if (!roots.length) {
		return `<div class="p-8 text-center text-sm text-mute">
			No categories match the current filters.
		</div>`;
	}

	const renderNode = (node, depth = 0) => {
		const hasChildren = (node.children || []).length > 0;
		const isExpanded = isFiltered || expandedIds.has(node.id);
		const perms = getNodePermissions(user, node);
		const indentPx = depth * 24;
		const owner = ownerLabel(node, org);
		const isHit = matchedIds.has(node.id);

		const toggleBtn = hasChildren
			? `<button type="button" class="cat-toggle-btn btn btn-sm btn-ghost px-1 min-h-0 h-7 w-7"
					data-id="${escapeHtml(node.id)}" aria-label="${isExpanded ? "Collapse" : "Expand"}">
					<span class="material-symbols-outlined text-[18px]">${isExpanded ? "expand_more" : "chevron_right"}</span>
				</button>`
			: `<span class="inline-block w-7 text-center text-base-300 font-mono text-xs">•</span>`;

		const mainBadge = node.isMainType
			? `<span class="badge badge-sm badge-primary font-mono font-bold">${escapeHtml(node.mainTypeCode)}</span>`
			: `<span class="font-mono text-sm font-semibold text-secondary">${escapeHtml(node.code)}</span>`;

		const leafBadge =
			node.isLeaf && node.isActive
				? `<span class="badge badge-sm badge-success badge-outline font-mono font-bold">Leaf</span>`
				: "";

		const inactiveBadge = !node.isActive
			? `<span class="badge badge-sm badge-error badge-outline font-mono">INACTIVE</span>`
			: "";

		const glBadge = node.glAccountCode
			? `<span class="badge badge-sm badge-ghost font-mono" title="${escapeHtml(node.glAccountName || "")}">GL: ${escapeHtml(node.glAccountCode)}</span>`
			: node.isLeaf && node.isActive
				? `<span class="badge badge-sm badge-warning badge-outline font-mono">GL Unmapped</span>`
				: "";

		const usageBadge =
			node.isLeaf && node.budgetLineCount > 0
				? `<span class="text-xs font-mono text-mute" title="Existing budget lines">${node.budgetLineCount} plan line(s)</span>`
				: "";

		const actions = [];
		if (perms.canAddChild) {
			actions.push(`<button type="button" class="cat-add-child-btn btn btn-sm btn-outline gap-1" data-id="${escapeHtml(node.id)}" title="Add Sub-Category">
				<span class="material-symbols-outlined text-[16px]">add</span>
				<span class="hidden xl:inline">Child</span>
			</button>`);
		}
		if (perms.canEdit) {
			actions.push(`<button type="button" class="cat-edit-btn btn btn-sm btn-outline gap-1" data-id="${escapeHtml(node.id)}" title="Edit Category">
				<span class="material-symbols-outlined text-[16px]">edit</span>
			</button>`);
		}
		if (perms.canToggleActive) {
			const icon = node.isActive ? "block" : "restore";
			const label = node.isActive ? "Deactivate" : "Reactivate";
			const cls = node.isActive ? "btn-outline hover:btn-error" : "btn-outline hover:btn-success";
			actions.push(`<button type="button" class="cat-toggle-active-btn btn btn-sm ${cls} gap-1" data-id="${escapeHtml(node.id)}" title="${label}">
				<span class="material-symbols-outlined text-[16px]">${icon}</span>
			</button>`);
		}

		const rowBg = !node.isActive
			? "bg-base-200/70 opacity-75"
			: node.isMainType
				? "bg-base-200/50"
				: isHit
					? "bg-warning/10"
					: "bg-base-100";

		const selfHtml = `
			<div class="px-space-md py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 hover:bg-base-200/60 transition-colors ${rowBg}"
				data-node-id="${escapeHtml(node.id)}">
				<div class="flex items-center gap-2 min-w-0" style="padding-left: ${indentPx}px">
					${toggleBtn}
					${mainBadge}
					<span class="text-sm ${node.isMainType ? "font-bold text-primary" : "font-medium text-base-content"} truncate">
						${escapeHtml(node.name)}
					</span>
					${leafBadge}
					${inactiveBadge}
				</div>
				<div class="flex flex-wrap items-center gap-2 shrink-0 pl-9 md:pl-0">
					${scopeBadge(node.scope)}
					${owner ? `<span class="text-xs text-mute font-mono">${escapeHtml(owner)}</span>` : ""}
					${glBadge}
					${usageBadge}
					<div class="flex items-center gap-1 ml-1">
						${actions.join("")}
					</div>
				</div>
			</div>
		`;

		const childrenHtml =
			hasChildren && isExpanded
				? node.children.map((child) => renderNode(child, depth + 1)).join("")
				: "";

		return selfHtml + childrenHtml;
	};

	return roots.map((r) => renderNode(r, 0)).join("");
}
