/**
 * SIP maths. Contributions at the start of each month (annuity-due),
 * matching how most Indian AMC calculators present SIP corpus.
 */

/** FV = P × [((1+r)^n − 1) / r] × (1+r) */
export function sipFutureValue(monthly: number, annualRate: number, years: number): number {
  if (monthly <= 0 || years <= 0) return 0;
  const r = annualRate / 12;
  const n = Math.round(years * 12);
  if (r === 0) return monthly * n;
  return monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

/** SIP that rises by `stepUp` (e.g. 0.10) every 12 months. Simulated month by month. */
export function stepUpSipFutureValue(
  monthly: number,
  annualRate: number,
  years: number,
  stepUp: number,
): number {
  if (monthly <= 0 || years <= 0) return 0;
  const r = annualRate / 12;
  const n = Math.round(years * 12);
  let corpus = 0;
  let sip = monthly;
  for (let m = 0; m < n; m++) {
    if (m > 0 && m % 12 === 0) sip *= 1 + stepUp;
    corpus = (corpus + sip) * (1 + r);
  }
  return corpus;
}

export function lumpsumFutureValue(amount: number, annualRate: number, years: number): number {
  if (amount <= 0 || years <= 0) return Math.max(0, amount);
  return amount * Math.pow(1 + annualRate / 12, Math.round(years * 12));
}

/** Monthly SIP needed to reach `target` in `months`, given an existing lump sum. */
export function requiredMonthlySip(
  target: number,
  months: number,
  annualRate: number,
  existing = 0,
): number {
  if (months <= 0) return Math.max(0, target - existing);
  const years = months / 12;
  const remaining = target - lumpsumFutureValue(existing, annualRate, years);
  if (remaining <= 0) return 0;
  const unit = sipFutureValue(1, annualRate, years);
  return unit > 0 ? remaining / unit : remaining / months;
}

/** Deflate a future rupee amount into today's money. */
export function toTodaysMoney(amount: number, inflation: number, years: number): number {
  return amount / Math.pow(1 + inflation, years);
}

/** Year-by-year corpus for charts: invested vs value. */
export function sipSchedule(monthly: number, annualRate: number, years: number, stepUp = 0) {
  const out: { year: number; invested: number; value: number }[] = [];
  const r = annualRate / 12;
  let corpus = 0;
  let invested = 0;
  let sip = monthly;
  for (let m = 1; m <= years * 12; m++) {
    if (m > 1 && (m - 1) % 12 === 0) sip *= 1 + stepUp;
    corpus = (corpus + sip) * (1 + r);
    invested += sip;
    if (m % 12 === 0) out.push({ year: m / 12, invested, value: corpus });
  }
  return out;
}
