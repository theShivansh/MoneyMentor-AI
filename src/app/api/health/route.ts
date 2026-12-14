import { generateText } from "ai";
import { ALL_MODEL_IDS } from "@/lib/agents/models";
import { groqFor } from "@/lib/agents/run";
import { userKey } from "@/lib/api/common";
import { supabaseEnabled } from "@/lib/supabase/env";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * GET /api/health → config status only (no model calls).
 * GET /api/health?ping=1 → also sends a 1-token prompt to every model the agents use, so a
 * shut-down model shows up before users hit it. Uses a few requests of the Groq daily quota.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = { groqKey: Boolean(process.env.GROQ_API_KEY), supabase: supabaseEnabled, mode: process.env.GROQ_API_KEY ? "live" : "demo" };
  if (!url.searchParams.get("ping")) return Response.json(base);
  const groq = groqFor(userKey(req));
  if (!groq) return Response.json({ ...base, models: [] });
  const models = await Promise.all(ALL_MODEL_IDS.map(async (id) => {
    const t0 = Date.now();
    try {
      await generateText({ model: groq(id), prompt: "Reply with OK.", maxOutputTokens: 16, maxRetries: 0 });
      return { id, ok: true, ms: Date.now() - t0 };
    } catch (e) {
      return { id, ok: false, ms: Date.now() - t0, error: String((e as Error).message).slice(0, 160) };
    }
  }));
  return Response.json({ ...base, models });
}
