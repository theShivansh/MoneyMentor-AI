"use client";

import { useStore } from "@/lib/store";
import { Chapter, Money, MoneyInput } from "../ui";
import { inr, pct } from "@/lib/engine/format";
import { CAPS } from "@/lib/engine/tax";
import type { Deductions } from "@/lib/engine/types";

const FIELDS: { key: keyof Deductions; label: string; cap?: number }[] = [
  { key: "sec80c", label: "80C: EPF, PPF, ELSS, life cover", cap: CAPS.sec80c },
  { key: "sec80ccd1b", label: "80CCD(1B): your own NPS", cap: CAPS.sec80ccd1b },
  { key: "sec80dSelf", label: "80D: your health insurance", cap: CAPS.sec80dSelf },
  { key: "sec80dParents", label: "80D: parents' health insurance", cap: CAPS.sec80dParents },
  { key: "hraExempt", label: "HRA exemption you qualify for" },
  { key: "homeLoanInterest", label: "Home loan interest, 24(b)", cap: CAPS.homeLoanInterest },
];

export function TaxChapter() {
  const { profile, setProfile, snap } = useStore();
  const t = snap.tax;
  const max = Math.max(t.newRegime.total, t.oldRegime.total, 1);
  const setD = (key: keyof Deductions, v: number) => setProfile((p) => ({ ...p, deductions: { ...p.deductions, [key]: v } }));
  const claimed = FIELDS.reduce((a, f) => a + Math.min(profile.deductions[f.key], f.cap ?? Infinity), 0);

  return (
    <Chapter id="tax" n={6} title="What the state takes" lede="FY 2026-27 slabs, unchanged by Budget 2026. The new regime has lower rates and a ₹75,000 standard deduction; the old one lets deductions count. Below ₹12 lakh of taxable income, the new regime's rebate makes tax zero.">
      <div className="max-w-[24rem]">
        <MoneyInput label="Gross salary per year" value={profile.annualGross} onChange={(annualGross) => setProfile((p) => ({ ...p, annualGross }))} />
      </div>

      <figure className="mt-12 max-w-[46rem] space-y-5">
        {(["newRegime", "oldRegime"] as const).map((k) => {
          const r = t[k];
          const isBetter = (k === "newRegime" ? "new" : "old") === t.better;
          return (
            <div key={k}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-bold">{k === "newRegime" ? "New regime" : "Old regime"}{isBetter ? ", cheaper for you" : ""}</span>
                <span><Money value={r.total} className="text-[length:var(--step-1)]" /> <span className="small">a year, {pct(r.effectiveRate * 100, 1)} of gross</span></span>
              </div>
              <div className="mt-2 h-8 overflow-hidden rounded-sm border border-[var(--ink)]">
                <div className="h-full transition-[width] duration-500" style={{ width: `${(r.total / max) * 100}%`, background: isBetter ? "var(--thread)" : "repeating-linear-gradient(135deg, var(--ink) 0 1.5px, transparent 1.5px 6px)" }} />
              </div>
              <p className="small mt-1">
                Taxable {inr(r.taxable)}
                {r.rebate > 0 ? `, rebate ${inr(r.rebate)}` : ""}
                {r.marginalRelief > 0 ? `, marginal relief ${inr(r.marginalRelief)}` : ""}
                {r.surcharge > 0 ? `, surcharge ${inr(r.surcharge)}` : ""}, cess {inr(r.cess)}.
              </p>
            </div>
          );
        })}
      </figure>

      <p className="display mt-12 max-w-[26ch] text-[length:var(--step-2)]" style={{ fontWeight: 560, fontStretch: "74%" }}>
        {t.saving < 1
          ? "Both regimes cost the same for you."
          : <>The {t.better} regime saves you {inr(t.saving)} a year, {inr(t.saving / 12)} a month.</>}
      </p>
      <p className="prose mt-4 text-[var(--ink-soft)]">
        {t.breakEvenDeductions === null
          ? "At this salary the old regime does not win even with ₹10 lakh of deductions."
          : t.breakEvenDeductions === 0
            ? "The old regime wins even before deductions."
            : <>The old regime starts to win once your deductions pass {inr(t.breakEvenDeductions)}. You are claiming {inr(claimed)}.</>}
        {" "}{t.notes.join(" ")}
      </p>

      <details className="mt-10 max-w-[46rem]">
        <summary className="cursor-pointer font-bold">Your deductions (old regime only)</summary>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <MoneyInput key={f.key} label={f.label} value={profile.deductions[f.key]} onChange={(v) => setD(f.key, v)}
              hint={f.cap ? `Counts up to ${inr(f.cap)}.` : undefined} />
          ))}
        </div>
      </details>
      <p className="small mt-8 max-w-[46rem]">Resident individual under 60 with salary income. This is a calculator, not tax advice; confirm with a CA before filing.</p>
    </Chapter>
  );
}
