import { Expenses, sumValues } from "./types";

export const NEEDS = ["rent", "utilities", "groceries", "transport", "emi", "insurance", "medical"];
export const WANTS = ["dining", "entertainment", "shopping", "subscriptions", "travel"];

/** Deterministic facts the agents receive. The LLM explains these numbers; it never makes them up. */
export function budgetFacts(income: number, expenses: Expenses, savings: number, target?: number | null, timeline?: number | null) {
  const total = sumValues(expenses);
  const net = income - total;
  const needs = Object.entries(expenses).filter(([k]) => NEEDS.includes(k.toLowerCase())).reduce((a, [, v]) => a + v, 0);
  const wants = Object.entries(expenses).filter(([k]) => WANTS.includes(k.toLowerCase())).reduce((a, [, v]) => a + v, 0);
  const runway = total > 0 ? savings / total : 0;
  const tl = timeline ?? 12;
  const tgt = target ?? 0;
  const monthlyNeeded = tgt > savings && tl > 0 ? (tgt - savings) / tl : 0;
  return {
    income, total, net, needs, wants,
    savingsRate: income > 0 ? (net / income) * 100 : 0,
    needsPct: income > 0 ? (needs / income) * 100 : 0,
    wantsPct: income > 0 ? (wants / income) * 100 : 0,
    expenseRatio: income > 0 ? (total / income) * 100 : 0,
    runway, emergencyGap: Math.max(0, total * 6 - savings), savings,
    target: tgt, timeline: tl, monthlyNeeded, shortfall: Math.max(0, monthlyNeeded - net),
    investable: Math.max(0, net),
  };
}
export type BudgetFacts = ReturnType<typeof budgetFacts>;
