import { runCouncil } from "@/lib/agents/council";
import { groqFactory, resolveKey } from "@/lib/agents/models";
import { ProfileSchema, type CouncilEvent } from "@/lib/agents/schema";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Streams council progress as newline-delimited JSON so the UI can show each agent live. */
export async function POST(req: Request) {
  if (!rateLimit(req, 8)) {
    return Response.json({ error: "Too many council runs from this address. Wait a minute and try again." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send the profile as JSON." }, { status: 400 });
  }
  const parsed = ProfileSchema.safeParse((body as { profile?: unknown })?.profile);
  if (!parsed.success) {
    return Response.json({ error: "Some profile fields are missing or out of range.", issues: parsed.error.issues.slice(0, 5) }, { status: 422 });
  }

  const key = resolveKey(req);
  const model = key ? groqFactory(key) : null;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: CouncilEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        await runCouncil(parsed.data, model, emit);
      } catch (err) {
        console.error("[council]", err instanceof Error ? err.message : err);
        controller.enqueue(encoder.encode(JSON.stringify({ type: "fatal", error: "The council stopped unexpectedly. Run it again." }) + "\n"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
