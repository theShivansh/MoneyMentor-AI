import { describe, expect, it } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { runCouncil, parsePlan, enginePlan } from "../lib/agents/council";
import type { CouncilEvent } from "../lib/agents/schema";
import { ProfileSchema } from "../lib/agents/schema";
import { DEFAULT_PROFILE } from "../lib/engine/defaults";
import { snapshot } from "../lib/engine/snapshot";

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 10, text: 10, reasoning: 0 },
};
const stop = { unified: "stop", raw: "stop" } as const;
const toolStop = { unified: "tool-calls", raw: "tool_calls" } as const;

/** A model that first calls readBudget, then writes a sentence quoting the tool output. */
function toolThenText(text: string) {
  let call = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => {
      call++;
      if (call === 1) {
        return {
          content: [{ type: "tool-call", toolCallId: "c1", toolName: "readBudget", input: "{}" }],
          finishReason: toolStop, usage, warnings: [],
        } as never;
      }
      return { content: [{ type: "text", text }], finishReason: stop, usage, warnings: [] } as never;
    },
  });
}

const planJson = JSON.stringify({
  day30: ["Move ₹8,000 to a liquid fund."], day60: ["Start a ₹12,000 index SIP."], day90: ["Step up SIPs by 10%."],
  boldMove: "Pay yourself ₹20,000 first.", promise: 20000, confidence: 78,
});

const browserSearch = () => ({ type: "provider", id: "groq.browser_search", args: {} });
/** Build a ModelFactory from per-role mock chains. */
function factory(pick: (role: string) => MockLanguageModelV4 | MockLanguageModelV4[]) {
  return {
    chain: (role: string) => [pick(role)].flat().map((m, i) => ({ id: `mock-${role}-${i}`, model: m })),
    browserSearch,
  };
}

async function collect(model: ReturnType<typeof factory> | null) {
  const events: CouncilEvent[] = [];
  await runCouncil(DEFAULT_PROFILE, model as never, (e) => events.push(e));
  return events;
}

describe("council · live mode with mocked Groq", () => {
  it("fans out four agents, records tool receipts, and the CFO returns a valid plan", async () => {
    const models: Record<string, MockLanguageModelV4> = {
      budget: toolThenText("1. Rent is the largest line."),
      risk: toolThenText("MEDIUM. Cushion is thin."),
      invest: toolThenText("Index fund SIP. General information."),
      market: new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: "Repo rate 5.25% (RBI, Dec 2026)." }], finishReason: stop, usage, warnings: [] } as never }),
      cfo: new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: "Here you go: " + planJson }], finishReason: stop, usage, warnings: [] } as never }),
    };
    const events = await collect(factory((id) => models[id]));

    expect(events[0]).toMatchObject({ type: "start", mode: "live" });
    const done = events.filter((e) => e.type === "agent" && e.status === "done");
    expect(done.map((e) => (e as { id: string }).id).sort()).toEqual(["budget", "cfo", "invest", "market", "risk"]);
    const budgetDone = done.find((e) => (e as { id: string }).id === "budget") as Extract<CouncilEvent, { status: "done" }>;
    expect(budgetDone.receipts[0].tool).toBe("readBudget");
    expect((budgetDone.receipts[0].output as { surplus: number }).surplus).toBe(snapshot(DEFAULT_PROFILE).budget.surplus);
    const plan = events.find((e) => e.type === "plan") as Extract<CouncilEvent, { type: "plan" }>;
    expect(plan.source).toBe("model");
    expect(plan.plan.promise).toBe(20000);
    expect(events.at(-1)?.type).toBe("done");
  });

  it("falls back to the engine when a model throws or the CFO returns junk", async () => {
    const boom = new MockLanguageModelV4({ doGenerate: async () => { throw new Error("401 invalid api key"); } });
    const junk = new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: "not json" }], finishReason: stop, usage, warnings: [] } as never });
    const events = await collect(factory((id) => (id === "cfo" ? junk : boom)));
    const errs = events.filter((e) => e.type === "agent" && e.status === "error");
    expect(errs.length).toBe(5);
    expect((errs[0] as { text: string }).text).toMatch(/rejected the API key|rules engine|unavailable/);
    const plan = events.find((e) => e.type === "plan") as Extract<CouncilEvent, { type: "plan" }>;
    expect(plan.source).toBe("engine");
  });
});

describe("council · model fallback chain", () => {
  it("moves to the next free model when the first is rate-limited", async () => {
    const limited = new MockLanguageModelV4({ doGenerate: async () => { throw Object.assign(new Error("429 rate_limit_exceeded"), { statusCode: 429 }); } });
    const ok = new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: "LOW. Fine." }], finishReason: stop, usage, warnings: [] } as never });
    const cfo = new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: planJson }], finishReason: stop, usage, warnings: [] } as never });
    const events = await collect(factory((id) => (id === "cfo" ? cfo : [limited, ok])));
    const risk = events.find((e) => e.type === "agent" && e.id === "risk" && e.status === "done") as { model?: string };
    expect(risk.model).toBe("mock-risk-1");
    expect(ok.doGenerateCalls.length).toBeGreaterThan(0);
  });
  it("does not retry other models on a bad key", async () => {
    const bad = new MockLanguageModelV4({ doGenerate: async () => { throw Object.assign(new Error("401 invalid api key"), { statusCode: 401 }); } });
    const spare = new MockLanguageModelV4({ doGenerate: { content: [{ type: "text", text: "x" }], finishReason: stop, usage, warnings: [] } as never });
    await collect(factory(() => [bad, spare]));
    expect(spare.doGenerateCalls.length).toBe(0);
  });
});

describe("council · keyless engine mode", () => {
  it("runs without any model and produces an engine plan", async () => {
    const events = await collect(null);
    expect(events[0]).toMatchObject({ type: "start", mode: "engine" });
    expect(events.filter((e) => e.type === "agent" && e.status === "done")).toHaveLength(5);
    const plan = events.find((e) => e.type === "plan") as Extract<CouncilEvent, { type: "plan" }>;
    expect(plan.source).toBe("engine");
    expect(plan.plan.day30.length).toBeGreaterThan(0);
  });
});

describe("plan parsing and validation", () => {
  it("extracts JSON wrapped in prose", () => {
    expect(parsePlan("Sure! " + planJson + " Hope it helps")?.confidence).toBe(78);
  });
  it("rejects malformed plans", () => {
    expect(parsePlan('{"day30":[]}')).toBeNull();
    expect(parsePlan("no braces")).toBeNull();
  });
  it("engine plan always validates", () => {
    const p = enginePlan(DEFAULT_PROFILE, snapshot(DEFAULT_PROFILE));
    expect(p.promise).toBeGreaterThan(0);
    expect(p.boldMove).toMatch(/₹/);
  });
  it("profile schema accepts the default and rejects nonsense", () => {
    expect(ProfileSchema.safeParse(DEFAULT_PROFILE).success).toBe(true);
    expect(ProfileSchema.safeParse({ ...DEFAULT_PROFILE, income: -5 }).success).toBe(false);
    expect(ProfileSchema.safeParse({ ...DEFAULT_PROFILE, expenses: new Array(40).fill(DEFAULT_PROFILE.expenses[0]) }).success).toBe(false);
  });
});
