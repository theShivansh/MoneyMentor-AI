import { z } from "zod";
import { demoChat } from "@/lib/agents/demo";
import { chatSystem } from "@/lib/agents/prompts";
import { streamAgent } from "@/lib/agents/run";
import { checkQuota, isDemo, json, userKey } from "@/lib/api/common";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).min(1).max(30),
  ctx: z.object({ income: z.number(), total: z.number(), savings: z.number() }),
  snapshot: z.string().max(2000).optional(),
  spend: z.string().max(2000).optional(),
});

/** Plain-text stream of the reply. Keeps the last 12 turns. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "That message couldn't be sent." }, 400);
  const { messages, ctx, snapshot, spend } = parsed.data;
  if (isDemo(req)) {
    const text = demoChat(messages.at(-1)!.content, ctx);
    return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Demo": "1" } });
  }
  const q = await checkQuota(req);
  if (!q.ok) return json({ error: q.message }, q.status);
  const r = streamAgent("chat", chatSystem(ctx, snapshot, spend), { messages: messages.slice(-12) }, userKey(req));
  return r.toTextStreamResponse({ headers: { "Cache-Control": "no-store" } });
}
