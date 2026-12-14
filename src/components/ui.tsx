"use client";
import { Fragment } from "react";

export function Panel({ title, aside, children, className = "" }: { title?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`sys p-5 ${className}`}>
      {title && (
        <header className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="sys-title text-[15px]">[{title}]</h2>
          {aside && <div className="text-xs text-muted">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, tone = "ink", sub }: { label: string; value: string; tone?: "ink" | "ok" | "alert" | "gold" | "system"; sub?: string }) {
  const c = { ink: "text-ink", ok: "text-ok", alert: "text-alert", gold: "text-gold", system: "text-system" }[tone];
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`num text-2xl font-semibold ${c}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function MoneyInput({ label, value, onChange, step = 500, id }: { label: string; value: number; onChange: (n: number) => void; step?: number; id?: string }) {
  const fid = id ?? `f-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <label htmlFor={fid} className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted">₹</span>
        <input id={fid} type="number" inputMode="numeric" min={0} step={step} className="field pl-6" value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
      </div>
    </label>
  );
}

export function NumInput({ label, value, onChange, min = 0, max, step = 1, suffix }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const fid = `n-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <label htmlFor={fid} className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <div className="relative">
        <input id={fid} type="number" min={min} max={max} step={step} className="field pr-10" value={value}
          onChange={(e) => onChange(Math.min(max ?? Infinity, Math.max(min, Number(e.target.value) || 0)))} />
        {suffix && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

export function Bar({ value, max, tone = "system" }: { value: number; max: number; tone?: "system" | "gold" | "ok" | "alert" | "mana" }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const c = { system: "bg-system", gold: "bg-gold", ok: "bg-ok", alert: "bg-alert", mana: "bg-mana" }[tone];
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-abyss" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${c}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Tiny renderer for agent text: numbered and bulleted lines, **bold**, headings in CAPS: lines. */
export function AgentText({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") ? <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>);
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div className="prose-plan space-y-1.5 text-[14px] text-ink/90">
      {lines.map((l, i) => {
        const m = l.match(/^(\d+)[.)]\s+(.*)$/);
        if (m) return <p key={i} className="flex gap-2"><span className="num text-system">{m[1]}.</span><span>{inline(m[2])}</span></p>;
        if (/^[-•*]\s+/.test(l)) return <p key={i} className="flex gap-2"><span className="text-mana">◆</span><span>{inline(l.replace(/^[-•*]\s+/, ""))}</span></p>;
        if (/^#+\s/.test(l)) return <p key={i} className="sys-title pt-1">{l.replace(/^#+\s/, "")}</p>;
        if (/^[A-Z][A-Z0-9 /-]{3,}:/.test(l)) { const [h, ...rest] = l.split(":"); return <p key={i}><span className="font-semibold text-gold">{h}:</span>{inline(rest.join(":"))}</p>; }
        return <p key={i}>{inline(l)}</p>;
      })}
    </div>
  );
}

export function Notice({ children, tone = "system" }: { children: React.ReactNode; tone?: "system" | "gold" | "alert" }) {
  const c = { system: "border-system/40 text-system", gold: "border-gold/40 text-gold", alert: "border-alert/50 text-alert" }[tone];
  return <div className={`rounded border px-3 py-2 text-sm ${c}`}>{children}</div>;
}
