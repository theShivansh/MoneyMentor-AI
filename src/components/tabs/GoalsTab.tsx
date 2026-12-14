"use client";
import { Laptop, Plane, Plus, Shield, Target, Trash2, Home, GraduationCap, Car } from "lucide-react";
import { useMemo } from "react";
import { inr } from "@/lib/engines";
import { analyzeSpend } from "@/lib/spend";
import { type Goal, useStore } from "@/lib/client/store";
import { Bar, MoneyInput, NumInput, Panel } from "../ui";

const ICONS: Record<string, typeof Target> = { shield: Shield, plane: Plane, laptop: Laptop, home: Home, study: GraduationCap, car: Car, target: Target };

export function GoalsTab() {
  const { state, set } = useStore();
  const surplus = state.profile.income - Object.values(state.profile.expenses).reduce((a, b) => a + b, 0);
  const { odds, statementSurplus } = useMemo(() => {
    if (!state.txns.length) return { odds: {} as Record<string, number | undefined>, statementSurplus: null as number | null };
    const a = analyzeSpend(state.txns, { userRules: state.userRules, goals: state.goals });
    const ss = a.months.length ? a.months.reduce((t, m) => t + m.income - m.spend, 0) / a.months.length : null;
    return { odds: Object.fromEntries(a.goals.map((g) => [g.name, g.probability])) as Record<string, number | undefined>, statementSurplus: ss };
  }, [state.txns, state.userRules, state.goals]);
  const totalNeeded = state.goals.reduce((s, g) => s + Math.max(0, (g.target - g.current) / Math.max(1, g.months)), 0);
  const upd = (id: string, patch: Partial<Goal>) => set((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));

  return (
    <div className="space-y-5">
      <div className="sys flex flex-wrap items-baseline gap-x-4 gap-y-1 p-5">
        <span className="sys-title">[Side quests]</span>
        <span>All goals together need <span className="num text-gold">{inr(totalNeeded)}</span> a month; your surplus is <span className={`num ${surplus >= totalNeeded ? "text-ok" : "text-alert"}`}>{inr(surplus)}</span>.</span>
        {statementSurplus !== null && <span className="text-sm text-muted">Your bank statement shows <span className={`num ${statementSurplus >= totalNeeded ? "text-ok" : "text-alert"}`}>{inr(Math.round(statementSurplus))}</span> left over a month on average; the odds below use that.</span>}
        {Math.min(surplus, statementSurplus ?? surplus) < totalNeeded && <span className="text-sm text-muted">Stretch a timeline or trim one goal to close the {inr(Math.round(totalNeeded - Math.min(surplus, statementSurplus ?? surplus)))} gap.</span>}
      </div>
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {state.goals.map((g) => {
          const Icon = ICONS[g.icon] ?? Target;
          const need = Math.max(0, (g.target - g.current) / Math.max(1, g.months));
          const p = odds[g.name];
          return (
            <Panel key={g.id}>
              <div className="mb-4 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded border border-line text-system"><Icon size={18} /></span>
                <input className="field flex-1 font-semibold" value={g.name} onChange={(e) => upd(g.id, { name: e.target.value })} aria-label="Goal name" />
                <button className="btn btn-ghost px-2.5" aria-label={`Delete ${g.name}`} onClick={() => set((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))}><Trash2 size={15} /></button>
              </div>
              <div className="mb-3 flex items-baseline justify-between text-sm"><span className="num text-lg">{inr(g.current)}</span><span className="text-muted">of {inr(g.target)}</span></div>
              <Bar value={g.current} max={g.target} tone={g.current >= g.target ? "ok" : "gold"} />
              <div className="mt-3 grid grid-cols-3 gap-3">
                <MoneyInput label="Target" value={g.target} onChange={(v) => upd(g.id, { target: v })} step={5000} id={`t-${g.id}`} />
                <MoneyInput label="Saved" value={g.current} onChange={(v) => upd(g.id, { current: v })} step={1000} id={`c-${g.id}`} />
                <NumInput label={`Months (${g.id})`.replace(/ \(.*\)/, "")} value={g.months} onChange={(v) => upd(g.id, { months: v })} min={1} max={600} />
              </div>
              <p className="mt-3 text-sm text-ink/80">Save <span className="num text-system">{inr(need)}</span> a month to get there on time.
                {p != null && <> From your statement, the odds are <span className="num text-gold">{Math.round(p * 100)}%</span>.</>}</p>
            </Panel>
          );
        })}
        <button className="sys grid min-h-40 place-items-center p-5 text-muted hover:text-ink" onClick={() => set((s) => ({ ...s, goals: [...s.goals, { id: `g${Date.now()}`, name: "New goal", icon: "target", target: 100000, current: 0, months: 12 }] }))}>
          <span className="flex items-center gap-2"><Plus size={16} />Add a goal</span>
        </button>
      </div>
    </div>
  );
}
