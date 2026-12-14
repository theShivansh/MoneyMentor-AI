import "server-only";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";

export const ProfileInput = z.object({
  income: z.number().min(0).max(1e9),
  expenses: z.record(z.string().max(40), z.number().min(0).max(1e9)).refine((o) => Object.keys(o).length <= 30),
  savings: z.number().min(0).max(1e11).default(0),
  target: z.number().min(0).max(1e11).nullish(),
  timeline: z.number().int().min(1).max(600).nullish(),
  spendSummary: z.string().max(2000).optional(),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

/** A user's own Groq key, sent from the browser only for their own requests; never stored. */
export const userKey = (req: Request) => {
  const k = req.headers.get("x-groq-key")?.trim();
  return k && /^gsk_[A-Za-z0-9]{20,}$/.test(k) ? k : undefined;
};

export const isDemo = (req: Request) => !userKey(req) && !process.env.GROQ_API_KEY;

/**
 * Daily cap per signed-in user on the shared key (DAILY_AI_RUNS, default 20).
 * Users bringing their own key, and demo mode, skip it. Without Supabase there is no per-user cap.
 */
export async function checkQuota(req: Request): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
  if (userKey(req) || isDemo(req)) return { ok: true };
  const sb = await serverClient();
  if (!sb) return { ok: true };
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return { ok: false, status: 401, message: "Sign in to use the AI agents, or add your own Groq key in Settings." };
  const { data, error } = await sb.rpc("bump_ai_usage");
  const cap = Number(process.env.DAILY_AI_RUNS ?? 20);
  if (!error && typeof data === "number" && data > cap) return { ok: false, status: 429, message: `You've used today's ${cap} AI runs. They reset at 5:30 am India time, or add your own Groq key in Settings.` };
  return { ok: true };
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });
