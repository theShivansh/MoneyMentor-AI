/**
 * Streaming can't fall back mid-stream, so chat asks Groq's model list once
 * (cached for 10 minutes per instance) and starts on the first listed model.
 */
let cache: { at: number; ids: Set<string> } | null = null;

export async function firstAvailable(chain: string[], apiKey: string): Promise<string> {
  try {
    if (!cache || Date.now() - cache.at > 600_000) {
      const r = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(4_000),
      });
      if (!r.ok) return chain[0];
      const j = (await r.json()) as { data?: { id: string }[] };
      cache = { at: Date.now(), ids: new Set((j.data ?? []).map((m) => m.id)) };
    }
    return chain.find((id) => cache!.ids.has(id)) ?? chain[0];
  } catch {
    return chain[0];
  }
}
