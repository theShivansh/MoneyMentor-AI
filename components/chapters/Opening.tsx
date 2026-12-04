"use client";

import { useStore } from "@/lib/store";
import { Chapter, Money, MoneyInput, NumberInput } from "../ui";
import { inr, pct } from "@/lib/engine/format";

export function NoteChapter() {
  const { profile, setProfile, signature, snap } = useStore();
  return (
    <section id="note" aria-labelledby="note-h" className="relative flex min-h-[100svh] flex-col justify-center pb-16 pt-24">
      <h1 id="note-h" className="display" style={{ fontSize: "var(--step-4)", maxWidth: "11ch" }}>
        Your salary, read line by line.
      </h1>
      <p className="lede mt-6">
        Seven short chapters turn your month into something you can read. Calculators do the maths; the AI agents only write the plan, and show their working.
      </p>

      <div className="mt-12 max-w-[26rem]">
        <MoneyInput
          big
          label="What reached your bank account last month?"
          value={profile.income}
          onChange={(income) => setProfile((p) => ({ ...p, income }))}
          hint="Take-home pay after tax and PF. You can change every number later."
        />
      </div>

      {/* The promise clause, unsigned until chapter 7. */}
      <figure className="mt-14 max-w-[30rem]">
        <blockquote className="display text-[length:var(--step-2)]" style={{ fontStretch: "70%", fontWeight: 520 }}>
          I promise to pay myself{" "}
          {signature ? <Money value={signature.promise} /> : <span className="inline-block w-[5ch] border-b-2 border-dashed border-[var(--ink-soft)] align-baseline" aria-label="amount not yet set" />}{" "}
          every month.
        </blockquote>
        <figcaption className="small mt-2">
          {signature
            ? `Signed ${new Date(signature.signedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`
            : `Unsigned. You fill in the amount in chapter 7. Right now you keep ${pct(Math.max(0, snap.budget.savingsRate))} of what you earn.`}
        </figcaption>
      </figure>

      <div className="mt-12">
        <a href="#inflow" className="btn">Start reading</a>
        <span className="small ml-4">Your numbers stay in this browser.</span>
      </div>
    </section>
  );
}

export function InflowChapter() {
  const { profile, setProfile, snap } = useStore();
  const keep = Math.max(0, snap.budget.surplus);
  const per100 = profile.income > 0 ? (keep / profile.income) * 100 : 0;
  const monthlyGross = profile.annualGross / 12;
  const deducted = Math.max(0, monthlyGross - profile.income);

  return (
    <Chapter id="inflow" n={1} title="What comes in" lede="Two numbers describe your income: what reaches your account, and the gross figure on your offer letter. Tax is worked out on the second.">
      <div className="grid max-w-[44rem] gap-8 sm:grid-cols-2">
        <MoneyInput label="Take-home per month" value={profile.income} onChange={(income) => setProfile((p) => ({ ...p, income }))} />
        <MoneyInput label="Gross salary per year (CTC minus employer PF)" value={profile.annualGross} onChange={(annualGross) => setProfile((p) => ({ ...p, annualGross }))} />
        <NumberInput label="Your age" value={profile.age} min={16} max={100} suffix="years" onChange={(age) => setProfile((p) => ({ ...p, age }))} />
      </div>

      <hr className="engraved my-14 max-w-[44rem]" />

      <p className="display max-w-[22ch] text-[length:var(--step-3)]" style={{ fontWeight: 560, fontStretch: "72%" }}>
        Of every ₹100 you take home, you keep{" "}
        <span style={{ color: per100 > 0 ? "var(--thread)" : "var(--seal)" }}>₹{Math.round(per100)}</span>.
      </p>
      <div className="prose mt-6 text-[var(--ink-soft)]">
        <p>
          Your gross pay works out to {inr(monthlyGross)} a month. About {inr(deducted)} of it leaves as tax, PF and deductions before it reaches you.
          {keep > 0
            ? ` Of the rest, ${inr(keep)} survives the month.`
            : ` Then your spending takes more than arrives, by ${inr(-snap.budget.surplus)}.`}
        </p>
      </div>
    </Chapter>
  );
}
