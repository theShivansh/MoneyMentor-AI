"use client";

import { useEffect, useState } from "react";

export interface ChapterProgress {
  index: number; // active chapter
  local: number; // 0–1 within the active chapter
  overall: number; // 0–1 across the story
}

/**
 * The active chapter is the one crossing a reading line 40% down the viewport.
 * Measured on scroll in one rAF so the rail, wash and rosette agree every frame.
 */
export function useChapterProgress(ids: readonly string[]): ChapterProgress {
  const [p, setP] = useState<ChapterProgress>({ index: 0, local: 0, overall: 0 });

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
      if (!els.length) return;
      let index = 0;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) index = i;
      });
      const r = els[index].getBoundingClientRect();
      const local = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
      const doc = document.documentElement;
      const overall = Math.min(1, Math.max(0, window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight)));
      setP((prev) =>
        prev.index === index && Math.abs(prev.local - local) < 0.005 && Math.abs(prev.overall - overall) < 0.005
          ? prev
          : { index, local, overall },
      );
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ids]);

  return p;
}
