import type { Profile } from "./types";
import { budget, cushion, grade, healthScore, ruleTips } from "./budget";
import { compareRegimes } from "./tax";
import { planGoals } from "./goals";
import { sipFutureValue, stepUpSipFutureValue } from "./sip";

/**
 * One deterministic read of a profile. Every screen, every agent tool and the
 * keyless council all read from this, so numbers never disagree between views.
 */
export function snapshot(p: Profile) {
  const b = budget(p.income, p.expenses);
  const c = cushion(p.savings, b.total, b.surplus);
  const score = healthScore(p);

  // Surplus split: cushion first (up to 40% of surplus), the rest to goals/SIP.
  const surplus = Math.max(0, b.surplus);
  const cushionTopUp = c.gap > 0 ? Math.min(surplus * 0.4, c.gap) : 0;
  const investable = surplus - cushionTopUp;
  const goals = planGoals(p.goals, investable);
  const goalSpend = goals.reduce((a, g) => a + g.allocated, 0);
  const freeSip = Math.max(0, investable - goalSpend);

  const tax = compareRegimes(p.annualGross, p.deductions);

  return {
    budget: b,
    cushion: c,
    score,
    grade: grade(score),
    tips: ruleTips(p),
    allocation: { surplus, cushionTopUp, investable, goalSpend, freeSip },
    goals,
    tax,
    projections: {
      flat10y: sipFutureValue(investable, 0.12, 10),
      stepUp10y: stepUpSipFutureValue(investable, 0.12, 10, 0.1),
    },
  };
}

export type Snapshot = ReturnType<typeof snapshot>;
