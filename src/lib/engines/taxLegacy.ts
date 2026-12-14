/**
 * Exact port of the original Streamlit app's _tax_calc, kept only so tests can prove the port is
 * faithful (Phase 0 fixtures). The app uses tax.ts, which fixes two errors in the original:
 * it used pre-2025 new-regime slabs (3L/7L/10L/12L/15L) and a 7L rebate threshold.
 */
const NEW: [number, number, number][] = [[0, 300_000, 0], [300_001, 700_000, 0.05], [700_001, 1_000_000, 0.1], [1_000_001, 1_200_000, 0.15], [1_200_001, 1_500_000, 0.2], [1_500_001, Infinity, 0.3]];
const OLD: [number, number, number][] = [[0, 250_000, 0], [250_001, 500_000, 0.05], [500_001, 1_000_000, 0.2], [1_000_001, Infinity, 0.3]];

export function legacyTax(annualIncome: number, d: Record<string, number> = {}) {
  const c = (slabs: typeof NEW, taxable: number) => {
    let tax = 0;
    for (const [lo, hi, rate] of slabs) { if (taxable <= lo) break; tax += (Math.min(taxable, hi) - lo) * rate; }
    return tax;
  };
  const d80c = Math.min(d["80c"] ?? 0, 150_000), d1b = Math.min(d["80ccd1b"] ?? 0, 50_000);
  const ds = Math.min(d["80d_self"] ?? 0, 25_000), dp = Math.min(d["80d_parents"] ?? 0, 50_000), hra = d["hra"] ?? 0;
  const taxable_new = Math.max(0, annualIncome - 75_000);
  let tax_new = c(NEW, taxable_new);
  if (taxable_new <= 700_000) tax_new = 0;
  const tn = tax_new * 1.04;
  const taxable_old = Math.max(0, annualIncome - 50_000 - d80c - d1b - ds - dp - hra);
  let tax_old = c(OLD, taxable_old);
  if (taxable_old <= 500_000) tax_old = 0;
  const to = tax_old * 1.04;
  return { taxable_new, taxable_old, tax_new: tn, tax_old: to, savings: Math.abs(to - tn), better: tn <= to ? "new" : "old", monthly_new: tn / 12, monthly_old: to / 12 };
}
