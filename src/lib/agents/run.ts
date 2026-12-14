import "server-only";
import { createGroq } from "@ai-sdk/groq";
import { generateText, streamText } from "ai";
import { MODELS, AgentId, supportsEffort } from "./models";
import { stripCitations } from "./plan";

export class RateLimitError extends Error {}

export function groqFor(apiKey?: string) {
  const key = apiKey || process.env.GROQ_API_KEY;
  return key ? createGroq({ apiKey: key }) : null;
}

const isRateLimit = (e: unknown) => /429|rate limit|rate_limit/i.test(String((e as Error)?.message ?? e));

function providerOptions(model: string, agent: AgentId) {
  const effort = MODELS[agent].effort;
  return supportsEffort(model) && effort ? { groq: { reasoningEffort: effort } } : undefined;
}

/** One agent call: primary model, then the fallback model. Returns text plus which model answered. */
export async function runAgent(agent: AgentId, system: string, user: string, apiKey?: string, maxOutputTokens = 900) {
  const groq = groqFor(apiKey);
  if (!groq) throw new Error("no-key");
  const { primary, fallback } = MODELS[agent];
  let lastErr: unknown;
  for (const model of [primary, fallback]) {
    try {
      const r = await generateText({
        model: groq(model), system, prompt: user, maxOutputTokens, temperature: 0.5, maxRetries: 1,
        providerOptions: providerOptions(model, agent) as never,
      });
      if (r.text.trim()) return { text: r.text.trim(), model };
    } catch (e) {
      lastErr = e;
      if (isRateLimit(e) && model === fallback) throw new RateLimitError("Groq rate limit");
    }
  }
  if (isRateLimit(lastErr)) throw new RateLimitError("Groq rate limit");
  throw lastErr instanceof Error ? lastErr : new Error("empty response");
}

/** Web Researcher: gpt-oss with Groq's server-side browser search (free text; no structured output). */
export async function runResearch(system: string, user: string, apiKey?: string) {
  const groq = groqFor(apiKey);
  if (!groq) throw new Error("no-key");
  const { primary, fallback } = MODELS.research;
  let lastErr: unknown;
  for (const model of [primary, fallback]) {
    try {
      const r = await generateText({
        model: groq(model), system, prompt: user, maxOutputTokens: 2000, maxRetries: 1,
        tools: { browser_search: groq.tools.browserSearch({}) },
        toolChoice: "required",
        providerOptions: { groq: { reasoningEffort: "low" } } as never,
      });
      if (r.text.trim()) return { text: stripCitations(r.text), model, sources: (await r.sources)?.length ?? 0 };
    } catch (e) { lastErr = e; }
  }
  if (isRateLimit(lastErr)) throw new RateLimitError("Groq rate limit");
  throw lastErr instanceof Error ? lastErr : new Error("empty response");
}

export function streamAgent(agent: AgentId, system: string, messagesOrPrompt: { prompt?: string; messages?: { role: "user" | "assistant"; content: string }[] }, apiKey?: string, model?: string) {
  const groq = groqFor(apiKey);
  if (!groq) throw new Error("no-key");
  const m = model ?? MODELS[agent].primary;
  return streamText({
    model: groq(m), system, maxOutputTokens: 1200, temperature: 0.55, maxRetries: 1,
    providerOptions: providerOptions(m, agent) as never,
    ...(messagesOrPrompt.messages ? { messages: messagesOrPrompt.messages } : { prompt: messagesOrPrompt.prompt ?? "" }),
  });
}
