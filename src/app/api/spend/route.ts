import { z } from "zod";
import { json } from "@/lib/api/common";
import { analyzeSpend, parseStatementCsv } from "@/lib/spend";

export const runtime = "nodejs";
export const maxDuration = 15;

const Body = z.object({
  csv: z.string().max(3_000_000).optional(),
  txns: z.array(z.object({ date: z.string(), description: z.string().max(200), amount: z.number(), category: z.string().optional(), source: z.enum(["rule", "model", "user"]).optional() })).max(20_000).optional(),
  userRules: z.record(z.string(), z.string()).optional(),
  goals: z.array(z.object({ name: z.string(), target: z.number(), current: z.number(), months: z.number() })).max(20).optional(),
});

/**
 * Spend tab ML on a Vercel Node function: parse → categorise (rules + Naive Bayes) → forecast,
 * recurring payments, unusual spends, goal odds. The same code also runs in the browser; the
 * route exists so saved statements can be analysed server-side. Returns timing for measurement.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Upload a CSV statement (up to about 3 MB)." }, 400);
  const t0 = performance.now();
  const imported = parsed.data.csv ? parseStatementCsv(parsed.data.csv) : { txns: parsed.data.txns ?? [], skipped: [], columns: [] };
  const analysis = analyzeSpend(imported.txns, { userRules: parsed.data.userRules, goals: parsed.data.goals });
  return json({ ...analysis, skipped: imported.skipped, columns: imported.columns, ms: Math.round((performance.now() - t0) * 10) / 10 });
}
