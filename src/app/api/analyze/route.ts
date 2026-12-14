import { budgetFacts, inr } from "@/lib/engines";
import { demoBudget, demoInvestment, demoResearch, demoRisk, demoSupervisor } from "@/lib/agents/demo";
import { MODELS } from "@/lib/agents/models";
import { parsePlan } from "@/lib/agents/plan";
import { budgetPrompt, investmentPrompt, researchPrompt, riskPrompt, supervisorPrompt } from "@/lib/agents/prompts";
import { RateLimitError, runAgent, runResearch, streamAgent } from "@/lib/agents/run";
import { checkQuota, isDemo, json, ProfileInput, userKey } from "@/lib/api/common";

export const runtime = "nodejs";
export const maxDuration = 60;

type Ev =
  | { type: "agent"; id: string; ok: boolean; text: string; model: string; ms: number; demo?: boolean }
  | { type: "plan-delta"; text: string }
  | { type: "done"; plan: ReturnType<typeof parsePlan>; model: string; demo: boolean }
  | { type: "error"; message: string };

/**
 * Four specialists run in parallel (Promise.allSettled), then the supervisor streams its plan.
 * Response is NDJSON so the page can show each agent the moment it lands.
 */
export async function POST(req: Request) {
  const parsed = ProfileInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Check the profile figures and try again." }, 400);
  const q = await checkQuota(req);
  if (!q.ok) return json({ error: q.message }, q.status);

  const p = parsed.data;
  const f = budgetFacts(p.income, p.expenses, p.savings, p.target, p.timeline);
  const key = userKey(req);
  const demo = isDemo(req);
  const spend = p.spendSummary ? `\n\nFrom their bank statement: ${p.spendSummary}` : "";

  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: Ev) => controller.enqueue(new TextEncoder().encode(JSON.stringify(e) + "\n"));
      try {
        if (demo) {
          const out = { budget: demoBudget(f, p.expenses), risk: demoRisk(f), investment: demoInvestment(f), research: demoResearch };
          for (const [id, text] of Object.entries(out)) send({ type: "agent", id, ok: true, text, model: "demo", ms: 0, demo: true });
          const plan = demoSupervisor(f);
          for (const chunk of plan.match(/[\s\S]{1,80}/g) ?? []) send({ type: "plan-delta", text: chunk });
          send({ type: "done", plan: parsePlan(plan), model: "demo", demo: true });
          return controller.close();
        }
        const b = budgetPrompt(f, p.expenses), r = riskPrompt(f), i = investmentPrompt(f);
        const jobs: [string, () => Promise<{ text: string; model: string }>][] = [
          ["budget", () => runAgent("budget", b.system, b.user + spend, key)],
          ["risk", () => runAgent("risk", r.system, r.user + spend, key)],
          ["investment", () => runAgent("investment", i.system, i.user, key)],
          ["research", () => runResearch(researchPrompt.system, researchPrompt.user, key)],
        ];
        const results: Record<string, string> = {};
        await Promise.allSettled(jobs.map(async ([id, fn]) => {
          const t0 = Date.now();
          try {
            const res = await fn();
            results[id] = res.text;
            send({ type: "agent", id, ok: true, text: res.text, model: res.model, ms: Date.now() - t0 });
          } catch (e) {
            const msg = e instanceof RateLimitError ? "Groq's free-tier limit was reached. Wait a minute and run again." : "This agent didn't answer.";
            results[id] = "unavailable";
            send({ type: "agent", id, ok: false, text: msg, model: MODELS[id as keyof typeof MODELS].primary, ms: Date.now() - t0 });
          }
        }));
        const s = supervisorPrompt(f, results as never);
        let full = "", model = MODELS.supervisor.primary;
        try {
          const st = streamAgent("supervisor", s.system, { prompt: s.user }, key, model);
          for await (const delta of st.textStream) { full += delta; send({ type: "plan-delta", text: delta }); }
        } catch {
          model = MODELS.supervisor.fallback;
          const st = streamAgent("supervisor", s.system, { prompt: s.user }, key, model);
          for await (const delta of st.textStream) { full += delta; send({ type: "plan-delta", text: delta }); }
        }
        send({ type: "done", plan: parsePlan(full), model, demo: false });
      } catch (e) {
        send({ type: "error", message: e instanceof RateLimitError ? "Groq's free-tier limit was reached. Wait a minute and run again." : `The plan couldn't be finished (${inr(f.net)} surplus figures are still shown).` });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
