import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";
import type { AgentId } from "./schema";

/**
 * Groq model registry (checked against console.groq.com/docs/models, Dec 2026).
 * Every id is overridable by env so a deprecation never needs a code change.
 */
export const MODEL_IDS: Record<AgentId | "chat", string> = {
  budget: process.env.MM_MODEL_BUDGET ?? "openai/gpt-oss-120b",
  risk: process.env.MM_MODEL_RISK ?? "openai/gpt-oss-20b",
  invest: process.env.MM_MODEL_INVEST ?? "openai/gpt-oss-120b",
  market: process.env.MM_MODEL_MARKET ?? "groq/compound-mini",
  cfo: process.env.MM_MODEL_CFO ?? "openai/gpt-oss-120b",
  chat: process.env.MM_MODEL_CHAT ?? "openai/gpt-oss-120b",
};

/** Server key wins. A visitor's own key (BYOK) is accepted only if the server has none. */
export function resolveKey(req: Request): string | null {
  const server = process.env.GROQ_API_KEY?.trim();
  if (server) return server;
  const byok = req.headers.get("x-groq-key")?.trim();
  if (byok && /^gsk_[A-Za-z0-9]{20,}$/.test(byok)) return byok;
  return null;
}

export type ModelFactory = (id: AgentId | "chat") => LanguageModel;

export function groqFactory(apiKey: string): ModelFactory {
  const groq = createGroq({ apiKey });
  return (id) => groq(MODEL_IDS[id]);
}
