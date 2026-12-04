import type { Goal } from "./types";
import { requiredMonthlySip } from "./sip";

/** Asset-mix assumption by horizon: short goals stay in debt, long ones in equity. */
export function assumedReturn(months: number): { rate: number; vehicle: string } {
  if (months < 36) return { rate: 0.07, vehicle: "a liquid or short-duration debt fund" };
  if (months < 60) return { rate: 0.09, vehicle: "a balanced advantage or hybrid fund" };
  return { rate: 0.12, vehicle: "a Nifty 50 index fund SIP" };
}

export interface GoalPlan {
  goal: Goal;
  inflatedTarget: number;
  monthlyNeeded: number;
  allocated: number;
  feasible: boolean;
  shortfall: number;
  vehicle: string;
  rate: number;
}

/**
 * Funds goals in the order given, from the monthly surplus left after the
 * emergency cushion top-up. Targets are inflated at `inflation` first.
 */
export function planGoals(goals: Goal[], monthlyBudget: number, inflation = 0.05): GoalPlan[] {
  let left = Math.max(0, monthlyBudget);
  return goals.map((goal) => {
    const years = goal.months / 12;
    const inflatedTarget = goal.target * Math.pow(1 + inflation, years);
    const { rate, vehicle } = assumedReturn(goal.months);
    const monthlyNeeded = requiredMonthlySip(inflatedTarget, goal.months, rate);
    const allocated = Math.min(left, monthlyNeeded);
    left -= allocated;
    return {
      goal,
      inflatedTarget,
      monthlyNeeded,
      allocated,
      feasible: allocated + 1 >= monthlyNeeded,
      shortfall: Math.max(0, monthlyNeeded - allocated),
      vehicle,
      rate,
    };
  });
}
