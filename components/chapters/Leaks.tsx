"use client";

import { useId, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Chapter, Money, MoneyInput, TipList } from "../ui";
import { inr, pct } from "@/lib/engine/format";
import { sipFutureValue } from "@/lib/engine/sip";
import type { Expense } from "@/lib/engine/types";

export function LeaksChapter() {
  const { profile, setProfile, snap } = useStore();
  const b = snap.budget;
  const update = (id: string, patch: Partial<Expense>) =>
    setProfile((p) => ({ ...p, expenses: p.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const remove = (id: string) => setProfile((p) => ({ ...p, expenses: p.expenses.filter((e) => e.id !== id) }));
  const add = () =>
    setProfile((p) => ({
      ...p,
      expenses: [...p.expenses, { id: `e${Date.now()}`, label: "New expense", amount: 0, kind: "want" }],
    }));

  return (
    <Chapter id="leaks" n={2} title="Where it goes" lede="Each line is a needs or a wants. The common guide is 50% on needs, 30% on wants and 20% kept. It is a guide, not a rule.">
      <BudgetStrip income={profile.income} needs={b.needs} wants={b.wants} />

      <div className="mt-12 max-w-[46rem]">
        <div className="space-y-4 text-[0.95rem] sm:space-y-3">
          <div aria-hidden className="small hidden grid-cols-[1fr_9.5rem_auto_auto] gap-x-3 sm:grid">
            <span>Expense</span>
            <span>Per month</span>
            <span>Type</span>
            <span><span className="sr-only">Remove</span></span>
          </div>
          {profile.expenses.map((e) => (
            <ExpenseRow key={e.id} e={e} onChange={(patch) => update(e.id, patch)} onRemove={() => remove(e.id)} />
          ))}
        </div>
        <button className="btn btn-ghost btn-sm mt-5" onClick={add} disabled={profile.expenses.length >= 30}>
          Add an expense
        </button>
        <p className="small mt-3">
          Total {inr(b.total)} a month: needs {pct(b.needsPct)}, wants {pct(b.wantsPct)}, kept {pct(Math.max(0, b.savingsRate))}.
        </p>
      </div>

      <TrimTest />

      <div className="mt-16 max-w-[44rem]">
        <h3 className="display mb-6 text-[length:var(--step-2)]">What the budget engine sees</h3>
        <TipList tips={snap.tips} />
      </div>
    </Chapter>
  );
}

function ExpenseRow({ e, onChange, onRemove }: { e: Expense; onChange: (p: Partial<Expense>) => void; onRemove: () => void }) {
  const id = useId();
  return (
    <div className="grid grid-cols-[1fr_auto_auto] items-end gap-x-3 gap-y-1 sm:grid-cols-[1fr_9.5rem_auto_auto]">
      <div className="col-span-3 sm:col-span-1">
        <label className="sr-only" htmlFor={`${id}-l`}>Expense name</label>
        <input id={`${id}-l`} className="field field-plain" value={e.label} maxLength={60} onChange={(ev) => onChange({ label: ev.target.value })} />
      </div>
      <div>
        <MoneyInput id={`${id}-a`} hideLabel label={`${e.label} per month`} value={e.amount} onChange={(amount) => onChange({ amount })} max={1e8} />
      </div>
      <div className="flex overflow-hidden rounded-full border border-[var(--ink)] text-[0.82rem]" role="group" aria-label={`${e.label} type`}>
        {(["need", "want"] as const).map((k) => (
          <button
            key={k}
            aria-pressed={e.kind === k}
            onClick={() => onChange({ kind: k })}
            className="min-h-9 px-3"
            style={{ background: e.kind === k ? "var(--ink)" : "transparent", color: e.kind === k ? "var(--paper)" : "var(--ink)" }}
          >
            {k === "need" ? "Need" : "Want"}
          </button>
        ))}
      </div>
      <div>
        <button className="grid min-h-9 min-w-9 place-items-center text-[var(--ink-soft)] hover:text-[var(--seal)]" onClick={onRemove} aria-label={`Remove ${e.label}`}>
          ✕
        </button>
      </div>
    </div>
  );
}

/** One strip, 100% = take-home. Needs in solid ink, wants hatched, kept in thread green. */
export function BudgetStrip({ income, needs, wants }: { income: number; needs: number; wants: number }) {
  const total = Math.max(income, needs + wants, 1);
  const w = (x: number) => `${(Math.max(0, x) / total) * 100}%`;
  const kept = income - needs - wants;
  return (
    <figure className="max-w-[46rem]">
      <div className="relative flex h-14 overflow-hidden rounded-md border border-[var(--ink)]" role="img"
        aria-label={`Needs ${inr(needs)}, wants ${inr(wants)}, ${kept >= 0 ? `kept ${inr(kept)}` : `overspent ${inr(-kept)}`}`}>
        <div style={{ width: w(needs), background: "var(--ink)" }} />
        <div style={{ width: w(wants), background: "repeating-linear-gradient(135deg, var(--ink) 0 1.5px, transparent 1.5px 6px)" }} />
        {kept > 0 && <div style={{ width: w(kept), background: "var(--thread)" }} />}
        {kept < 0 && <div className="absolute inset-y-0 right-0" style={{ width: w(-kept), background: "repeating-linear-gradient(45deg, var(--seal) 0 3px, transparent 3px 7px)" }} />}
        {/* 50/30/20 guide ticks */}
        {[50, 80].map((t) => (
          <span key={t} aria-hidden className="absolute inset-y-[-6px] w-px bg-[var(--marigold-bright)]" style={{ left: `${(income * (t / 100)) / total * 100}%` }} />
        ))}
      </div>
      <figcaption className="small mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <span><span className="mr-1 inline-block h-3 w-3 bg-[var(--ink)] align-[-1px]" />Needs <Money value={needs} /></span>
        <span><span className="mr-1 inline-block h-3 w-3 align-[-1px]" style={{ background: "repeating-linear-gradient(135deg, var(--ink) 0 1.5px, transparent 1.5px 4px)", border: "1px solid var(--ink)" }} />Wants <Money value={wants} /></span>
        <span><span className="mr-1 inline-block h-3 w-3 bg-[var(--thread)] align-[-1px]" />{kept >= 0 ? "Kept" : "Overspent"} <Money value={Math.abs(kept)} /></span>
        <span>Yellow ticks mark 50% and 80% of take-home.</span>
      </figcaption>
    </figure>
  );
}

/** Pick a want, drag a cut, see what that habit costs over ten years of compounding. */
function TrimTest() {
  const { profile } = useStore();
  const wants = profile.expenses.filter((e) => e.kind === "want" && e.amount > 0);
  const [pick, setPick] = useState<string | null>(null);
  const [cut, setCut] = useState(20);
  const target = wants.find((w) => w.id === pick) ?? wants.slice().sort((a, b) => b.amount - a.amount)[0];
  const freed = target ? (target.amount * cut) / 100 : 0;
  const tenYear = useMemo(() => sipFutureValue(freed, 0.12, 10), [freed]);
  const id = useId();
  if (!target) return null;

  return (
    <div className="sheet mt-16 max-w-[46rem] p-6 sm:p-8">
      <h3 className="display text-[length:var(--step-2)]">Try a trim</h3>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${id}-w`}>Want to trim</label>
          <select id={`${id}-w`} className="field field-plain" value={target.id} onChange={(e) => setPick(e.target.value)}>
            {wants.map((w) => <option key={w.id} value={w.id}>{w.label} ({inr(w.amount)})</option>)}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor={`${id}-c`}>Cut by {cut}%</label>
          <input id={`${id}-c`} type="range" min={5} max={60} step={5} value={cut} onChange={(e) => setCut(Number(e.target.value))} />
        </div>
      </div>
      <p className="mt-6 text-[length:var(--step-1)] leading-snug">
        Spending <Money value={freed} /> less a month on {target.label.toLowerCase()} and investing it at 12% gives{" "}
        <Money value={tenYear} short className="text-[var(--thread)]" /> in ten years.
      </p>
      <p className="small mt-2">That is <Money value={freed * 12} /> a year you put in; the rest is compounding.</p>
    </div>
  );
}
