"use client";
import { useMemo, useState } from "react";
import { compareRegimes, inr, LIMITS, type TaxInput } from "@/lib/engines";
import { useStore } from "@/lib/client/store";
import { MoneyInput, Panel, Stat } from "../ui";

export function TaxTab() {
  const { state } = useStore();
  const [i, setI] = useState<TaxInput>(() => {
    const gross = Math.round((state.profile.income * 12) / 0.82 / 10000) * 10000; // rough take-home → gross
    return { annualGross: gross, basicAnnual: Math.round(gross * 0.4), hraReceived: Math.round(gross * 0.16), rentPaidAnnual: (state.profile.expenses.Rent ?? 0) * 12, metro: true, d80c: 150000, d80ccd1b: 0, d80dSelf: 25000, d80dParents: 0, homeLoanInterest: 0 };
  });
  const r = useMemo(() => compareRegimes(i), [i]);
  const u = (k: keyof TaxInput) => (v: number) => setI((s) => ({ ...s, [k]: v }));
  const regime = (x: typeof r.new, label: string, win: boolean) => (
    <Panel title={label} aside={win ? "Lower tax" : undefined} className={win ? "ring-1 ring-gold/50" : ""}>
      <div className="grid grid-cols-2 gap-4">
        <Stat label="Tax for the year" value={inr(x.total)} tone={win ? "gold" : "ink"} sub={`${inr(x.monthly)} a month`} />
        <Stat label="Effective rate" value={`${(x.effectiveRate * 100).toFixed(1)}%`} sub={`Taxable ${inr(x.taxable)}`} />
      </div>
      <table className="mt-4 w-full text-sm">
        <tbody>
          {x.deductions.map((d) => <tr key={d.label} className="border-t border-line/60"><td className="py-1.5 text-muted">{d.label}</td><td className="num text-right">−{inr(d.amount)}</td></tr>)}
          <tr className="border-t border-line/60"><td className="py-1.5 text-muted">Slab tax</td><td className="num text-right">{inr(x.slabTax)}</td></tr>
          {x.rebate > 0 && <tr className="border-t border-line/60"><td className="py-1.5 text-muted">Rebate (87A)</td><td className="num text-right">−{inr(x.rebate)}</td></tr>}
          {x.surcharge > 0 && <tr className="border-t border-line/60"><td className="py-1.5 text-muted">Surcharge</td><td className="num text-right">{inr(x.surcharge)}</td></tr>}
          <tr className="border-t border-line/60"><td className="py-1.5 text-muted">Health and education cess (4%)</td><td className="num text-right">{inr(x.cess)}</td></tr>
        </tbody>
      </table>
    </Panel>
  );
  return (
    <div className="space-y-5">
      <Panel title="Old or new regime?" aside="FY 2026-27 (AY 2027-28) slabs; a guide, not tax filing advice">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <MoneyInput label="Annual gross salary" value={i.annualGross ?? 0} onChange={u("annualGross")} step={10000} />
          <MoneyInput label="Basic pay (annual)" value={i.basicAnnual ?? 0} onChange={u("basicAnnual")} step={10000} />
          <MoneyInput label="HRA received (annual)" value={i.hraReceived ?? 0} onChange={u("hraReceived")} step={5000} />
          <MoneyInput label="Rent paid (annual)" value={i.rentPaidAnnual ?? 0} onChange={u("rentPaidAnnual")} step={5000} />
          <MoneyInput label={`80C (max ${inr(LIMITS.c80)})`} value={i.d80c ?? 0} onChange={u("d80c")} step={5000} />
          <MoneyInput label={`NPS 80CCD(1B) (max ${inr(LIMITS.ccd1b)})`} value={i.d80ccd1b ?? 0} onChange={u("d80ccd1b")} step={5000} />
          <MoneyInput label="Health insurance 80D (self)" value={i.d80dSelf ?? 0} onChange={u("d80dSelf")} step={1000} />
          <MoneyInput label="Health insurance 80D (parents)" value={i.d80dParents ?? 0} onChange={u("d80dParents")} step={1000} />
          <MoneyInput label="Home-loan interest (24b)" value={i.homeLoanInterest ?? 0} onChange={u("homeLoanInterest")} step={10000} />
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={Boolean(i.metro)} onChange={(e) => setI((s) => ({ ...s, metro: e.target.checked }))} className="accent-[#5cc8ff]" />I live in a metro city</label>
        </div>
      </Panel>
      <div className="sys flex flex-wrap items-baseline gap-x-4 gap-y-1 p-5">
        <span className="sys-title">[Verdict]</span>
        <span className="text-lg">The <strong className="text-gold">{r.better} regime</strong> saves you <span className="num text-gold">{inr(r.savings)}</span> this year.</span>
        {Number.isFinite(r.breakEvenExtra) && r.better === "new" && r.breakEvenExtra > 0 && <span className="text-sm text-muted">The old regime would need about {inr(r.breakEvenExtra)} more in deductions to match.</span>}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">{regime(r.new, "New regime", r.better === "new")}{regime(r.old, "Old regime", r.better === "old")}</div>
    </div>
  );
}
