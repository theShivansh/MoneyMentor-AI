"use client";

import { useEffect, useId, useState } from "react";
import { inr, inrShort } from "@/lib/engine/format";
import type { Tone } from "@/lib/engine/types";

/** Width of the numerals follows the size of the amount: bigger money, wider type. */
export function stretchFor(n: number, min = 62, max = 132) {
  const mag = Math.log10(Math.max(1, Math.abs(n)));
  const t = Math.min(1, Math.max(0, (mag - 3) / 4.5)); // ₹1K → min, ~₹3 Cr → max
  return `${Math.round(min + t * (max - min))}%`;
}

export function Money({ value, short, className, style }: { value: number; short?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`figure ${className ?? ""}`} style={{ fontStretch: stretchFor(value), ...style }}>
      {short ? inrShort(value) : inr(value)}
    </span>
  );
}

const parse = (s: string) => {
  const n = Number(s.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const group = (n: number) => (n ? new Intl.NumberFormat("en-IN").format(Math.round(n)) : "");

/** Rupee input that shows Indian grouping while typing and never emits NaN. */
export function MoneyInput({
  label, value, onChange, hint, big, max = 1e9, id: idProp, hideLabel,
}: {
  label: string; value: number; onChange: (n: number) => void; hint?: string; big?: boolean; max?: number; id?: string; hideLabel?: boolean;
}) {
  const auto = useId();
  const id = idProp ?? auto;
  const [text, setText] = useState(group(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(group(value));
  }, [value, focused]);

  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "field-label"}>{label}</label>
      <div className="flex items-baseline gap-1 border-b-[1.5px] border-[var(--ink)] focus-within:border-[var(--thread)]">
        <span aria-hidden className="figure" style={{ fontSize: big ? "var(--step-3)" : "var(--step-1)" }}>₹</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          className="figure w-full min-w-0 bg-transparent py-1 outline-none"
          style={{ fontSize: big ? "var(--step-3)" : "var(--step-1)", fontStretch: stretchFor(value) }}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); setText(group(value)); }}
          onChange={(e) => {
            const n = Math.min(max, parse(e.target.value));
            setText(group(n));
            onChange(n);
          }}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      </div>
      {hint && <p id={`${id}-hint`} className="small mt-1">{hint}</p>}
    </div>
  );
}

export function NumberInput({ label, value, onChange, min, max, suffix }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; suffix?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="flex items-baseline gap-2 border-b-[1.5px] border-[var(--ink)] focus-within:border-[var(--thread)]">
        <input
          id={id} type="number" inputMode="numeric" min={min} max={max}
          className="figure w-full bg-transparent py-1 text-[length:var(--step-1)] outline-none"
          value={value || ""}
          onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        />
        {suffix && <span className="small">{suffix}</span>}
      </div>
    </div>
  );
}

export function Chapter({ id, n, title, children, lede }: { id: string; n: number; title: string; lede?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="relative min-h-[92svh] scroll-mt-16 py-[clamp(4rem,12vh,8rem)]">
      <div className="mb-10 flex items-end gap-5">
        <span aria-hidden className="figure leading-none text-[var(--ink-faint)]" style={{ fontSize: "var(--step-4)", fontStretch: "60%", fontWeight: 300 }}>
          {n}
        </span>
        <div>
          <h2 id={`${id}-h`} className="display h2">{title}</h2>
        </div>
      </div>
      {lede && <p className="lede mb-10">{lede}</p>}
      {children}
    </section>
  );
}

export function ToneMark({ tone }: { tone: Tone }) {
  const label = { good: "On track", watch: "Watch", bad: "Act now", info: "Note" }[tone];
  return <span className={`tone tone-${tone}`} role="img" aria-label={label} />;
}

export function TipList({ tips }: { tips: { id: string; tone: Tone; title: string; body: string }[] }) {
  return (
    <ul className="space-y-5">
      {tips.map((t) => (
        <li key={t.id} className="grid grid-cols-[auto_1fr] gap-x-3">
          <span className="pt-[0.45em]"><ToneMark tone={t.tone} /></span>
          <div>
            <div className="font-bold">{t.title}</div>
            <p className="text-[var(--ink-soft)]">{t.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
