import type { Expense, Profile, Tip } from "./types";
import { inr, months as fmtMonths, pct } from "./format";

export interface BudgetBreakdown {
  total: number;
  needs: number;
  wants: number;
  surplus: number;
  savingsRate: number; // %
  needsPct: number;
  wantsPct: number;
  biggest: Expense | null;
  anomalies: { label: string; actualPct: number; idealPct: number; excess: number }[];
}

export function budget(income: number, expenses: Expense[]): BudgetBreakdown {
  const total = sum(expenses.map((e) => e.amount));
  const needs = sum(expenses.filter((e) => e.kind === "need").map((e) => e.amount));
  const wants = total - needs;
  const surplus = income - total;
  const p = (x: number) => (income > 0 ? (x / income) * 100 : 0);
  const biggest = expenses.length
    ? expenses.reduce((a, b) => (b.amount > a.amount ? b : a))
    : null;

  const anomalies: BudgetBreakdown["anomalies"] = [];
  if (p(needs) > 50) anomalies.push({ label: "Needs", actualPct: p(needs), idealPct: 50, excess: needs - income * 0.5 });
  if (p(wants) > 30) anomalies.push({ label: "Wants", actualPct: p(wants), idealPct: 30, excess: wants - income * 0.3 });
  if (income > 0 && p(surplus) < 20) {
    anomalies.push({ label: "Savings", actualPct: p(surplus), idealPct: 20, excess: income * 0.2 - surplus });
  }

  return {
    total, needs, wants, surplus,
    savingsRate: p(surplus), needsPct: p(needs), wantsPct: p(wants),
    biggest, anomalies,
  };
}

export interface Cushion {
  runwayMonths: number;
  target: number; // 6 months of spend
  gap: number;
  monthsToClose: number | null; // at full surplus
}

export function cushion(savings: number, monthlySpend: number, surplus: number): Cushion {
  const runwayMonths = monthlySpend > 0 ? savings / monthlySpend : Infinity;
  const target = monthlySpend * 6;
  const gap = Math.max(0, target - savings);
  return {
    runwayMonths,
    target,
    gap,
    monthsToClose: gap === 0 ? 0 : surplus > 0 ? gap / surplus : null,
  };
}

/**
 * 0–100 health score. Same weighting as MoneyMentor v1 (Streamlit) so scores
 * stay comparable for existing users: savings rate, spend ratio, runway, goal fit.
 */
export function healthScore(p: Pick<Profile, "income" | "expenses" | "savings" | "goals">): number {
  const total = sum(p.expenses.map((e) => e.amount));
  const net = p.income - total;
  let score = 50;
  if (p.income > 0) {
    score += Math.min(26, (net / p.income) * 88);
    score -= Math.max(0, (total / p.income - 0.7) * 58);
  }
  const runway = total > 0 ? p.savings / total : 0;
  score += Math.min(16, runway * 3);
  const g = p.goals[0];
  if (g && g.months > 0) {
    const needed = (g.target - p.savings) / g.months;
    score += net >= needed ? 10 : -Math.min(1, (needed - net) / (needed + 1)) * 15;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function grade(score: number): string {
  if (score >= 80) return "Strong";
  if (score >= 65) return "Steady";
  if (score >= 45) return "Stretched";
  return "Fragile";
}

/** Deterministic diagnostics — these never depend on a model being available. */
export function ruleTips(p: Profile): Tip[] {
  const b = budget(p.income, p.expenses);
  const c = cushion(p.savings, b.total, b.surplus);
  const tips: Tip[] = [];

  if (b.surplus < 0) {
    tips.push({
      id: "deficit", tone: "bad", title: "You spend more than you earn",
      body: `The gap is ${inr(-b.surplus)} a month, paid from savings. At this rate your ${inr(p.savings)} lasts ${fmtMonths(p.savings / -b.surplus)}.`,
    });
  } else if (b.savingsRate < 10) {
    tips.push({
      id: "low-rate", tone: "bad", title: `Saving ${pct(b.savingsRate, 1)} of income`,
      body: `A 20% rate means ${inr(p.income * 0.2)} a month. You are ${inr(p.income * 0.2 - b.surplus)} short of it.`,
    });
  } else if (b.savingsRate < 20) {
    tips.push({
      id: "mid-rate", tone: "watch", title: `Saving ${pct(b.savingsRate, 1)} of income`,
      body: `Close to the 20% mark. Trimming ${inr(p.income * 0.2 - b.surplus)} a month from one category gets you there.`,
    });
  } else {
    tips.push({
      id: "good-rate", tone: "good", title: `Saving ${pct(b.savingsRate, 1)} of income`,
      body: "Above the 20% benchmark. Raising your SIP by 10% each year keeps it ahead of salary hikes.",
    });
  }

  if (b.biggest && p.income > 0) {
    const share = (b.biggest.amount / p.income) * 100;
    tips.push({
      id: "biggest", tone: "info", title: `${b.biggest.label} is your largest outflow`,
      body: `${inr(b.biggest.amount)} a month, ${pct(share)} of income. A 10% cut frees ${inr(b.biggest.amount * 0.1)} a month, ${inr(b.biggest.amount * 1.2)} a year.`,
    });
  }

  if (c.runwayMonths < 3) {
    tips.push({
      id: "cushion-thin", tone: "bad", title: `Your cushion lasts ${fmtMonths(c.runwayMonths)}`,
      body: `Six months of spending is ${inr(c.target)}. Fill this in a liquid fund before starting new equity SIPs.`,
    });
  } else if (c.runwayMonths < 6) {
    tips.push({
      id: "cushion-mid", tone: "watch", title: `Your cushion lasts ${fmtMonths(c.runwayMonths)}`,
      body: `${inr(c.gap)} more reaches six months of cover.`,
    });
  } else {
    tips.push({
      id: "cushion-ok", tone: "good", title: `Your cushion lasts ${fmtMonths(c.runwayMonths)}`,
      body: "Anything above six months of spending can move into long-term SIPs.",
    });
  }

  return tips;
}

export function sum(xs: number[]) {
  return xs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
}
