/** SIP corpus: FV = P × [(1+r)^n – 1] / r × (1+r), monthly compounding, payment at start of month. */
export function sipFutureValue(monthly: number, annualRate: number, years: number): number {
  if (monthly <= 0 || years <= 0) return 0;
  const r = annualRate / 12;
  const n = Math.trunc(years * 12);
  if (r === 0) return monthly * n;
  return monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

export function sipSchedule(monthly: number, years: number, rates = [0.08, 0.12, 0.15]) {
  const rows = [] as { year: number; invested: number; [k: string]: number }[];
  for (let y = 1; y <= years; y++) {
    const row: { year: number; invested: number; [k: string]: number } = { year: y, invested: monthly * 12 * y };
    for (const r of rates) row[`r${Math.round(r * 100)}`] = sipFutureValue(monthly, r, y);
    rows.push(row);
  }
  return rows;
}
