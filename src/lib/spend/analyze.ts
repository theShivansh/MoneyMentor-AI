import { categorise } from "./categorise";
import { avgIncome, detectAnomalies, detectSubscriptions, forecastSpend, goalProbability, monthlyTotals, plannerExpenses } from "./insights";
import type { Txn } from "./types";

const NOT_SUBSCRIPTION = ["Rent", "Investments", "EMI & loans", "Transfers"];

/**
 * Goals compete for the same surplus, so each goal gets a share of every month's surplus in
 * proportion to its monthly need (a goal that needs 40% of the total need gets 40% of the surplus).
 */
function goalOdds(goals: SpendGoal[], surplus: number[]) {
  const need = goals.map((g) => Math.max(0, g.target - g.current) / Math.max(1, g.months));
  const total = need.reduce((a, b) => a + b, 0);
  return goals.map((g, i) => ({ ...g, share: total > 0 ? need[i] / total : 0, ...goalProbability(surplus, g.target, g.current, g.months, 4000, 9, total > 0 ? need[i] / total : 1) }));
}

export interface SpendGoal { name: string; target: number; current: number; months: number }

/** One call that the /api/spend route and the client both use. Pure and deterministic. */
export function analyzeSpend(raw: Txn[], opts: { userRules?: Record<string, string>; goals?: SpendGoal[] } = {}) {
  const txns = raw.map((t) => (t.source === "user" && t.category ? t : categorise(t, opts.userRules)));
  const months = monthlyTotals(txns);
  const spend = months.map((m) => m.spend);
  const surplus = months.map((m) => m.income - m.spend);
  const byCat: Record<string, number> = {};
  for (const t of txns) if (t.amount > 0 && t.category) byCat[t.category] = (byCat[t.category] ?? 0) + t.amount;
  const subs = detectSubscriptions(txns);
  const lowConfidence = txns.filter((t) => t.source === "model" && (t.confidence ?? 0) < 0.6).length;
  return {
    txns,
    months,
    byCategory: Object.entries(byCat).map(([category, total]) => ({ category, total: Math.round(total) })).sort((a, b) => b.total - a.total),
    forecast: forecastSpend(spend),
    subscriptions: subs,
    // Headline counts bills and subscriptions only; rent, SIPs and EMIs are listed but not counted here.
    subscriptionsAnnual: subs.filter((s) => !NOT_SUBSCRIPTION.includes(s.category ?? "")).reduce((a, s) => a + s.annualCost, 0),
    anomalies: detectAnomalies(txns).slice(0, 8),
    plannerExpenses: plannerExpenses(txns),
    avgIncome: avgIncome(txns),
    goals: goalOdds(opts.goals ?? [], surplus),
    quality: { count: txns.length, months: months.length, lowConfidence, otherShare: txns.length ? txns.filter((t) => t.category === "Other").length / txns.length : 0 },
  };
}
export type SpendAnalysis = ReturnType<typeof analyzeSpend>;

/** Short text the Budget and Risk agents get, so they can reason about real spending. */
export function spendSummaryForAgents(a: SpendAnalysis, money: (n: number) => string): string {
  if (!a.txns.length) return "";
  const top = a.byCategory.slice(0, 5).map((c) => `${c.category} ${money(c.total / Math.max(1, a.months.length))}/mo`).join(", ");
  const subs = a.subscriptions.slice(0, 5).map((s) => `${s.merchant} ${money(s.amount)} ${s.cadence}`).join(", ");
  const anom = a.anomalies.slice(0, 3).map((x) => `${x.txn.description} ${money(x.txn.amount)} on ${x.txn.date}`).join("; ");
  const fc = a.forecast.forecast[0];
  return [
    `Bank statement: ${a.quality.count} transactions over ${a.months.length} months.`,
    `Top categories: ${top}.`,
    subs ? `Recurring: ${subs} (≈${money(a.subscriptionsAnnual)}/yr).` : "",
    anom ? `Unusual: ${anom}.` : "",
    fc != null ? `Next month's spend forecast: about ${money(fc)}.` : "",
  ].filter(Boolean).join(" ");
}
