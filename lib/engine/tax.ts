import type { Deductions } from "./types";

/**
 * Indian personal income tax, FY 2026-27 (AY 2027-28).
 * Budget 2026 (1 Feb 2026) left both regimes' slabs unchanged from FY 2025-26.
 * The Income-tax Act, 2025 replaced the 1961 Act from 1 April 2026; the
 * computation below follows the published slab/rebate figures.
 *
 * Scope: resident individual below 60, salary income. Surcharge is applied
 * without surcharge marginal relief (flagged in the result).
 */

type Slab = readonly [upTo: number, rate: number];

export const NEW_REGIME_SLABS: Slab[] = [
  [400_000, 0],
  [800_000, 0.05],
  [1_200_000, 0.1],
  [1_600_000, 0.15],
  [2_000_000, 0.2],
  [2_400_000, 0.25],
  [Infinity, 0.3],
];

export const OLD_REGIME_SLABS: Slab[] = [
  [250_000, 0],
  [500_000, 0.05],
  [1_000_000, 0.2],
  [Infinity, 0.3],
];

export const STD_DEDUCTION_NEW = 75_000;
export const STD_DEDUCTION_OLD = 50_000;
export const REBATE_NEW_LIMIT = 1_200_000; // taxable income ceiling for 87A rebate
export const REBATE_NEW_MAX = 60_000;
export const REBATE_OLD_LIMIT = 500_000;
export const REBATE_OLD_MAX = 12_500;
export const CESS = 0.04;

export const CAPS = {
  sec80c: 150_000,
  sec80ccd1b: 50_000,
  sec80dSelf: 25_000,
  sec80dParents: 50_000, // senior-citizen parents
  homeLoanInterest: 200_000,
} as const;

export function slabTax(taxable: number, slabs: Slab[]): number {
  let tax = 0;
  let lower = 0;
  for (const [upTo, rate] of slabs) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upTo) - lower) * rate;
    lower = upTo;
  }
  return tax;
}

function surchargeRate(taxable: number, regime: "new" | "old"): number {
  if (taxable > 50_000_000) return regime === "new" ? 0.25 : 0.37;
  if (taxable > 20_000_000) return 0.25;
  if (taxable > 10_000_000) return 0.15;
  if (taxable > 5_000_000) return 0.1;
  return 0;
}

export interface RegimeResult {
  taxable: number;
  baseTax: number;
  rebate: number;
  marginalRelief: number;
  surcharge: number;
  cess: number;
  total: number;
  effectiveRate: number; // on gross
  monthly: number;
}

export function newRegime(gross: number): RegimeResult {
  const taxable = Math.max(0, gross - STD_DEDUCTION_NEW);
  const baseTax = slabTax(taxable, NEW_REGIME_SLABS);
  let rebate = 0;
  let marginalRelief = 0;
  if (taxable <= REBATE_NEW_LIMIT) {
    rebate = Math.min(baseTax, REBATE_NEW_MAX);
  } else {
    // Marginal relief: tax payable cannot exceed income above the ₹12 L threshold.
    const excess = taxable - REBATE_NEW_LIMIT;
    if (baseTax > excess) marginalRelief = baseTax - excess;
  }
  const afterRebate = baseTax - rebate - marginalRelief;
  const surcharge = afterRebate * surchargeRate(taxable, "new");
  const cess = (afterRebate + surcharge) * CESS;
  const total = afterRebate + surcharge + cess;
  return pack(gross, taxable, baseTax, rebate, marginalRelief, surcharge, cess, total);
}

export function clampDeductions(d: Partial<Deductions>): Deductions {
  return {
    sec80c: clamp(d.sec80c, CAPS.sec80c),
    sec80ccd1b: clamp(d.sec80ccd1b, CAPS.sec80ccd1b),
    sec80dSelf: clamp(d.sec80dSelf, CAPS.sec80dSelf),
    sec80dParents: clamp(d.sec80dParents, CAPS.sec80dParents),
    hraExempt: Math.max(0, d.hraExempt ?? 0),
    homeLoanInterest: clamp(d.homeLoanInterest, CAPS.homeLoanInterest),
  };
}

export function totalOldDeductions(d: Partial<Deductions>): number {
  const c = clampDeductions(d);
  return c.sec80c + c.sec80ccd1b + c.sec80dSelf + c.sec80dParents + c.hraExempt + c.homeLoanInterest;
}

export function oldRegime(gross: number, d: Partial<Deductions> = {}): RegimeResult {
  const taxable = Math.max(0, gross - STD_DEDUCTION_OLD - totalOldDeductions(d));
  const baseTax = slabTax(taxable, OLD_REGIME_SLABS);
  const rebate = taxable <= REBATE_OLD_LIMIT ? Math.min(baseTax, REBATE_OLD_MAX) : 0;
  const afterRebate = baseTax - rebate;
  const surcharge = afterRebate * surchargeRate(taxable, "old");
  const cess = (afterRebate + surcharge) * CESS;
  const total = afterRebate + surcharge + cess;
  return pack(gross, taxable, baseTax, rebate, 0, surcharge, cess, total);
}

export interface TaxComparison {
  newRegime: RegimeResult;
  oldRegime: RegimeResult;
  better: "new" | "old";
  saving: number;
  /** Total old-regime deductions at which old regime starts to win (null = never within ₹10 L). */
  breakEvenDeductions: number | null;
  notes: string[];
}

export function compareRegimes(gross: number, d: Partial<Deductions> = {}): TaxComparison {
  const n = newRegime(gross);
  const o = oldRegime(gross, d);
  const better = o.total < n.total ? "old" : "new";
  const notes: string[] = [];
  if (gross - STD_DEDUCTION_NEW <= REBATE_NEW_LIMIT) {
    notes.push("Taxable income is within ₹12 L, so the new-regime rebate brings tax to zero.");
  }
  if (n.marginalRelief > 0) notes.push("Marginal relief applied just above the ₹12 L rebate threshold.");
  if (n.surcharge > 0 || o.surcharge > 0) {
    notes.push("Surcharge applies; surcharge marginal relief is not modelled.");
  }
  return {
    newRegime: n,
    oldRegime: o,
    better,
    saving: Math.abs(n.total - o.total),
    breakEvenDeductions: breakEven(gross),
    notes,
  };
}

/** Smallest total deduction (beyond standard) at which the old regime is cheaper. */
export function breakEven(gross: number): number | null {
  const target = newRegime(gross).total;
  const taxAt = (ded: number) => {
    const taxable = Math.max(0, gross - STD_DEDUCTION_OLD - ded);
    const base = slabTax(taxable, OLD_REGIME_SLABS);
    const rebate = taxable <= REBATE_OLD_LIMIT ? Math.min(base, REBATE_OLD_MAX) : 0;
    const after = base - rebate;
    const s = after * surchargeRate(taxable, "old");
    return (after + s) * (1 + CESS);
  };
  const ceiling = 1_000_000;
  if (taxAt(ceiling) >= target) return null;
  if (taxAt(0) < target) return 0;
  let lo = 0;
  let hi = ceiling;
  while (hi - lo > 100) {
    const mid = (lo + hi) / 2;
    if (taxAt(mid) < target) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 100) * 100;
}

function clamp(v: number | undefined, cap: number) {
  return Math.min(Math.max(0, v ?? 0), cap);
}

function pack(
  gross: number,
  taxable: number,
  baseTax: number,
  rebate: number,
  marginalRelief: number,
  surcharge: number,
  cess: number,
  total: number,
): RegimeResult {
  return {
    taxable,
    baseTax,
    rebate,
    marginalRelief,
    surcharge,
    cess,
    total,
    effectiveRate: gross > 0 ? total / gross : 0,
    monthly: total / 12,
  };
}
