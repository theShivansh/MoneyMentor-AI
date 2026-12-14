"use client";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { budgetFacts, healthScore, inr, ruleTips } from "@/lib/engines";
import { useStore } from "@/lib/client/store";
import { MoneyInput, NumInput, Panel, Stat } from "../ui";
import { RankCard } from "./RankCard";

export function ProfileTab({ onRun }: { onRun: () => void }) {
  const { state, set } = useStore();
  const p = state.profile;
  const [newCat, setNewCat] = useState("");
  const f = budgetFacts(p.income, p.expenses, p.savings, p.target, p.timeline);
  const score = healthScore(p.income, p.expenses, p.savings, p.target, p.timeline);
  const tips = ruleTips(p.income, p.expenses, p.savings, p.target, p.timeline, inr);
  const upd = (patch: Partial<typeof p>) => set((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const setExp = (k: string, v: number) => upd({ expenses: { ...p.expenses, [k]: v } });

  return (
    <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
      <div className="space-y-5">
        <Panel title="Your numbers" aside="Monthly, in rupees">
          <div className="grid gap-4 sm:grid-cols-3">
            <MoneyInput label="Take-home income" value={p.income} onChange={(v) => upd({ income: v })} step={1000} />
            <MoneyInput label="Savings so far" value={p.savings} onChange={(v) => upd({ savings: v })} step={5000} />
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Risk appetite</span>
              <select className="field" value={p.risk} onChange={(e) => upd({ risk: e.target.value as typeof p.risk })}>
                <option>Conservative</option><option>Moderate</option><option>Aggressive</option>
              </select>
            </label>
          </div>
        </Panel>
        <Panel title="Expenses" aside={`Total ${inr(f.total)}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(p.expenses).map(([k, v]) => (
              <div key={k} className="flex items-end gap-2">
                <div className="flex-1"><MoneyInput label={k} value={v} onChange={(n) => setExp(k, n)} /></div>
                <button className="btn btn-ghost px-2.5" aria-label={`Remove ${k}`} onClick={() => { const e = { ...p.expenses }; delete e[k]; upd({ expenses: e }); }}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = newCat.trim(); if (n && !(n in p.expenses)) { setExp(n, 0); setNewCat(""); } }}>
            <input className="field max-w-xs" placeholder="Add a category, like EMI" value={newCat} onChange={(e) => setNewCat(e.target.value)} aria-label="New expense category" />
            <button className="btn btn-ghost" type="submit"><Plus size={15} />Add</button>
          </form>
        </Panel>
        <Panel title="Main goal">
          <div className="grid gap-4 sm:grid-cols-3">
            <MoneyInput label="Target amount" value={p.target} onChange={(v) => upd({ target: v })} step={10000} />
            <NumInput label="Timeline" value={p.timeline} onChange={(v) => upd({ timeline: v })} min={1} max={600} suffix="months" />
            <NumInput label="Your age" value={p.age} onChange={(v) => upd({ age: v })} min={16} max={90} suffix="years" />
          </div>
        </Panel>
      </div>
      <div className="space-y-5">
        <RankCard score={score} net={f.net} runway={f.runway} />
        <Panel title="At a glance">
          <div className="grid grid-cols-2 gap-5">
            <Stat label="Surplus each month" value={inr(f.net)} tone={f.net >= 0 ? "ok" : "alert"} />
            <Stat label="Savings rate" value={`${f.savingsRate.toFixed(1)}%`} tone={f.savingsRate >= 20 ? "ok" : f.savingsRate >= 10 ? "gold" : "alert"} />
            <Stat label="Emergency runway" value={`${f.runway.toFixed(1)} mo`} tone={f.runway >= 6 ? "ok" : f.runway >= 3 ? "gold" : "alert"} sub="Target is 6 months" />
            <Stat label="Needed for goal" value={`${inr(f.monthlyNeeded)}/mo`} tone={f.shortfall > 0 ? "alert" : "ok"} sub={f.shortfall > 0 ? `${inr(f.shortfall)} short each month` : "Within your surplus"} />
          </div>
        </Panel>
        <Panel title="Quick reads" aside="Rules, no AI">
          <ul className="space-y-2 text-sm">
            {tips.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className={t.tone === "bad" ? "text-alert" : t.tone === "warn" ? "text-gold" : t.tone === "ok" ? "text-ok" : "text-system"}>◆</span>
                <span>{t.text}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <button className="btn btn-primary w-full justify-center py-3 text-base" onClick={onRun}><Sparkles size={18} />Run my AI plan</button>
      </div>
    </div>
  );
}
