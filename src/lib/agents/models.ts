/**
 * One place for every model id. Checked against Groq's models and deprecations pages on 12 Dec 2026:
 * gpt-oss-120b and gpt-oss-20b are Production; qwen/qwen3.8-27b is Preview (fallback only).
 * Shut down and removed: deepseek-r1-distill-llama-70b (2 Oct 2025), qwen/qwen3.6-27b (14 Sep 2026),
 * groq/compound (21 Sep 2026), compound-beta.
 */
export type AgentId = "budget" | "risk" | "investment" | "research" | "supervisor" | "chat";
export type Effort = "low" | "medium" | "high";

export interface AgentModel { primary: string; fallback: string; effort?: Effort; label: string }

export const MODELS: Record<AgentId, AgentModel> = {
  budget:     { primary: "openai/gpt-oss-20b",  fallback: "openai/gpt-oss-120b", effort: "low",    label: "Budget Analyst" },
  risk:       { primary: "openai/gpt-oss-20b",  fallback: "openai/gpt-oss-120b", effort: "low",    label: "Risk Assessor" },
  investment: { primary: "openai/gpt-oss-120b", fallback: "qwen/qwen3.8-27b",    effort: "medium", label: "Investment Advisor" },
  research:   { primary: "openai/gpt-oss-20b",  fallback: "openai/gpt-oss-120b", effort: "low",    label: "Web Researcher" },
  supervisor: { primary: "openai/gpt-oss-120b", fallback: "openai/gpt-oss-20b",  effort: "medium", label: "Supervisor CFO" },
  chat:       { primary: "openai/gpt-oss-20b",  fallback: "qwen/qwen3.8-27b",    effort: "low",    label: "Chat Advisor" },
};

/** gpt-oss models accept reasoningEffort low/medium/high; qwen does not take those values. */
export const supportsEffort = (model: string) => model.startsWith("openai/gpt-oss");
export const ALL_MODEL_IDS = Array.from(new Set(Object.values(MODELS).flatMap((m) => [m.primary, m.fallback])));
