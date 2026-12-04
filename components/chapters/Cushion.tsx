"use client";

import { useStore } from "@/lib/store";
import { Chapter, Money, MoneyInput } from "../ui";
import { inr, months as fmtMonths } from "@/lib/engine/format";

const addMonths = (m: number) => {
  const d = new Date();
  d.setDate(d.getDate() + Math.round(m * 30.44));
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

export function CushionChapter() {
  const { profile, setProfile, snap } = useStore();
  const c = snap.cushion;
  const runway = Number.isFinite(c.runwayMonths) ? c.runwayMonths : 24;
  const cells = 12;

  return (
    <Chapter id="cushion" n={3} title="How long you'd last" lede="If salary stopped tomorrow, your savings pay for your current life for this many months. Six is the usual floor in India, where notice periods and job searches often run three to five months.">
      <div className="max-w-[24rem]">
        <MoneyInput label="Savings you could use this week (bank, FD, liquid fund)" value={profile.savings} onChange={(savings) => setProfile((p) => ({ ...p, savings }))} />
      </div>

      <figure className="mt-14 max-w-[46rem]">
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12" role="img" aria-label={`Savings cover ${fmtMonths(runway)} of spending out of a 6-month target`}>
          {Array.from({ length: cells }, (_, i) => {
            const fill = Math.max(0, Math.min(1, runway - i));
            const isTarget = i === 5;
            return (
              <div key={i} className="relative h-20 overflow-hidden rounded-sm border" style={{ borderColor: i < 6 ? "var(--ink)" : "var(--line)" }}>
                <div className="absolute inset-x-0 bottom-0 bg-[var(--thread)] transition-[height] duration-500" style={{ height: `${fill * 100}%` }} />
                <span className="figure absolute left-1.5 top-1 text-[0.75rem]" style={{ color: fill > 0.85 ? "var(--paper)" : "var(--ink-soft)" }}>{i + 1}</span>
                {isTarget && <span aria-hidden className="absolute -right-[5px] top-[-8px] bottom-[-8px] w-[2px] bg-[var(--marigold-bright)]" />}
              </div>
            );
          })}
        </div>
        <figcaption className="small mt-2">Each block is one month of your current spending ({inr(snap.budget.total)}). The yellow line marks six months.</figcaption>
      </figure>

      <div className="prose mt-12 space-y-4 text-[length:var(--step-1)] leading-snug">
        <p>
          Living as you do now, your savings last until <b>{addMonths(runway)}</b>.
        </p>
        {c.gap > 0 ? (
          <p>
            Six months of cover is <Money value={c.target} />, so you are <Money value={c.gap} /> short.{" "}
            {snap.allocation.cushionTopUp > 0
              ? <>Putting <Money value={snap.allocation.cushionTopUp} /> a month into a liquid fund closes it by {addMonths(c.gap / snap.allocation.cushionTopUp)}.</>
              : <>With no monthly surplus, the gap cannot close until spending falls.</>}
          </p>
        ) : (
          <p>You already hold six months. Money beyond <Money value={c.target} /> can go to long-term goals.</p>
        )}
      </div>
    </Chapter>
  );
}
