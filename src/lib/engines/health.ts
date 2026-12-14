import { pyRound } from "./format";
import { Expenses, sumValues } from "./types";

/** 0-100 financial health score (port of _health). */
export function healthScore(income: number, exp: Expenses, sav: number, tgt?: number | null, tl?: number | null): number {
  const total = sumValues(exp);
  const net = income - total;
  let score = 50;
  if (income > 0) {
    score += Math.min(26, (net / income) * 88);
    score -= Math.max(0, (total / income - 0.7) * 58);
  }
  const runway = total > 0 ? sav / total : 0;
  score += Math.min(16, runway * 3);
  if (tgt && tl && tl > 0) {
    const needed = (tgt - sav) / tl;
    score += net >= needed ? 10 : -(Math.min(1, (needed - net) / (needed + 1)) * 15);
  }
  return Math.max(0, Math.min(100, pyRound(score)));
}

/** Hunter rank shown in the UI: a label on top of the score, not a separate model. */
export function rankFor(score: number): { rank: "E" | "D" | "C" | "B" | "A" | "S"; next: number | null } {
  const bands: [number, "E" | "D" | "C" | "B" | "A" | "S"][] = [[90, "S"], [78, "A"], [65, "B"], [50, "C"], [35, "D"], [0, "E"]];
  const i = bands.findIndex(([min]) => score >= min);
  const [, rank] = bands[i];
  const next = i > 0 ? bands[i - 1][0] : null;
  return { rank, next };
}
