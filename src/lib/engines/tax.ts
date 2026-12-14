/**
 * Indian income tax, FY 2026-27 (AY 2027-28), resident individual below 60, salaried.
 * Slabs as kept unchanged for FY 2026-27 under both regimes (checked 12 Dec 2026).
 * Not covered: capital-gains special rates, marginal relief on surcharge, senior-citizen slabs.
 */
export type Slab = [lo: number, hi: number, rate: number];

export const NEW_REGIME_SLABS: Slab[] = [
  [0, 400_000, 0], [400_000, 800_000, 0.05], [800_000, 1_200_000, 0.1], [1_200_000, 1_600_000, 0.15],
  [1_600_000, 2_000_000, 0.2], [2_000_000, 2_400_000, 0.25], [2_400_000, Infinity, 0.3],
];
export const OLD_REGIME_SLABS: Slab[] = [
  [0, 250_000, 0], [250_000, 500_000, 0.05], [500_000, 1_000_000, 0.2], [1_000_000, Infinity, 0.3],
];
export const LIMITS = {
  stdNew: 75_000, stdOld: 50_000, c80: 150_000, ccd1b: 50_000, d80Self: 25_000, d80Parents: 50_000,
  rebateNewIncome: 1_200_000, rebateNewMax: 60_000, rebateOldIncome: 500_000, rebateOldMax: 12_500, cess: 0.04,
};

export interface TaxInput {
  annualGross: number;
  basicAnnual?: number;      // for HRA exemption
  hraReceived?: number;
  rentPaidAnnual?: number;
  metro?: boolean;
  d80c?: number; d80ccd1b?: number; d80dSelf?: number; d80dParents?: number;
  homeLoanInterest?: number; // section 24(b), old regime, capped at 2L
}

export interface RegimeResult {
  regime: "new" | "old";
  taxable: number;
  slabTax: number;
  rebate: number;
  surcharge: number;
  cess: number;
  total: number;
  monthly: number;
  effectiveRate: number;
  breakdown: { from: number; to: number; rate: number; tax: number }[];
  deductions: { label: string; amount: number }[];
}

export function slabTax(taxable: number, slabs: Slab[]) {
  let tax = 0;
  const breakdown: RegimeResult["breakdown"] = [];
  for (const [lo, hi, rate] of slabs) {
    if (taxable <= lo) break;
    const part = (Math.min(taxable, hi) - lo) * rate;
    tax += part;
    breakdown.push({ from: lo, to: Math.min(taxable, hi), rate, tax: part });
  }
  return { tax, breakdown };
}

function surchargeRate(taxable: number, regime: "new" | "old") {
  if (taxable > 50_000_000) return regime === "new" ? 0.25 : 0.37;
  if (taxable > 20_000_000) return 0.25;
  if (taxable > 10_000_000) return 0.15;
  if (taxable > 5_000_000) return 0.1;
  return 0;
}

export function hraExemption(i: TaxInput): number {
  const hra = i.hraReceived ?? 0, basic = i.basicAnnual ?? 0, rent = i.rentPaidAnnual ?? 0;
  if (hra <= 0 || rent <= 0) return 0;
  return Math.max(0, Math.min(hra, rent - 0.1 * basic, (i.metro ? 0.5 : 0.4) * basic));
}

export function newRegime(i: TaxInput): RegimeResult {
  const taxable = Math.max(0, i.annualGross - LIMITS.stdNew);
  const { tax, breakdown } = slabTax(taxable, NEW_REGIME_SLABS);
  let rebate = 0;
  if (taxable <= LIMITS.rebateNewIncome) rebate = Math.min(tax, LIMITS.rebateNewMax);
  else rebate = Math.max(0, tax - (taxable - LIMITS.rebateNewIncome)); // marginal relief just above 12L
  const afterRebate = tax - rebate;
  const surcharge = afterRebate * surchargeRate(taxable, "new");
  const cess = (afterRebate + surcharge) * LIMITS.cess;
  const total = afterRebate + surcharge + cess;
  return {
    regime: "new", taxable, slabTax: tax, rebate, surcharge, cess, total, monthly: total / 12,
    effectiveRate: i.annualGross > 0 ? total / i.annualGross : 0, breakdown,
    deductions: [{ label: "Standard deduction", amount: LIMITS.stdNew }],
  };
}

export function oldRegime(i: TaxInput): RegimeResult {
  const deductions = [
    { label: "Standard deduction", amount: LIMITS.stdOld },
    { label: "HRA exemption", amount: hraExemption(i) },
    { label: "80C", amount: Math.min(i.d80c ?? 0, LIMITS.c80) },
    { label: "80CCD(1B) NPS", amount: Math.min(i.d80ccd1b ?? 0, LIMITS.ccd1b) },
    { label: "80D self", amount: Math.min(i.d80dSelf ?? 0, LIMITS.d80Self) },
    { label: "80D parents", amount: Math.min(i.d80dParents ?? 0, LIMITS.d80Parents) },
    { label: "Home loan interest 24(b)", amount: Math.min(i.homeLoanInterest ?? 0, 200_000) },
  ].filter((d) => d.amount > 0);
  const taxable = Math.max(0, i.annualGross - deductions.reduce((a, d) => a + d.amount, 0));
  const { tax, breakdown } = slabTax(taxable, OLD_REGIME_SLABS);
  const rebate = taxable <= LIMITS.rebateOldIncome ? Math.min(tax, LIMITS.rebateOldMax) : 0;
  const afterRebate = tax - rebate;
  const surcharge = afterRebate * surchargeRate(taxable, "old");
  const cess = (afterRebate + surcharge) * LIMITS.cess;
  const total = afterRebate + surcharge + cess;
  return {
    regime: "old", taxable, slabTax: tax, rebate, surcharge, cess, total, monthly: total / 12,
    effectiveRate: i.annualGross > 0 ? total / i.annualGross : 0, breakdown, deductions,
  };
}

export function compareRegimes(i: TaxInput) {
  const n = newRegime(i), o = oldRegime(i);
  const better: "new" | "old" = n.total <= o.total ? "new" : "old";
  /** Extra old-regime deductions needed before the old regime wins (0 if it already does). */
  let breakEvenExtra = 0;
  if (better === "new") {
    let lo = 0, hi = i.annualGross;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      const probe = oldTaxForTaxable(Math.max(0, o.taxable - mid));
      if (probe < n.total) hi = mid; else lo = mid;
    }
    breakEvenExtra = hi >= i.annualGross ? Infinity : hi;
  }
  return { new: n, old: o, better, savings: Math.abs(n.total - o.total), breakEvenExtra };
}

function oldTaxForTaxable(taxable: number) {
  const { tax } = slabTax(taxable, OLD_REGIME_SLABS);
  const rebate = taxable <= LIMITS.rebateOldIncome ? Math.min(tax, LIMITS.rebateOldMax) : 0;
  const after = tax - rebate;
  const s = after * surchargeRate(taxable, "old");
  return (after + s) * (1 + LIMITS.cess);
}
