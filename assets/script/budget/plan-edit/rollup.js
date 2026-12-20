/**
 * Pure Tree Grid Roll-up & Client-Side Excel Import Validation.
 * Kept DOM-free so it can be unit tested directly in Node.
 */
import { sum } from "../utils/fiscalCalendar.js";

/**
 * Flatten categories in DFS tree order with `depth` and `childrenCount`.
 * @param {Array<object>} categories
 */
export function flattenTreeOrder(categories = []) {
	const map = new Map();
	categories.forEach((c) => map.set(c.id, { ...c, children: [] }));
	const roots = [];
	map.forEach((node) => {
		if (node.parentId && map.has(node.parentId)) {
			map.get(node.parentId).children.push(node);
		} else {
			roots.push(node);
		}
	});
	const sortNodes = (arr) => {
		arr.sort((a, b) => String(a.code).localeCompare(String(b.code)));
		arr.forEach((n) => sortNodes(n.children));
	};
	sortNodes(roots);

	const out = [];
	const walk = (nodes, depth = 0) => {
		for (const n of nodes) {
			out.push({ ...n, depth, childCount: n.children.length });
			walk(n.children, depth + 1);
		}
	};
	walk(roots, 0);
	return out;
}

const emptyAgg = () => ({
	y0: Array(12).fill(0),
	y1: Array(12).fill(0),
	y2: 0,
	y3: 0,
	y4: 0,
	y0Total: 0,
	y1Total: 0,
	y1RefTotal: 0,
	hasY1Ref: false,
	fiveYearTotal: 0,
});

/**
 * Compute live Auto-Rollup totals from Leaf lines up to every parent and 2-char Main Type,
 * plus the grand total across all leaves.
 * @param {Array<object>} categories
 * @param {Array<object>} lines
 */
export function computeRollup(categories = [], lines = []) {
	const byId = new Map(categories.map((c) => [c.id, c]));
	const totals = new Map(categories.map((c) => [c.id, emptyAgg()]));
	const grand = emptyAgg();

	const addInto = (agg, line) => {
		for (let i = 0; i < 12; i++) {
			agg.y0[i] += Number(line.y0?.[i]) || 0;
			agg.y1[i] += Number(line.y1?.[i]) || 0;
		}
		agg.y2 += Number(line.y2) || 0;
		agg.y3 += Number(line.y3) || 0;
		agg.y4 += Number(line.y4) || 0;
		if (line.y1RefTotal !== null && line.y1RefTotal !== undefined) {
			agg.y1RefTotal += Number(line.y1RefTotal) || 0;
			agg.hasY1Ref = true;
		}
	};

	lines.forEach((line) => {
		addInto(grand, line);
		let cur = byId.get(line.categoryId);
		while (cur) {
			const agg = totals.get(cur.id);
			if (agg) addInto(agg, line);
			cur = cur.parentId ? byId.get(cur.parentId) : null;
		}
	});

	const finalize = (agg) => {
		agg.y0Total = sum(agg.y0);
		agg.y1Total = sum(agg.y1);
		agg.fiveYearTotal = agg.y0Total + agg.y1Total + agg.y2 + agg.y3 + agg.y4;
		return agg;
	};
	totals.forEach(finalize);
	finalize(grand);

	return { byCategory: totals, grand };
}

/**
 * Client-side Excel import validation report before applying imported rows.
 * Rejects non-leaf edits, rejects locked Actual months, and flags negative/non-numeric values.
 * @param {Array<{ rowNum:number, categoryCode:string, y0:any[], y1:any[], y2:any, y3:any, y4:any, paymentOffset?:any }>} parsedRows
 * @param {{ plan:object, categories:Array<object>, actuals:object, editableYears:string[] }} ctx
 */
export function validateImportedRows(parsedRows = [], { plan, categories = [], actuals = {}, editableYears = ["Y0"] }) {
	const errors = [];
	const catByCode = new Map(categories.map((c) => [String(c.code), c]));
	const existingByCatId = new Map((plan.lines || []).map((l) => [l.categoryId, l]));
	const locked = Number(plan.lockedUntilMonth) || 0;
	const canEditY1 = editableYears.includes("Y1");
	const canEditY24 = editableYears.includes("Y2");
	const updatedByCatId = new Map((plan.lines || []).map((l) => [l.categoryId, JSON.parse(JSON.stringify(l))]));

	const parseNum = (raw, rowNum, catCode, field) => {
		if (raw === "" || raw === null || raw === undefined) return 0;
		const n = Number(String(raw).replace(/,/g, ""));
		if (Number.isNaN(n)) {
			errors.push({ row: rowNum, category: catCode, message: `${field}: non-numeric value "${raw}".` });
			return null;
		}
		if (n < 0) {
			errors.push({ row: rowNum, category: catCode, message: `${field}: negative value (${n}) is not allowed.` });
			return null;
		}
		return n;
	};

	for (const r of parsedRows) {
		const code = String(r.categoryCode || "").trim();
		if (!code) continue;
		const cat = catByCode.get(code);
		if (!cat) {
			errors.push({ row: r.rowNum, category: code, message: "Unknown category code for this plan." });
			continue;
		}
		if (!cat.isLeaf) {
			errors.push({ row: r.rowNum, category: code, message: "Non-leaf parent category cannot be edited (auto-rollup only)." });
			continue;
		}
		const existing = existingByCatId.get(cat.id);
		if (!existing) {
			errors.push({ row: r.rowNum, category: code, message: "Category is not part of this Cost Center's plan." });
			continue;
		}

		const next = updatedByCatId.get(cat.id);
		const catAct = actuals[cat.id] || [];

		// Y0 (12 months)
		if (Array.isArray(r.y0)) {
			for (let m = 1; m <= 12; m++) {
				const v = parseNum(r.y0[m - 1], r.rowNum, code, `Y0 M${m}`);
				if (v === null) continue;
				if (m <= locked) {
					const actVal = Number(catAct[m - 1]) || 0;
					if (Math.abs(v - actVal) > 0.01) {
						errors.push({
							row: r.rowNum,
							category: code,
							message: `Y0 M${m} is locked to Actual (${actVal.toLocaleString()}) and cannot be modified (${v.toLocaleString()}).`,
						});
						continue;
					}
					next.y0[m - 1] = actVal;
				} else {
					next.y0[m - 1] = v;
				}
			}
		}

		// Y1 (12 months)
		if (canEditY1 && Array.isArray(r.y1)) {
			for (let m = 1; m <= 12; m++) {
				const v = parseNum(r.y1[m - 1], r.rowNum, code, `Y1 M${m}`);
				if (v !== null) next.y1[m - 1] = v;
			}
		}

		// Y2 - Y4 (annual)
		if (canEditY24) {
			const v2 = parseNum(r.y2, r.rowNum, code, "Y2");
			const v3 = parseNum(r.y3, r.rowNum, code, "Y3");
			const v4 = parseNum(r.y4, r.rowNum, code, "Y4");
			if (v2 !== null) next.y2 = v2;
			if (v3 !== null) next.y3 = v3;
			if (v4 !== null) next.y4 = v4;
		}

		if (r.paymentOffset !== undefined && r.paymentOffset !== null && r.paymentOffset !== "") {
			const off = Number(r.paymentOffset);
			if (![0, 1, 2, 3].includes(off)) {
				errors.push({ row: r.rowNum, category: code, message: `Payment Offset must be 0, 1, 2, or 3 (got "${r.paymentOffset}").` });
			} else {
				next.paymentOffset = off;
			}
		}
	}

	return {
		valid: errors.length === 0,
		errors,
		lines: [...updatedByCatId.values()],
	};
}
