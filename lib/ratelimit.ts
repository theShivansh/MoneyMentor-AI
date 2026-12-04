/**
 * Best-effort, per-instance sliding window. Serverless instances are short-lived,
 * so this blunts bursts from one visitor; it is not a global quota. For a
 * public launch, swap in Upstash Ratelimit or Vercel Firewall rules (see DEPLOY.md).
 */
const hits = new Map<string, number[]>();

export function rateLimit(req: Request, limit = 12, windowMs = 60_000): boolean {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5_000) hits.clear();
  return true;
}
