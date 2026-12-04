"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { CHAPTERS } from "@/lib/chapters";
import { useChapterProgress } from "@/lib/useChapterProgress";
import { Rail } from "./Rail";
import { Guilloche, type RosetteParams } from "./Guilloche";
import { Advisor } from "./Advisor";
import { NoteChapter, InflowChapter } from "./chapters/Opening";
import { LeaksChapter } from "./chapters/Leaks";
import { CushionChapter } from "./chapters/Cushion";
import { GoalsChapter } from "./chapters/Goals";
import { CompoundChapter } from "./chapters/Compound";
import { TaxChapter } from "./chapters/Tax";
import { CouncilChapter } from "./chapters/Council";
import { pct } from "@/lib/engine/format";

const IDS = CHAPTERS.map((c) => c.id);

export function Story() {
  const progress = useChapterProgress(IDS);
  const { profile, snap, reset } = useStore();

  // Scroll moves the paper through the denominations.
  useEffect(() => {
    document.documentElement.style.setProperty("--wash", CHAPTERS[progress.index].wash);
  }, [progress.index]);

  const params: RosetteParams = useMemo(() => {
    const deficit = snap.budget.surplus < 0;
    const sr = Math.max(0, Math.min(60, snap.budget.savingsRate));
    const mag = Math.max(0, Math.min(2, Math.log10(Math.max(1, profile.income)) - 4));
    return {
      petals: Math.max(4, Math.min(14, profile.expenses.length)),
      amp: deficit ? 0.012 : 0.01 + (sr / 60) * 0.05,
      rings: 8 + (snap.score / 100) * 12,
      radius: 0.13 + (mag / 2) * 0.08,
      twist: progress.index / (CHAPTERS.length - 1),
      jitter: deficit ? 1 : 0,
      ink: [0.133, 0.102, 0.29],
      accent: [0.031, 0.502, 0.435],
    };
  }, [profile.income, profile.expenses.length, snap.budget.surplus, snap.budget.savingsRate, snap.score, progress.index]);

  const legend = `${Math.round(params.petals)} lobes for ${profile.expenses.length} expense lines. Wave depth from your ${pct(Math.max(0, snap.budget.savingsRate))} savings rate. Ring count from your health score of ${snap.score}.${snap.budget.surplus < 0 ? " The rough edge means you spend more than you earn." : ""}`;

  return (
    <>
      <a href="#inflow" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-[var(--paper)] focus:p-2">Skip to chapter 1</a>
      <Rail progress={progress} />

      {/* The note itself: sticky on wide screens, a faint watermark on phones. */}
      <div aria-hidden={false} className="no-print pointer-events-none fixed inset-0 z-0 opacity-[0.14] xl:hidden">
        <Guilloche params={params} label="Your money drawn as a guilloché rosette" />
      </div>

      <div className="relative z-10 lg:pl-[248px]">
        <div className="mx-auto grid max-w-[1400px] gap-x-10 px-5 sm:px-10 xl:grid-cols-[minmax(0,1fr)_minmax(340px,34vw)]">
          <main id="main" className="min-w-0 pt-10 lg:pt-0">
            <NoteChapter />
            <InflowChapter />
            <LeaksChapter />
            <CushionChapter />
            <GoalsChapter />
            <CompoundChapter />
            <TaxChapter />
            <CouncilChapter />
            <footer className="no-print border-t border-[var(--line)] py-12 text-[0.9rem] text-[var(--ink-soft)]">
              <p className="max-w-[60ch]">
                MoneyMentor gives general information about personal finance in India. It is not SEBI-registered investment advice or tax advice. Your numbers are kept in this browser&apos;s storage and are sent to the server only when you run the council or ask a question.
              </p>
              <button className="mt-4 min-h-9 underline underline-offset-2" onClick={() => { if (confirm("Clear your numbers, plan and signature from this browser?")) reset(); }}>
                Clear my data from this browser
              </button>
            </footer>
          </main>

          <aside className="no-print sticky top-0 hidden h-dvh flex-col justify-center xl:flex" aria-label="Your note">
            <div className="relative aspect-square w-full">
              <Guilloche params={params} label={`Your money drawn as a guilloché rosette. ${legend}`} />
            </div>
            <p className="small mx-auto mt-4 max-w-[34ch] text-center">{legend}</p>
          </aside>
        </div>
      </div>
      <Advisor />
    </>
  );
}
