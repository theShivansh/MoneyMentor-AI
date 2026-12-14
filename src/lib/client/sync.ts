"use client";
import { browserClient } from "@/lib/supabase/client";
import type { AppState } from "./store";

/** Pull the signed-in user's saved data. Returns null in demo mode or when signed out. */
export async function loadRemote(): Promise<Partial<AppState> | null> {
  const sb = browserClient();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const [p, g, t, r] = await Promise.all([
    sb.from("profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    sb.from("goals").select("*").order("created_at"),
    sb.from("transactions").select("txn_date, description, amount, category, source").order("txn_date").limit(5000),
    sb.from("category_rules").select("merchant, category"),
  ]);
  const out: Partial<AppState> = {};
  if (p.data) out.profile = { income: Number(p.data.monthly_income), expenses: p.data.expenses, savings: Number(p.data.savings), target: 0, timeline: 12, age: p.data.age ?? 26, risk: p.data.risk };
  if (g.data?.length) out.goals = g.data.map((x) => ({ id: x.id, name: x.name, icon: x.icon ?? "target", target: Number(x.target), current: Number(x.current), months: x.months }));
  if (t.data?.length) out.txns = t.data.map((x) => ({ date: x.txn_date, description: x.description, amount: Number(x.amount), category: x.category ?? undefined, source: x.source ?? undefined }));
  if (r.data?.length) out.userRules = Object.fromEntries(r.data.map((x) => [x.merchant, x.category]));
  return out;
}

/** Save profile, goals and transactions for the signed-in user (replace-all for goals and transactions). */
export async function saveRemote(s: AppState): Promise<"saved" | "signed-out" | "off" | string> {
  const sb = browserClient();
  if (!sb) return "off";
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return "signed-out";
  const uid = auth.user.id;
  const p = await sb.from("profiles").upsert({ id: uid, monthly_income: s.profile.income, expenses: s.profile.expenses, savings: s.profile.savings, risk: s.profile.risk, age: s.profile.age, updated_at: new Date().toISOString() });
  if (p.error) return p.error.message;
  await sb.from("goals").delete().eq("user_id", uid);
  if (s.goals.length) await sb.from("goals").insert(s.goals.map((g) => ({ user_id: uid, name: g.name, icon: g.icon, target: g.target, current: g.current, months: g.months })));
  await sb.from("transactions").delete().eq("user_id", uid);
  for (let i = 0; i < s.txns.length; i += 500) {
    await sb.from("transactions").insert(s.txns.slice(i, i + 500).map((t) => ({ user_id: uid, txn_date: t.date, description: t.description, amount: t.amount, category: t.category, source: t.source })));
  }
  await sb.from("category_rules").delete().eq("user_id", uid);
  const rules = Object.entries(s.userRules);
  if (rules.length) await sb.from("category_rules").insert(rules.map(([merchant, category]) => ({ user_id: uid, merchant, category })));
  return "saved";
}
