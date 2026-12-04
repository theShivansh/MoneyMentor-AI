"use client";

import { CHAPTERS } from "@/lib/chapters";
import type { ChapterProgress } from "@/lib/useChapterProgress";
import { KeySettings } from "./KeySettings";

/**
 * Guided scrolling. The security thread fills as you read; the reader always
 * sees which chapter they are in, how far through it, which system is working,
 * and what the next chapter is about.
 */
export function Rail({ progress }: { progress: ChapterProgress }) {
  const { index, local } = progress;
  const cur = CHAPTERS[index];
  const next = CHAPTERS[index + 1];

  return (
    <>
      {/* Desktop rail */}
      <nav aria-label="Chapters" className="no-print fixed left-0 top-0 z-30 hidden h-dvh w-[248px] flex-col justify-between px-6 py-7 lg:flex">
        <a href="#note" className="display inline-flex min-h-9 items-center self-start text-[1.35rem]" style={{ fontStretch: "92%" }}>
          MoneyMentor
        </a>

        <ol className="relative mt-6 flex-1 space-y-[0.4rem] pl-6">
          {/* the thread */}
          <span aria-hidden className="absolute left-[5px] top-1 bottom-1 w-[3px] rounded bg-[var(--thread-soft)]" />
          <span
            aria-hidden
            className="absolute left-[5px] top-1 w-[3px] rounded bg-[var(--thread)] transition-[height] duration-150"
            style={{ height: `calc(${((index + local) / CHAPTERS.length) * 100}% )` }}
          />
          {CHAPTERS.map((c, i) => {
            const state = i < index ? "read" : i === index ? "current" : "ahead";
            return (
              <li key={c.id} className="relative">
                <span
                  aria-hidden
                  className="absolute -left-[23px] top-[0.45em] h-[11px] w-[11px] rounded-full border-2"
                  style={{
                    borderColor: state === "ahead" ? "var(--ink-faint)" : "var(--thread)",
                    background: state === "read" ? "var(--thread)" : "var(--wash)",
                  }}
                />
                <a
                  href={`#${c.id}`}
                  aria-current={state === "current" ? "step" : undefined}
                  className="block py-1 leading-snug"
                  style={{
                    color: state === "ahead" ? "var(--ink-soft)" : "var(--ink)",
                    fontWeight: state === "current" ? 700 : 400,
                  }}
                >
                  <span className="figure mr-2 text-[0.85rem] opacity-60">{i}</span>
                  {c.title}
                </a>
              </li>
            );
          })}
        </ol>

        <div className="space-y-3 text-[0.86rem] leading-snug" aria-live="polite">
          <div>
            <div className="text-[var(--ink-soft)]">Working now</div>
            <div className="font-bold">{cur.system}</div>
          </div>
          <div>
            <div className="text-[var(--ink-soft)]">Up next</div>
            <div>{next ? <><b>{next.title}.</b> {next.teaser}.</> : "End of the story. Your plan is below."}</div>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded bg-[var(--thread-soft)]" role="progressbar" aria-label={`Progress through ${cur.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(local * 100)}>
            <div className="h-full bg-[var(--thread)]" style={{ width: `${local * 100}%` }} />
          </div>
          <KeySettings />
        </div>
      </nav>

      {/* Mobile: a thread across the top and a now/next strip */}
      <div className="no-print fixed inset-x-0 top-0 z-30 lg:hidden" style={{ background: "color-mix(in srgb, var(--wash) 88%, transparent)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
        <div className="h-[3px] bg-[var(--thread-soft)]">
          <div className="h-full bg-[var(--thread)]" style={{ width: `${((index + local) / CHAPTERS.length) * 100}%` }} />
        </div>
        <div className="flex items-baseline justify-between gap-3 px-4 py-2 text-[0.82rem]">
          <span>
            <span className="figure mr-1 opacity-60">{index}</span>
            <b>{cur.title}</b>
          </span>
          {next && <span className="truncate text-[var(--ink-soft)]">Next: {next.title}</span>}
        </div>
      </div>
    </>
  );
}
