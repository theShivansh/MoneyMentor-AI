"use client";

import { useId } from "react";
import { useStore } from "@/lib/store";
import { Chapter, Money, MoneyInput, NumberInput, ToneMark } from "../ui";
import { inr } from "@/lib/engine/format";
import type { Goal } from "@/lib/engine/types";

export function GoalsChapter() {
  const { profile, setProfile, snap } = useStore();
  const update = (id: string, patch: Partial<Goal>) =>
    setProfile((p) => ({ ...p, goals: p.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  const remove = (id: string) => setProfile((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== id) }));
  const move = (id: string, dir: -1 | 1) =>
    setProfile((p) => {
      const i = p.goals.findIndex((g) => g.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= p.goals.length) return p;
      const goals = p.goals.slice();
      [goals[i], goals[j]] = [goals[j], goals[i]];
      return { ...p, goals };
    });
  const add = () =>
    setProfile((p) => ({ ...p, goals: [...p.goals, { id: `g${Date.now()}`, name: "New goal", target: 200_000, months: 24 }] }));

  return (
    <Chapter id="goals" n={4} title="What you're saving for" lede="Goals are priced in future rupees at 5% inflation and funded top to bottom from what's left after the cushion. Reorder them to change who gets paid first.">
      <p className="mb-8 max-w-[46rem]">
        Available for goals each month: <Money value={snap.allocation.investable} className="text-[length:var(--step-1)]" />
      </p>
      <ol className="max-w-[46rem] space-y-6">
        {snap.goals.map((g, i) => (
          <GoalRow
            key={g.goal.id}
            index={i}
            count={snap.goals.length}
            plan={g}
            onChange={(patch) => update(g.goal.id, patch)}
            onRemove={() => remove(g.goal.id)}
            onMove={(d) => move(g.goal.id, d)}
          />
        ))}
      </ol>
      <button className="btn btn-ghost btn-sm mt-6" onClick={add} disabled={profile.goals.length >= 8}>Add a goal</button>
    </Chapter>
  );
}

function GoalRow({ plan, index, count, onChange, onRemove, onMove }: {
  plan: (ReturnType<typeof import("@/lib/engine/goals").planGoals>)[number];
  index: number; count: number;
  onChange: (p: Partial<Goal>) => void; onRemove: () => void; onMove: (d: -1 | 1) => void;
}) {
  const id = useId();
  const g = plan.goal;
  const funded = plan.monthlyNeeded > 0 ? Math.min(1, plan.allocated / plan.monthlyNeeded) : 1;
  return (
    <li className="sheet p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor={`${id}-n`}>Goal {index + 1}</label>
          <input id={`${id}-n`} className="field field-plain" value={g.name} maxLength={80} onChange={(e) => onChange({ name: e.target.value })} />
        </div>
        <MoneyInput label="Cost today" value={g.target} onChange={(target) => onChange({ target })} />
        <NumberInput label="In" value={g.months} min={1} max={600} suffix="months" onChange={(months) => onChange({ months })} />
      </div>

      <div className="mt-5 h-2 overflow-hidden rounded bg-[var(--line)]" role="progressbar" aria-label={`${g.name} funding`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(funded * 100)}>
        <div className="h-full" style={{ width: `${funded * 100}%`, background: plan.feasible ? "var(--thread)" : "var(--marigold-bright)" }} />
      </div>
      <p className="mt-3 flex gap-2 text-[0.95rem]">
        <span className="pt-[0.4em]"><ToneMark tone={plan.feasible ? "good" : "watch"} /></span>
        <span>
          Costs {inr(plan.inflatedTarget)} by then. Needs {inr(plan.monthlyNeeded)} a month in {plan.vehicle}.{" "}
          {plan.feasible ? "Fully funded." : `Short by ${inr(plan.shortfall)} a month at this priority.`}
        </span>
      </p>
      <div className="mt-2 flex gap-1 text-[0.86rem]">
        <button className="min-h-9 px-2 underline underline-offset-2 disabled:opacity-40" disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
        <button className="min-h-9 px-2 underline underline-offset-2 disabled:opacity-40" disabled={index === count - 1} onClick={() => onMove(1)}>Move down</button>
        <button className="ml-auto min-h-9 px-2 text-[var(--ink-soft)] underline underline-offset-2 hover:text-[var(--seal)]" onClick={onRemove}>Remove goal</button>
      </div>
    </li>
  );
}
