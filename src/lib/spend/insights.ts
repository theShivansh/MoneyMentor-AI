import { merchantKey } from "./categorise";
import { PLANNER_BUCKET, type Txn } from "./types";

const ym = (d: string) => d.slice(0, 7);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

export function monthlyTotals(txns: Txn[]) {
  const out = new Map<string, { month: string; spend: number; income: number; byCat: Record<string, number> }>();
  for (const t of txns) {
    const k = ym(t.date);
    const row = out.get(k) ?? { month: k, spend: 0, income: 0, byCat: {} };
    if (t.amount >= 0) {
      if (t.category !== "Transfers" && t.category !== "Investments") row.spend += t.amount;
      const c = t.category ?? "Other";
      row.byCat[c] = (row.byCat[c] ?? 0) + t.amount;
    } else if (t.category === "Income") row.income += -t.amount;
    out.set(k, row);
  }
  return [...out.values()].sort((a, b) => a.month.localeCompare(b.month));
}

/**
 * Holt's exponential smoothing with a damped trend (phi 0.8) on monthly spend. alpha/beta/phi are
 * fixed, not fitted, because a few months of history is too short to fit them honestly; damping
 * stops one expensive month from projecting a straight-line rise.
 */
export function forecastSpend(months: number[], horizon = 3, alpha = 0.5, beta = 0.3, phi = 0.8) {
  if (months.length === 0) return { forecast: [] as number[], level: 0, trend: 0, mae: null as number | null };
  let level = months[0], trend = months.length > 1 ? months[1] - months[0] : 0;
  const errs: number[] = [];
  for (let i = 1; i < months.length; i++) {
    const pred = level + phi * trend;
    errs.push(Math.abs(months[i] - pred));
    const prev = level;
    level = alpha * months[i] + (1 - alpha) * (level + phi * trend);
    trend = beta * (level - prev) + (1 - beta) * phi * trend;
  }
  let damp = 0;
  const forecast = Array.from({ length: horizon }, (_, h) => { damp += phi ** (h + 1); return Math.max(0, level + damp * trend); });
  // In-sample one-step error, reported as a band, not as accuracy.
  return { forecast, level, trend, mae: errs.length >= 2 ? errs.slice(1).reduce((a, b) => a + b, 0) / (errs.length - 1) : null };
}

export interface Subscription { merchant: string; amount: number; cadence: "weekly" | "monthly" | "yearly"; count: number; lastDate: string; nextDate: string; annualCost: number; category?: string }

/** Same merchant, amounts within 5% of their median (3+ hits unless it's a bill-like category), gaps that look weekly/monthly/yearly. */
export function detectSubscriptions(txns: Txn[]): Subscription[] {
  const groups = new Map<string, Txn[]>();
  for (const t of txns) if (t.amount > 0) { const k = merchantKey(t.description); groups.set(k, [...(groups.get(k) ?? []), t]); }
  const subs: Subscription[] = [];
  for (const [merchant, ts] of groups) {
    if (ts.length < 2) continue;
    const amt = median(ts.map((t) => t.amount));
    const same = ts.filter((t) => Math.abs(t.amount - amt) <= 0.05 * amt).sort((a, b) => a.date.localeCompare(b.date));
    const billLike = ts.some((t) => ["Subscriptions", "Insurance", "Mobile & internet", "Rent", "EMI & loans", "Investments", "Health"].includes(t.category ?? ""));
    if (same.length < (billLike ? 2 : 3)) continue;
    const gaps = same.slice(1).map((t, i) => daysBetween(same[i].date, t.date));
    const g = median(gaps);
    const cadence = g >= 5 && g <= 9 ? "weekly" : g >= 26 && g <= 35 ? "monthly" : g >= 350 && g <= 380 ? "yearly" : null;
    if (!cadence) continue;
    if (cadence === "weekly" && same.length < 3) continue;
    const consistent = gaps.every((x) => Math.abs(x - g) <= (cadence === "weekly" ? 2 : cadence === "monthly" ? 5 : 15));
    if (!consistent) continue;
    const last = same.at(-1)!;
    const next = new Date(Date.parse(last.date) + g * 86_400_000).toISOString().slice(0, 10);
    const perYear = cadence === "weekly" ? 52 : cadence === "monthly" ? 12 : 1;
    subs.push({ merchant, amount: Math.round(amt), cadence, count: same.length, lastDate: last.date, nextDate: next, annualCost: Math.round(amt * perYear), category: last.category });
  }
  return subs.sort((a, b) => b.annualCost - a.annualCost);
}

export interface Anomaly { txn: Txn; score: number; typical: number; reason: string }

/** Robust z-score (median and MAD) per category; flags |z| > 3.5 with at least 4 history points. */
export function detectAnomalies(txns: Txn[], threshold = 3.5): Anomaly[] {
  const byCat = new Map<string, Txn[]>();
  for (const t of txns) if (t.amount > 0) byCat.set(t.category ?? "Other", [...(byCat.get(t.category ?? "Other") ?? []), t]);
  const out: Anomaly[] = [];
  for (const [cat, ts] of byCat) {
    if (ts.length < 5 || cat === "Rent" || cat === "Investments" || cat === "Transfers") continue;
    const amts = ts.map((t) => t.amount);
    const med = median(amts);
    const mad = median(amts.map((a) => Math.abs(a - med))) || med * 0.1 || 1;
    for (const t of ts) {
      const z = (0.6745 * (t.amount - med)) / mad;
      if (z > threshold) out.push({ txn: t, score: Math.round(z * 10) / 10, typical: Math.round(med), reason: `About ${Math.round(t.amount / med)}× your usual ${cat.toLowerCase()} spend` });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Bootstrap Monte Carlo: resample observed monthly surpluses to estimate P(reaching target by deadline). `share` is the part of each month's surplus this goal gets. */
export function goalProbability(monthlySurplus: number[], target: number, current: number, months: number, sims = 4000, seed = 9, share = 1) {
  if (monthlySurplus.length === 0 || months <= 0) return null;
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let hits = 0;
  for (let i = 0; i < sims; i++) {
    let bal = current;
    for (let m = 0; m < months; m++) bal += share * monthlySurplus[Math.floor(rnd() * monthlySurplus.length)];
    if (bal >= target) hits++;
  }
  return { probability: hits / sims, sims, basedOnMonths: monthlySurplus.length };
}

/** Rolls categorised spend into the planner's 8 expense buckets, as a monthly average. */
export function plannerExpenses(txns: Txn[]): Record<string, number> {
  const months = new Set(txns.map((t) => ym(t.date))).size || 1;
  const out: Record<string, number> = { Rent: 0, Utilities: 0, Groceries: 0, Transport: 0, Dining: 0, Entertainment: 0, Shopping: 0, Other: 0 };
  for (const t of txns) {
    if (t.amount <= 0 || !t.category || t.category === "Transfers" || t.category === "Investments") continue;
    const b = PLANNER_BUCKET[t.category] ?? "Other";
    out[b] += t.amount;
  }
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] / months);
  return out;
}

export function avgIncome(txns: Txn[]) {
  const m = monthlyTotals(txns);
  return m.length ? Math.round(m.reduce((a, r) => a + r.income, 0) / m.length) : 0;
}
