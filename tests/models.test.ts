import { describe, expect, it } from "vitest";
import { FREE_MODELS, MODEL_IDS, RETIRED_MODELS, modelChain, shouldFallBack } from "../lib/agents/models";

describe("model registry", () => {
  it("uses only free-tier, non-retired models by default", () => {
    for (const id of Object.values(MODEL_IDS)) {
      expect(FREE_MODELS).toContain(id);
      expect(RETIRED_MODELS.has(id)).toBe(false);
    }
  });
  it("every role has a fallback on a different model", () => {
    for (const role of ["budget", "risk", "invest", "market", "cfo", "chat"] as const) {
      const c = modelChain(role, {});
      expect(c.length).toBeGreaterThanOrEqual(2);
      expect(new Set(c).size).toBe(c.length);
    }
  });
  it("ignores an env override that names a retired model", () => {
    expect(modelChain("market", { MM_MODEL_MARKET: "groq/compound-mini" })[0]).toBe("openai/gpt-oss-20b");
    expect(modelChain("cfo", { MM_MODEL_CFO: "deepseek-r1-distill-llama-70b" })).not.toContain("deepseek-r1-distill-llama-70b");
  });
  it("accepts a live override as the new primary", () => {
    expect(modelChain("chat", { MM_MODEL_CHAT: "openai/gpt-oss-20b" })[0]).toBe("openai/gpt-oss-20b");
  });
  it("spreads the council over all three free models", () => {
    expect(new Set(Object.values(MODEL_IDS)).size).toBe(3);
  });
  it("falls back on rate limits and retired models, not on bad keys", () => {
    expect(shouldFallBack(Object.assign(new Error("x"), { statusCode: 429 }))).toBe(true);
    expect(shouldFallBack(new Error("The model `x` has been decommissioned"))).toBe(true);
    expect(shouldFallBack(Object.assign(new Error("Invalid API key"), { statusCode: 401 }))).toBe(false);
  });
});
