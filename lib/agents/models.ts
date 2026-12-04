import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";
import type { AgentId } from "./schema";

/**
 * Groq model registry — free-tier models only (checked against
 * console.groq.com/docs/rate-limits and /docs/deprecations, Dec 2026).
 *
 * Free plan text models: openai/gpt-oss-120b, openai/gpt-oss-20b, qwen/qwen3.8-27b.
 * Each is capped at about 8K tokens/minute on the free plan, so the council
 * spreads its five agents across all three and every agent has a fallback.
 */
export type ModelRole = AgentId | "chat";

export const FREE_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"] as const;

/** Shut down by Groq. Never used, even if an env override names one. */
export const RETIRED_MODELS = new Set([
  "groq/compound", "groq/compound-mini", "compound-beta", "compound-beta-mini",
  "llama-3.3-70b-versatile", "llama-3.1-8b-instant", "llama3-70b-8192", "llama3-8b-8192",
  "meta-llama/llama-4-scout-17b-16e-instruct", "meta-llama/llama-4-maverick-17b-128e-instruct",
  "meta-llama/llama-guard-4-12b", "deepseek-r1-distill-llama-70b",
  "qwen/qwen3.6-27b", "qwen/qwen3-32b", "qwen-qwq-32b",
  "moonshotai/kimi-k2-instruct", "moonshotai/kimi-k2-instruct-0905",
  "gemma2-9b-it", "mistral-saba-24b", "mixtral-8x7b-32768",
]);

/** Primary first, then fallback. */
const DEFAULT_CHAINS: Record<ModelRole, string[]> = {
  budget: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  risk: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
  invest: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  market: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"], // with Groq's built-in browser_search tool
  cfo: ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"], // no tools needed; its own token quota
  chat: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
};

const ENV: Record<ModelRole, string> = {
  budget: "MM_MODEL_BUDGET", risk: "MM_MODEL_RISK", invest: "MM_MODEL_INVEST",
  market: "MM_MODEL_MARKET", cfo: "MM_MODEL_CFO", chat: "MM_MODEL_CHAT",
};

/** An env override replaces the primary; retired IDs are dropped. */
export function modelChain(role: ModelRole, env: Record<string, string | undefined> = process.env): string[] {
  const override = env[ENV[role]]?.trim();
  const chain = override ? [override, ...DEFAULT_CHAINS[role]] : DEFAULT_CHAINS[role];
  const live = [...new Set(chain)].filter((id) => !RETIRED_MODELS.has(id));
  if (override && RETIRED_MODELS.has(override)) {
    console.warn(`[models] ${ENV[role]}=${override} is retired by Groq; using ${live[0]}.`);
  }
  return live;
}

export const MODEL_IDS: Record<ModelRole, string> = Object.fromEntries(
  (Object.keys(DEFAULT_CHAINS) as ModelRole[]).map((r) => [r, modelChain(r)[0]]),
) as Record<ModelRole, string>;

/** Server key wins. A visitor's own key (BYOK) is accepted only if the server has none. */
export function resolveKey(req: Request): string | null {
  const server = process.env.GROQ_API_KEY?.trim();
  if (server) return server;
  const byok = req.headers.get("x-groq-key")?.trim();
  if (byok && /^gsk_[A-Za-z0-9]{20,}$/.test(byok)) return byok;
  return null;
}

export interface ModelFactory {
  /** Ordered candidates for a role: primary, then fallback. */
  chain: (role: ModelRole) => { id: string; model: LanguageModel }[];
  /** Groq's server-side web search, available on gpt-oss models. */
  browserSearch: () => ReturnType<ReturnType<typeof createGroq>["tools"]["browserSearch"]>;
}

export function groqFactory(apiKey: string): ModelFactory {
  const groq = createGroq({ apiKey });
  return {
    chain: (role) => modelChain(role).map((id) => ({ id, model: groq(id) })),
    browserSearch: () => groq.tools.browserSearch({}),
  };
}

/** Errors worth retrying on the next model in the chain (not bad keys). */
export function shouldFallBack(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { statusCode?: number })?.statusCode;
  if (status === 401 || /invalid api key/i.test(msg)) return false;
  return status === 429 || status === 404 || status === 400 || status === 503 || /rate|decommission|not found|does not exist|unavailable|overloaded|timeout|abort/i.test(msg);
}
