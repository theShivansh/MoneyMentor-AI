import { z } from "zod";
import { demoResearch } from "@/lib/agents/demo";
import { runResearch } from "@/lib/agents/run";
import { checkQuota, isDemo, json, userKey } from "@/lib/api/common";
import { serverClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;


const Body = z.object({ topic: z.string().min(3).max(160), refresh: z.boolean().optional() });
const TTL_MS = 12 * 60 * 60 * 1000;
const memo = new Map<string, { body: string; at: number; sources: number }>(); // per-instance cache when Supabase is off

/** Browser-search research on one topic, cached for 12 hours to protect the Groq daily limit. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Pick a topic or type a question." }, 400);
  const topic = parsed.data.topic.trim();
  if (isDemo(req)) return json({ topic, body: demoResearch, cached: false, demo: true, fetchedAt: new Date().toISOString() });

  const key = topic.toLowerCase();
  const sb = await serverClient();
  if (!parsed.data.refresh) {
    const hit = memo.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) return json({ topic, body: hit.body, sources: hit.sources, cached: true, fetchedAt: new Date(hit.at).toISOString() });
    if (sb) {
      const { data } = await sb.from("market_cache").select("body, sources, fetched_at").eq("topic", key).maybeSingle();
      if (data && Date.now() - Date.parse(data.fetched_at) < TTL_MS) return json({ topic, body: data.body, sources: data.sources, cached: true, fetchedAt: data.fetched_at });
    }
  }
  const q = await checkQuota(req);
  if (!q.ok) return json({ error: q.message }, q.status);
  try {
    const r = await runResearch(
      "You are a financial researcher for Indian retail investors. Search the web and answer with current figures. Give each figure its date and source name. Educational only; not investment advice.",
      `Research for an Indian investor: ${topic}. Give 4-6 short numbered points with figures, then one line on what it means for a salaried saver.`,
      userKey(req),
    );
    memo.set(key, { body: r.text, at: Date.now(), sources: r.sources });
    if (sb) await sb.from("market_cache").upsert({ topic: key, body: r.text, sources: r.sources, fetched_at: new Date().toISOString() }, { onConflict: "user_id,topic" });
    return json({ topic, body: r.text, sources: r.sources, model: r.model, cached: false, fetchedAt: new Date().toISOString() });
  } catch {
    return json({ error: "Live market search didn't answer. Try again in a minute." }, 502);
  }
}
