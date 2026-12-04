"use client";

import { inrShort } from "@/lib/engine/format";

interface Band { year: number; invested: number; p10: number; p50: number; p90: number }

/** Monte Carlo fan drawn like engraving: hatched range, solid median, dashed money-in. */
export function FanChart({ bands, guess }: { bands: Band[]; guess: number | null }) {
  const W = 640, H = 320, L = 74, R = 16, T = 16, B = 34;
  if (!bands.length) return null;
  const maxY = Math.max(...bands.map((b) => b.p90), guess ?? 0) * 1.05;
  const x = (y: number) => L + ((y - 1) / Math.max(1, bands.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B);
  const path = (k: keyof Band) => bands.map((b, i) => `${i ? "L" : "M"}${x(b.year).toFixed(1)} ${y(b[k]).toFixed(1)}`).join("");
  const area = path("p90") + bands.slice().reverse().map((b) => `L${x(b.year).toFixed(1)} ${y(b.p10).toFixed(1)}`).join("") + "Z";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxY);
  const last = bands[bands.length - 1];

  return (
    <figure className="mt-6">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`After ${last.year} years: middle outcome ${inrShort(last.p50)}, range ${inrShort(last.p10)} to ${inrShort(last.p90)}, money put in ${inrShort(last.invested)}.`}>
        <defs>
          <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--thread)" strokeWidth="1.2" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="14" fill="var(--ink-soft)">{inrShort(t)}</text>
          </g>
        ))}
        {bands.filter((_, i) => bands.length <= 12 || i % Math.ceil(bands.length / 10) === 0 || i === bands.length - 1).map((b) => (
          <text key={b.year} x={x(b.year)} y={H - 10} textAnchor="middle" fontSize="14" fill="var(--ink-soft)">yr {b.year}</text>
        ))}
        <path d={area} fill="url(#hatch)" opacity="0.75" />
        <path d={path("p90")} fill="none" stroke="var(--thread)" strokeWidth="1" />
        <path d={path("p10")} fill="none" stroke="var(--thread)" strokeWidth="1" />
        <path d={path("invested")} fill="none" stroke="var(--ink-soft)" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d={path("p50")} fill="none" stroke="var(--ink)" strokeWidth="2.5" />
        {guess !== null && (
          <g>
            <line x1={L} x2={W - R} y1={y(guess)} y2={y(guess)} stroke="var(--seal)" strokeWidth="1.5" strokeDasharray="2 3" />
            <text x={W - R} y={y(guess) - 6} textAnchor="end" fontSize="15" fill="var(--seal)">your guess {inrShort(guess)}</text>
          </g>
        )}
      </svg>
      <figcaption className="small flex flex-wrap gap-x-5">
        <span>Solid line: middle outcome</span>
        <span>Hatched: 8 runs in 10 land here</span>
        <span>Dashed: money you put in</span>
      </figcaption>
    </figure>
  );
}
