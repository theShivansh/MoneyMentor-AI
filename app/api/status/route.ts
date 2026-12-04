import { MODEL_IDS } from "@/lib/agents/models";

export const dynamic = "force-dynamic";

/** Tells the UI whether a server key exists. Never returns the key. */
export function GET() {
  return Response.json({
    serverKey: Boolean(process.env.GROQ_API_KEY?.trim()),
    models: MODEL_IDS,
  });
}
