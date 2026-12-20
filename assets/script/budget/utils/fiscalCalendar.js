/**
 * Fiscal calendar helpers for the Budget module.
 * Fiscal Year = Apr–Mar (M1 = Apr ... M12 = Mar). FY is named by the calendar year it starts in
 * (FY2026 = Apr 2026 – Mar 2027), matching `getFYear()` in `@amec/webasset/utils`.
 *
 * Kept dependency-free on purpose so it can be unit tested in Node (`test/budget/`).
 */

export const FISCAL_MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
export const FISCAL_MONTHS_TH = ["เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.", "ม.ค.", "ก.พ.", "มี.ค."];
export const HORIZON_KEYS = ["Y0", "Y1", "Y2", "Y3", "Y4"];
export const MONTHLY_KEYS = ["Y0", "Y1"];
export const ANNUAL_KEYS = ["Y2", "Y3", "Y4"];
export const PAYMENT_OFFSETS = [0, 1, 2, 3];

/** @param {number} m fiscal month 1..12 */
export const monthLabel = (m, lang = "en") => (lang === "th" ? FISCAL_MONTHS_TH : FISCAL_MONTHS)[m - 1] ?? "";

/** Calendar month (1..12) → fiscal month (1..12). */
export const toFiscalMonth = (calendarMonth) => ((calendarMonth + 8) % 12) + 1;

/** Fiscal month (1..12) → calendar month (1..12). */
export const toCalendarMonth = (fiscalMonth) => ((fiscalMonth + 2) % 12) + 1;

/** Date → { fiscalYear, fiscalMonth } */
export function fiscalPeriodOf(date = new Date()) {
	const d = date instanceof Date ? date : new Date(date);
	const cm = d.getMonth() + 1;
	return {
		fiscalYear: cm < 4 ? d.getFullYear() - 1 : d.getFullYear(),
		fiscalMonth: toFiscalMonth(cm),
	};
}

/** Fiscal (year, month) → calendar { year, month } */
export function toCalendarPeriod(fiscalYear, fiscalMonth) {
	return {
		year: fiscalMonth >= 10 ? fiscalYear + 1 : fiscalYear,
		month: toCalendarMonth(fiscalMonth),
	};
}

/** "FY2026 (Apr 2026 – Mar 2027)" */
export const fiscalYearLabel = (fy, withRange = false) =>
	withRange ? `FY${fy} (Apr ${fy} – Mar ${fy + 1})` : `FY${fy}`;

/** Y-key → actual fiscal year. `horizonYear(2026, "Y2") === 2028` */
export const horizonYear = (baseFy, key) => baseFy + HORIZON_KEYS.indexOf(key);

export const isMonthlyKey = (key) => MONTHLY_KEYS.includes(key);

/** [1..upTo] */
export const ytdMonths = (upTo) => Array.from({ length: Math.max(0, Math.min(12, upTo)) }, (_, i) => i + 1);

/** Sum of a 12-month array from M1 up to (and including) `upTo`. */
export const sumYtd = (months = [], upTo = 12) =>
	months.slice(0, Math.max(0, Math.min(12, upTo))).reduce((a, b) => a + (Number(b) || 0), 0);

export const sum = (arr = []) => arr.reduce((a, b) => a + (Number(b) || 0), 0);

/**
 * Shift a fiscal period by N months, rolling into the next FY when needed.
 * `addMonths(2026, 12, 2)` → `{ fiscalYear: 2027, fiscalMonth: 2 }` (Mar → May next FY).
 */
export function addMonths(fiscalYear, fiscalMonth, offset = 0) {
	const idx = fiscalMonth - 1 + offset;
	return {
		fiscalYear: fiscalYear + Math.floor(idx / 12),
		fiscalMonth: (((idx % 12) + 12) % 12) + 1,
	};
}

/**
 * Auto payment plan from a 12-month usage plan and a payment offset (credit term).
 * Returns rows grouped by payment period, including spillover into the next FY (Apr–Jun).
 * @param {number} fiscalYear FY of the usage months
 * @param {number[]} months 12 monthly usage (PR/PO) amounts
 * @param {number} offset payment offset in months (0..3)
 * @returns {{ fiscalYear:number, fiscalMonth:number, amount:number, isManualOverride:false }[]}
 */
export function autoPaymentPlan(fiscalYear, months = [], offset = 0) {
	const map = new Map();
	months.forEach((amt, i) => {
		const v = Number(amt) || 0;
		if (!v) return;
		const p = addMonths(fiscalYear, i + 1, offset);
		const k = `${p.fiscalYear}-${p.fiscalMonth}`;
		map.set(k, { ...p, amount: (map.get(k)?.amount || 0) + v, isManualOverride: false });
	});
	return [...map.values()].sort((a, b) => a.fiscalYear - b.fiscalYear || a.fiscalMonth - b.fiscalMonth);
}

/**
 * Effective payment plan: manual override rows win over the auto plan when present.
 * @param {{ fiscalYear:number, fiscalMonth:number, amount:number }[]|null} overrides
 */
export function effectivePaymentPlan(fiscalYear, months, offset, overrides = null) {
	if (Array.isArray(overrides) && overrides.length) {
		return overrides.map((o) => ({ ...o, isManualOverride: true }));
	}
	return autoPaymentPlan(fiscalYear, months, offset);
}
