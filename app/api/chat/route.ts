import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { groqFactory, resolveKey } from "@/lib/agents/models";
import { firstAvailable } from "@/lib/agents/availability";
import { ProfileSchema } from "@/lib/agents/schema";
import { financeTools } from "@/lib/agents/tools";
import { snapshot } from "@/lib/engine/snapshot";
import { inr, pct } from "@/lib/engine/format";
import { rateLimit } from "@/lib/ratelimit";
import type { Profile } from "@/lib/engine/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!rateLimit(req, 20)) {
    return Response.json({ error: "Too many messages. Wait a minute." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { messages?: UIMessage[]; profile?: unknown } | null;
  const messages = Array.isArray(body?.messages) ? body!.messages.slice(-16) : [];
  const parsed = ProfileSchema.safeParse(body?.profile);
  if (!parsed.success || messages.length === 0) {
    return Response.json({ error: "Send messages and a valid profile." }, { status: 422 });
  }
  const profile = parsed.data;
  const key = resolveKey(req);

  if (!key) return engineReply(profile, messages);

  const s = snapshot(profile);
  // Primary chat model, or its free-tier fallback if the primary is rate-limited or retired.
  const candidates = groqFactory(key).chain("chat");
  const pick = await firstAvailable(candidates.map((c) => c.id), key);
  const chosen = candidates.find((c) => c.id === pick) ?? candidates[0];
  const result = streamText({
    model: chosen.model,
    system:
      "You are MoneyMentor, a calm, direct personal-finance advisor for India. " +
      "Use the tools for every number; never estimate maths yourself. Rupees with Indian grouping. " +
      "Answer in at most 5 short sentences. Recommend categories (index funds, ELSS, PPF, NPS), not named schemes. " +
      "If asked about something outside personal finance, say so briefly and steer back. " +
      `Context: income ${inr(profile.income)}/mo, spend ${inr(s.budget.total)}, savings rate ${pct(s.budget.savingsRate, 1)}, health ${s.score}/100.`,
    messages: await convertToModelMessages(messages),
    tools: financeTools(profile),
    stopWhen: isStepCount(5),
    temperature: 0.5,
    maxOutputTokens: 900,
    providerOptions: chosen.id.startsWith("openai/gpt-oss") ? { groq: { reasoningEffort: "low" } } : undefined,
    abortSignal: AbortSignal.timeout(50_000),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: () => "The advisor could not reach Groq. Check the API key or try again in a minute.",
    }),
  });
}

/** Without a key the chat still answers the common questions from the engine. */
function engineReply(profile: Profile, messages: UIMessage[]) {
  const last = messages[messages.length - 1];
  const q = (last?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .toLowerCase();
  const s = snapshot(profile);
  let text: string;
  if (/tax|regime|80c|hra/.test(q)) {
    text = `For a gross salary of ${inr(profile.annualGross)}, the new regime costs ${inr(s.tax.newRegime.total)} and the old regime ${inr(s.tax.oldRegime.total)} with your deductions. The ${s.tax.better} regime saves ${inr(s.tax.saving)} a year.`;
  } else if (/emergency|cushion|runway|job/.test(q)) {
    text = `Your savings cover ${s.cushion.runwayMonths.toFixed(1)} months of spending. Six months is ${inr(s.cushion.target)}, so the gap is ${inr(s.cushion.gap)}.`;
  } else if (/sip|invest|mutual|index/.test(q)) {
    text = `After the cushion top-up you can invest ${inr(s.allocation.investable)} a month. At 12% that reaches about ${inr(s.projections.flat10y)} in 10 years, or ${inr(s.projections.stepUp10y)} with a 10% yearly step-up.`;
  } else {
    text = `You save ${pct(s.budget.savingsRate, 1)} of income, ${inr(s.budget.surplus)} a month, and your health score is ${s.score}. Ask about tax, your emergency cushion or SIPs.`;
  }
  text += " (Answered by the rules engine. Add a Groq API key for open-ended questions.)";

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const id = "engine-" + Date.now();
      writer.write({ type: "text-start", id });
      for (const word of text.split(/(?<= )/)) {
        writer.write({ type: "text-delta", id, delta: word });
        await new Promise((r) => setTimeout(r, 12));
      }
      writer.write({ type: "text-end", id });
    },
  });
  return createUIMessageStreamResponse({ stream });
}
