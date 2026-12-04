import { tool } from "ai";
import { z } from "zod";
import type { Profile } from "../engine/types";
import { budget, cushion } from "../engine/budget";
import { compareRegimes } from "../engine/tax";
import { monteCarlo } from "../engine/montecarlo";
import { planGoals } from "../engine/goals";
import { requiredMonthlySip, sipFutureValue, stepUpSipFutureValue } from "../engine/sip";

const round = (n: number) => Math.round(n);

/**
 * Tools are the only place numbers come from. Agents are told to call them and
 * quote their outputs, so the model reasons and writes while the engine does maths.
 */
export function financeTools(p: Profile) {
  return {
    readBudget: tool({
      description: "Monthly budget breakdown: totals, needs vs wants, surplus, savings rate, 50/30/20 anomalies, biggest expense.",
      inputSchema: z.object({}),
      execute: async () => {
        const b = budget(p.income, p.expenses);
        return {
          income: p.income,
          total: round(b.total), needs: round(b.needs), wants: round(b.wants),
          surplus: round(b.surplus), savingsRatePct: +b.savingsRate.toFixed(1),
          needsPct: +b.needsPct.toFixed(1), wantsPct: +b.wantsPct.toFixed(1),
          biggest: b.biggest ? { label: b.biggest.label, amount: b.biggest.amount } : null,
          anomalies: b.anomalies.map((a) => ({ ...a, excess: round(a.excess), actualPct: +a.actualPct.toFixed(1) })),
          expenses: p.expenses.map(({ label, amount, kind }) => ({ label, amount, kind })),
        };
      },
    }),
    readCushion: tool({
      description: "Emergency fund: months of runway, 6-month target, gap, months to close the gap.",
      inputSchema: z.object({}),
      execute: async () => {
        const b = budget(p.income, p.expenses);
        const c = cushion(p.savings, b.total, b.surplus);
        return {
          savings: p.savings,
          runwayMonths: Number.isFinite(c.runwayMonths) ? +c.runwayMonths.toFixed(1) : null,
          target: round(c.target), gap: round(c.gap),
          monthsToClose: c.monthsToClose === null ? null : +c.monthsToClose.toFixed(1),
        };
      },
    }),
    compareTaxRegimes: tool({
      description: "Indian income tax FY 2026-27, new vs old regime, using the user's gross salary and deductions.",
      inputSchema: z.object({}),
      execute: async () => {
        const t = compareRegimes(p.annualGross, p.deductions);
        return {
          gross: p.annualGross,
          newRegimeTax: round(t.newRegime.total),
          oldRegimeTax: round(t.oldRegime.total),
          better: t.better, savingPerYear: round(t.saving),
          breakEvenDeductions: t.breakEvenDeductions,
          notes: t.notes,
        };
      },
    }),
    projectSip: tool({
      description: "Future value of a monthly SIP, flat and with an annual step-up.",
      inputSchema: z.object({
        monthly: z.number().min(0).max(1e8),
        years: z.number().min(1).max(40),
        annualReturnPct: z.number().min(0).max(25).default(12),
        stepUpPct: z.number().min(0).max(30).default(10),
      }),
      execute: async ({ monthly, years, annualReturnPct, stepUpPct }) => ({
        monthly, years,
        flat: round(sipFutureValue(monthly, annualReturnPct / 100, years)),
        stepUp: round(stepUpSipFutureValue(monthly, annualReturnPct / 100, years, stepUpPct / 100)),
        invested: round(monthly * years * 12),
      }),
    }),
    simulateMarkets: tool({
      description: "Monte Carlo (2,000 seeded runs) of a monthly SIP. Returns p10/p50/p90 corpus and chance of ending below money invested.",
      inputSchema: z.object({
        monthly: z.number().min(0).max(1e8),
        years: z.number().int().min(1).max(40),
        annualReturnPct: z.number().min(0).max(25).default(12),
        volatilityPct: z.number().min(1).max(60).default(18),
      }),
      execute: async ({ monthly, years, annualReturnPct, volatilityPct }) => {
        const r = monteCarlo({ monthly, years, annualReturn: annualReturnPct / 100, volatility: volatilityPct / 100 });
        return {
          invested: round(r.invested), p10: round(r.p10), p50: round(r.p50), p90: round(r.p90),
          chanceBelowInvestedPct: +(r.probLoss * 100).toFixed(1),
        };
      },
    }),
    planGoals: tool({
      description: "Funds the user's goals in priority order from a monthly budget. Targets are inflated at 5%.",
      inputSchema: z.object({ monthlyBudget: z.number().min(0).max(1e8) }),
      execute: async ({ monthlyBudget }) =>
        planGoals(p.goals, monthlyBudget).map((g) => ({
          name: g.goal.name, months: g.goal.months,
          inflatedTarget: round(g.inflatedTarget), monthlyNeeded: round(g.monthlyNeeded),
          allocated: round(g.allocated), feasible: g.feasible, shortfall: round(g.shortfall),
          vehicle: g.vehicle,
        })),
    }),
    requiredSip: tool({
      description: "Monthly SIP needed to reach a target amount in a number of months.",
      inputSchema: z.object({
        target: z.number().min(0).max(1e10),
        months: z.number().int().min(1).max(600),
        annualReturnPct: z.number().min(0).max(25).default(12),
      }),
      execute: async ({ target, months, annualReturnPct }) => ({
        monthly: round(requiredMonthlySip(target, months, annualReturnPct / 100)),
      }),
    }),
  };
}

export type FinanceTools = ReturnType<typeof financeTools>;
