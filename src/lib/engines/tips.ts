import { pyFixed, westernInt, inr } from "./format";
import { Expenses, sumValues } from "./types";

export type TipTone = "bad" | "warn" | "info" | "ok";
export interface Tip { tone: TipTone; icon: string; text: string }

/** Port of _rule_tips. `money` defaults to ₹ with Indian grouping; tests pass the Python format. */
export function ruleTips(income: number, expenses: Expenses, savings: number, target?: number | null, timeline?: number | null,
  money: (x: number) => string = inr): Tip[] {
  const tips: Tip[] = [];
  const total = sumValues(expenses);
  const net = income - total;
  if (net < 0) {
    tips.push({ tone: "bad", icon: "🚨", text: `Critical overspend — ${money(Math.abs(net))}/month deficit. You are draining savings. Cut discretionary spend immediately.` });
  } else {
    const sr = income > 0 ? (net / income) * 100 : 0;
    if (sr < 10) tips.push({ tone: "warn", icon: "⚠️", text: `Savings rate ${pyFixed(sr, 1)}% is dangerously low. Target 20% = ${money(income * 0.2)}/mo. Gap to close: ${money(income * 0.2 - net)}.` });
    else if (sr < 20) tips.push({ tone: "warn", icon: "📊", text: `Savings rate ${pyFixed(sr, 1)}% — below 20% benchmark. ${money(income * 0.2 - net)}/mo gap. Find one category to trim.` });
    else tips.push({ tone: "ok", icon: "✅", text: `Strong ${pyFixed(sr, 1)}% savings rate. Step up SIP by 10% annually to maximise compounding.` });
  }
  const keys = Object.keys(expenses);
  if (keys.length) {
    // Python max() keeps the first key on ties
    let top = keys[0];
    for (const k of keys) if (expenses[k] > expenses[top]) top = k;
    const pct = income > 0 ? (expenses[top] / income) * 100 : 0;
    tips.push({ tone: "info", icon: "🔍", text: `'${top}' is your largest expense: ${money(expenses[top])} (${pyFixed(pct, 0)}% of income). A 10% cut saves ${money(expenses[top] * 0.1)}/mo — ${money(expenses[top] * 1.2)}/yr.` });
  }
  const runway = total > 0 ? savings / total : 0;
  const em = total * 6;
  if (runway < 3) tips.push({ tone: "warn", icon: "🛡️", text: `Emergency fund covers only ${pyFixed(runway, 1)} months. Target: ${money(em)} (6 months). Park in a liquid fund — no equity SIP until this is built.` });
  else if (runway < 6) tips.push({ tone: "info", icon: "🛡️", text: `${pyFixed(runway, 1)}-month buffer. Push to 6 months (${money(em)}). You're ${money(em - savings)} away.` });
  else tips.push({ tone: "ok", icon: "🛡️", text: `Solid ${pyFixed(runway, 1)}-month emergency fund. Surplus beyond 6 months should go into equity SIPs.` });
  if (target && timeline && timeline > 0) {
    const needed = Math.max(0, target - savings);
    const monthly = needed / timeline;
    if (monthly <= net) tips.push({ tone: "ok", icon: "🎯", text: `Goal achievable: need ${money(monthly)}/mo, have ${money(net)}/mo. ${money(net - monthly)} surplus remaining for additional wealth creation.` });
    else tips.push({ tone: "bad", icon: "🎯", text: `Goal at risk: need ${money(monthly)}/mo but only ${money(net)} available. Gap: ${money(monthly - net)}/mo. Extend timeline or increase income.` });
  }
  return tips;
}

/** The original app's money format, for parity tests. */
export const pythonMoney = (x: number) => `Rs${westernInt(x)}`;
