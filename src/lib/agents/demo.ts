import { BudgetFacts, inr, sipFutureValue } from "@/lib/engines";

/**
 * Demo mode: used when no Groq key is configured (local preview, screenshots, tests).
 * Text is templated from the engine figures and labelled as demo output in the UI.
 */
export function demoBudget(f: BudgetFacts, exp: Record<string, number>) {
  const [topK, topV] = Object.entries(exp).sort((a, b) => b[1] - a[1])[0] ?? ["Other", 0];
  const wantsCut = Math.max(0, f.wants - f.income * 0.3);
  return [
    `1. Savings rate is ${f.savingsRate.toFixed(1)}% (${inr(f.net)} a month). The 20% benchmark is ${inr(f.income * 0.2)}, so ${f.net >= f.income * 0.2 ? "you clear it" : `the gap is ${inr(f.income * 0.2 - f.net)}`}.`,
    `2. Needs take ${f.needsPct.toFixed(0)}% of income (${inr(f.needs)}) against a 50% guide${f.needsPct > 50 ? `, ${inr(f.needs - f.income * 0.5)} over` : ""}.`,
    `3. Wants take ${f.wantsPct.toFixed(0)}% (${inr(f.wants)})${wantsCut > 0 ? `; trimming ${inr(wantsCut)} brings them to 30%` : ", inside the 30% guide"}.`,
    `4. Biggest line is ${topK} at ${inr(topV)}. A 10% cut frees ${inr(topV * 0.1)} a month, ${inr(topV * 1.2)} a year.`,
  ].join("\n");
}

export function demoRisk(f: BudgetFacts) {
  const level = f.net < 0 ? "CRITICAL" : f.runway < 3 ? "HIGH" : f.runway < 6 ? "MEDIUM" : "LOW";
  return [
    `RISK LEVEL: ${level}`,
    `1. Emergency runway is ${f.runway.toFixed(1)} months; the 6-month gap is ${inr(f.emergencyGap)}.`,
    `2. Expenses are ${f.expenseRatio.toFixed(1)}% of income, leaving ${inr(f.net)} a month of slack.`,
    `3. Goal needs ${inr(f.monthlyNeeded)} a month${f.shortfall > 0 ? `, ${inr(f.shortfall)} more than you free up` : ", which your surplus covers"}.`,
    `IMMEDIATE FIX: Move ${inr(Math.min(f.emergencyGap, Math.max(0, f.net) * 0.5))} a month into a liquid fund until the buffer is full.`,
  ].join("\n");
}

export function demoInvestment(f: BudgetFacts) {
  const inv = f.investable;
  const buf = f.emergencyGap > 0 ? Math.round(inv * 0.4) : 0;
  const rest = inv - buf;
  const idx = Math.round(rest * 0.5), elss = Math.round(rest * 0.2), ppf = Math.round(rest * 0.15), nps = rest - idx - elss - ppf;
  const rows = [
    buf ? `Emergency liquid fund — any large liquid fund — ${inr(buf)}/mo (${Math.round((buf / inv) * 100)}%) — fills the 6-month buffer first` : "",
    `Nifty 50 index SIP — a low-cost Nifty 50 index fund — ${inr(idx)}/mo (${Math.round((idx / Math.max(1, inv)) * 100)}%) — core equity`,
    `ELSS SIP — an ELSS fund — ${inr(elss)}/mo (${Math.round((elss / Math.max(1, inv)) * 100)}%) — 80C, only useful in the old regime`,
    `PPF — post office or bank PPF — ${inr(ppf)}/mo (${Math.round((ppf / Math.max(1, inv)) * 100)}%) — tax-free debt`,
    `NPS Tier-1 — an equity-heavy NPS scheme — ${inr(nps)}/mo (${Math.round((nps / Math.max(1, inv)) * 100)}%) — 80CCD(1B)`,
  ].filter(Boolean);
  return rows.join("\n") + `\n12-month projected corpus: ${inr(sipFutureValue(inv, 0.1, 1))} | 3-year projected corpus: ${inr(sipFutureValue(inv, 0.1, 3))} (at 10% a year)`;
}

export const demoResearch =
  "Demo data (not live). Connect a Groq key to fetch today's figures with browser search.\n1. RBI repo rate: check rbi.org.in\n2. Best mutual fund category last 3 months: not fetched\n3. CPI inflation: check mospi.gov.in\n4. Liquid fund 7-day yield: not fetched\n5. Nifty 50: not fetched";

export function demoSupervisor(f: BudgetFacts) {
  const s = Math.max(0, f.net);
  return `30-DAY PLAN:
1. Open a liquid fund and set an auto-transfer of ${inr(Math.round(s * 0.4))} on salary day
2. Cut the largest discretionary line by 10% and route the saving to the buffer
3. Write down every subscription and cancel one you have not used this month
60-DAY PLAN:
1. Start a Nifty 50 index SIP of ${inr(Math.round(s * 0.3))}
2. Pick the cheaper tax regime in the Tax tab and tell your employer before the next payroll
3. Buy or top up health cover so medical costs do not drain the buffer
90-DAY PLAN:
1. Review the buffer: target ${inr(f.total * 6)} (6 months of spend)
2. Add a PPF or NPS contribution of ${inr(Math.round(s * 0.15))}
3. Raise every SIP by 10% on your next increment
BOLD MOVE: Automate ${inr(Math.round(s * 0.7))} of savings on salary day so you never see it
CFO CONFIDENCE: 72`;
}

export function demoChat(q: string, ctx: { income: number; total: number; savings: number }) {
  return `Demo reply (no Groq key set). You asked: "${q.slice(0, 120)}". With ${inr(ctx.income)} coming in and ${inr(ctx.total)} going out, you free up ${inr(ctx.income - ctx.total)} a month; add a Groq key in the deploy settings to get a real answer from the coach.`;
}
