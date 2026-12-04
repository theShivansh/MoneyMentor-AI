import { generateText, isStepCount } from "ai";
import type { Profile } from "../engine/types";
import { snapshot, type Snapshot } from "../engine/snapshot";
import { inr, months as fmtMonths, pct } from "../engine/format";
import { financeTools } from "./tools";
import { MODEL_IDS, type ModelFactory } from "./models";
import { PlanSchema, type AgentId, type CouncilEvent, type Plan, type Receipt } from "./schema";

type Emit = (e: CouncilEvent) => void;

const RULES =
  "Every rupee figure you write must come from a tool result in this conversation. " +
  "Call the tools first, then write. Indian context: ₹, lakh/crore, SEBI, RBI. " +
  "No preamble, no headings, no markdown tables. Plain sentences, at most 90 words.";

const BRIEFS: Record<Exclude<AgentId, "cfo" | "market">, { system: string; prompt: string }> = {
  budget: {
    system: `You are the budget analyst on a personal-finance council for an Indian household. ${RULES}`,
    prompt:
      "Call readBudget. Name the single biggest inefficiency with its exact monthly rupee cost and one specific cut. Then give two more numbered observations.",
  },
  risk: {
    system: `You are the risk assessor on the council. ${RULES} Start with one word: CRITICAL, HIGH, MEDIUM or LOW.`,
    prompt:
      "Call readCushion and readBudget, and planGoals with the monthly surplus. Rate overall risk, list the two biggest vulnerabilities with rupee impact, and one immediate fix.",
  },
  invest: {
    system:
      `You are the investment advisor on the council. ${RULES} Recommend instrument categories (index fund, ELSS, PPF, NPS, liquid fund), never named schemes or stock tips. ` +
      "Mention that this is general information, not SEBI-registered advice, in under 12 words.",
    prompt:
      "Call compareTaxRegimes, then projectSip and simulateMarkets for 10 years with the monthly surplus after a cushion top-up. Propose a monthly split across instruments with rupee amounts and quote the p10/p50/p90 range.",
  },
};

export async function runCouncil(profile: Profile, model: ModelFactory | null, emit: Emit) {
  const t0 = Date.now();
  const snap = snapshot(profile);
  emit({
    type: "start",
    mode: model ? "live" : "engine",
    models: model ? pickModels() : { budget: "engine", risk: "engine", invest: "engine", market: "engine", cfo: "engine" },
  });

  if (!model) return runEngineCouncil(profile, snap, emit, t0);

  const tools = financeTools(profile);
  const outputs: Partial<Record<AgentId, string>> = {};

  const runAgent = async (id: Exclude<AgentId, "cfo" | "market">) => {
    const start = Date.now();
    emit({ type: "agent", id, status: "running" });
    try {
      const r = await generateText({
        model: model(id),
        system: BRIEFS[id].system,
        prompt: `${BRIEFS[id].prompt}\nMonthly surplus: ${inr(snap.allocation.surplus)}. Cushion top-up: ${inr(snap.allocation.cushionTopUp)}.`,
        tools,
        stopWhen: isStepCount(5),
        temperature: 0.4,
        abortSignal: AbortSignal.timeout(45_000),
      });
      const receipts: Receipt[] = r.steps.flatMap((s) =>
        s.toolResults.map((tr) => ({ tool: tr.toolName, input: tr.input, output: tr.output })),
      );
      const text = clean(r.text) || "The agent returned no text.";
      outputs[id] = text;
      emit({ type: "agent", id, status: "done", text, receipts, ms: Date.now() - start });
    } catch (err) {
      const text = engineText(id, profile, snap);
      outputs[id] = text;
      emit({ type: "agent", id, status: "error", text: `${describe(err)} Falling back to the rules engine: ${text}`, ms: Date.now() - start });
    }
  };

  const runMarket = async () => {
    const start = Date.now();
    emit({ type: "agent", id: "market", status: "running" });
    try {
      const r = await generateText({
        model: model("market"),
        system:
          "You are a macro analyst covering India. Search the web. Report only figures you found, each with its source name and month. Under 110 words, plain sentences.",
        prompt:
          "Current RBI repo rate; latest India CPI inflation print; typical 1-year bank FD rates at large banks; current PPF rate. One line each.",
        temperature: 0.2,
        abortSignal: AbortSignal.timeout(45_000),
      });
      const text = clean(r.text);
      if (!text) throw new Error("Empty research response.");
      outputs.market = text;
      emit({ type: "agent", id: "market", status: "done", text, receipts: [{ tool: "web_search", input: "India rates", output: "via Groq Compound" }], ms: Date.now() - start });
    } catch (err) {
      const text = "Live market figures are unavailable right now, so this plan does not depend on them.";
      outputs.market = text;
      emit({ type: "agent", id: "market", status: "error", text: `${describe(err)} ${text}`, ms: Date.now() - start });
    }
  };

  // Fan-out: four specialists in parallel. Fan-in: the CFO waits for all of them.
  await Promise.all([runAgent("budget"), runAgent("risk"), runAgent("invest"), runMarket()]);

  const start = Date.now();
  emit({ type: "agent", id: "cfo", status: "running" });
  let plan: Plan | null = null;
  try {
    const r = await generateText({
      model: model("cfo"),
      system:
        "You are the household's CFO. Merge the council's findings into a 30/60/90-day plan. Use only rupee figures that appear in the findings or the facts block. " +
        'Reply with JSON only, no prose: {"day30":[...],"day60":[...],"day90":[...],"boldMove":"...","promise":<₹ per month the user should pay themselves first>,"confidence":<0-100>}. Each list has 2-3 short imperative actions.',
      prompt: [
        `FACTS: income ${inr(profile.income)}/mo, spend ${inr(snap.budget.total)}, surplus ${inr(snap.allocation.surplus)}, savings ${inr(profile.savings)}, cushion gap ${inr(snap.cushion.gap)}, better tax regime ${snap.tax.better} (saves ${inr(snap.tax.saving)}/yr).`,
        `BUDGET: ${cap(outputs.budget)}`,
        `RISK: ${cap(outputs.risk)}`,
        `INVEST: ${cap(outputs.invest)}`,
        `MARKET: ${cap(outputs.market, 300)}`,
      ].join("\n"),
      temperature: 0.3,
      abortSignal: AbortSignal.timeout(45_000),
    });
    plan = parsePlan(r.text);
    if (plan) {
      emit({ type: "agent", id: "cfo", status: "done", text: plan.boldMove, receipts: [], ms: Date.now() - start });
      emit({ type: "plan", plan, source: "model" });
    } else {
      throw new Error("The CFO reply was not valid plan JSON.");
    }
  } catch (err) {
    const fallback = enginePlan(profile, snap);
    emit({ type: "agent", id: "cfo", status: "error", text: `${describe(err)} The rules engine wrote the plan instead.`, ms: Date.now() - start });
    emit({ type: "plan", plan: fallback, source: "engine" });
  }
  emit({ type: "done", ms: Date.now() - t0 });
}

/* ───────────────────────── keyless engine council ───────────────────────── */

async function runEngineCouncil(profile: Profile, snap: Snapshot, emit: Emit, t0: number) {
  const ids: AgentId[] = ["budget", "risk", "invest", "market"];
  for (const id of ids) emit({ type: "agent", id, status: "running" });
  // Short, staggered pauses so the parallel fan-out is visible; no network involved.
  await Promise.all(
    ids.map(async (id, i) => {
      await sleep(350 + i * 260);
      emit({ type: "agent", id, status: "done", text: engineText(id, profile, snap), receipts: engineReceipts(id, snap), ms: 350 + i * 260 });
    }),
  );
  emit({ type: "agent", id: "cfo", status: "running" });
  await sleep(500);
  const plan = enginePlan(profile, snap);
  emit({ type: "agent", id: "cfo", status: "done", text: plan.boldMove, receipts: [], ms: 500 });
  emit({ type: "plan", plan, source: "engine" });
  emit({ type: "done", ms: Date.now() - t0 });
}

export function engineText(id: AgentId, p: Profile, s: Snapshot): string {
  const b = s.budget;
  switch (id) {
    case "budget": {
      const big = b.biggest;
      const wantsOver = b.anomalies.find((a) => a.label === "Wants");
      return [
        big ? `1. ${big.label} takes ${inr(big.amount)} a month (${pct((big.amount / p.income) * 100)} of income).` : "1. No expenses entered yet.",
        `2. Needs are ${pct(b.needsPct)} and wants ${pct(b.wantsPct)} of income, against a 50/30 guide.`,
        wantsOver
          ? `3. Wants run ${inr(wantsOver.excess)} over the 30% line. Cutting that alone lifts your savings rate to ${pct(b.savingsRate + (wantsOver.excess / p.income) * 100)}.`
          : `3. Your savings rate is ${pct(b.savingsRate, 1)}; wants are inside the 30% line.`,
      ].join(" ");
    }
    case "risk": {
      const level = b.surplus < 0 || s.cushion.runwayMonths < 2 ? "HIGH" : s.cushion.runwayMonths < 6 ? "MEDIUM" : "LOW";
      const shortGoal = s.goals.find((g) => !g.feasible);
      return `${level}. Your cushion covers ${fmtMonths(s.cushion.runwayMonths)} of spending; six months needs ${inr(s.cushion.target)}.` +
        (shortGoal ? ` ${shortGoal.goal.name} is short by ${inr(shortGoal.shortfall)} a month.` : " Every goal is funded at today's surplus.") +
        (s.cushion.gap > 0 ? ` Immediate fix: route ${inr(s.allocation.cushionTopUp)} a month to a liquid fund until the gap closes.` : "");
    }
    case "invest": {
      const sip = s.allocation.investable;
      return `With ${inr(sip)} a month investable after the cushion top-up, a 10-year SIP at 12% grows to about ${inr(s.projections.flat10y)}, or ${inr(s.projections.stepUp10y)} if you raise it 10% a year. ` +
        `The ${s.tax.better} tax regime is cheaper for you by ${inr(s.tax.saving)} a year. General information, not SEBI-registered advice.`;
    }
    case "market":
      return "Live market figures need a Groq API key. This plan is built only on your own numbers, so it holds whatever rates do this month.";
    case "cfo":
      return enginePlan(p, s).boldMove;
  }
}

function engineReceipts(id: AgentId, s: Snapshot): Receipt[] {
  if (id === "budget") return [{ tool: "readBudget", input: {}, output: { surplus: Math.round(s.budget.surplus), savingsRatePct: +s.budget.savingsRate.toFixed(1) } }];
  if (id === "risk") return [{ tool: "readCushion", input: {}, output: { runwayMonths: +s.cushion.runwayMonths.toFixed(1), gap: Math.round(s.cushion.gap) } }];
  if (id === "invest") return [{ tool: "compareTaxRegimes", input: {}, output: { better: s.tax.better, savingPerYear: Math.round(s.tax.saving) } }];
  return [];
}

export function enginePlan(p: Profile, s: Snapshot): Plan {
  const b = s.budget;
  const a = s.allocation;
  const wantsCut = Math.round(Math.max(0, b.wants - p.income * 0.3) / 500) * 500;
  const first = s.goals[0];
  const promise = Math.max(0, Math.round((a.surplus + wantsCut) / 500) * 500);
  return {
    day30: [
      a.cushionTopUp > 0
        ? `Set a ${inr(a.cushionTopUp)} monthly auto-transfer to a liquid fund for your emergency cushion.`
        : "Keep the emergency cushion where it is; it already covers six months.",
      wantsCut > 0 ? `Trim wants by ${inr(wantsCut)} a month, starting with ${b.biggest?.kind === "want" ? b.biggest.label : "eating out"}.` : "Hold spending flat; wants are within 30% of income.",
      `File your investment declaration under the ${s.tax.better} regime; it saves ${inr(s.tax.saving)} this year.`,
    ],
    day60: [
      a.investable > 0 ? `Start a ${inr(Math.round(a.investable * 0.6 / 500) * 500)} monthly Nifty 50 index fund SIP.` : "Free up a surplus before starting any SIP.",
      first ? `Open a separate goal account for ${first.goal.name} at ${inr(first.allocated)} a month.` : "Name one goal with an amount and a date.",
    ],
    day90: [
      "Review the quarter's statements and move any unspent want budget into the SIP.",
      "Set a 10% annual step-up on every SIP to match your next increment.",
    ],
    boldMove: `Pay yourself ${inr(promise)} on salary day, before rent.`,
    promise,
    confidence: Math.max(20, Math.min(95, s.score)),
  };
}

/* ───────────────────────── helpers ───────────────────────── */

export function parsePlan(text: string): Plan | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const parsed = PlanSchema.safeParse(JSON.parse(m[0]));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function pickModels() {
  const { budget, risk, invest, market, cfo } = MODEL_IDS;
  return { budget, risk, invest, market, cfo };
}

const clean = (t: string) => t.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\*\*/g, "").trim();
const cap = (t = "", n = 420) => (t.length > n ? `${t.slice(0, n)}…` : t);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function describe(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/abort|timeout/i.test(msg)) return "The model took longer than 45 seconds.";
  if (/401|invalid api key/i.test(msg)) return "Groq rejected the API key.";
  if (/429|rate/i.test(msg)) return "Groq rate limit reached.";
  if (/model.*(not found|decommissioned|does not exist)/i.test(msg)) return "This model is no longer available on Groq.";
  return "The model call failed.";
}
