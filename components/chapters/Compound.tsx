"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/lib/store";
import { Chapter, Money } from "../ui";
import { monteCarlo } from "@/lib/engine/montecarlo";
import { toTodaysMoney } from "@/lib/engine/sip";
import { inrShort, pct } from "@/lib/engine/format";
import { FanChart } from "../FanChart";

/**
 * Intentional friction: the forecast stays sealed until the reader commits a
 * guess. The gap between guess and outcome is what makes compounding land.
 */
export function CompoundChapter() {
  const { snap, guess, setGuess } = useStore();
  const base = Math.max(1000, Math.round(snap.allocation.investable / 500) * 500);
  const [monthly, setMonthly] = useState<number | null>(null);
  const sip = monthly ?? base;
  const [years, setYears] = useState(10);
  const [stepUp, setStepUp] = useState(false);
  const [real, setReal] = useState(false);
  const [draft, setDraft] = useState<number | null>(null);
  const id = useId();

  const mc = useMemo(
    () => monteCarlo({ monthly: sip, years, annualReturn: 0.12, volatility: 0.18, stepUp: stepUp ? 0.1 : 0, sims: 2000, seed: 2027 }),
    [sip, years, stepUp],
  );
  const defl = (v: number, y = years) => (real ? toTodaysMoney(v, 0.05, y) : v);
  const invested = sip * 12 * 10;
  const sliderMax = Math.round((invested * 4) / 10000) * 10000;
  const revealed = guess !== null;

  return (
    <Chapter id="compound" n={5} title="What time does" lede="Compounding is hard to feel. Before you see the forecast, guess it.">
      <div className="max-w-[46rem]">
        <p className="text-[length:var(--step-1)] leading-snug">
          If you invest <Money value={sip} /> every month in a Nifty 50 index fund for 10 years, what will you have?
        </p>

        {!revealed && (
          <div className="sheet mt-8 p-6 sm:p-8">
            <label htmlFor={`${id}-g`} className="field-label">Your guess</label>
            <div className="figure text-[length:var(--step-3)]" aria-hidden>{draft === null ? "Drag to guess" : inrShort(draft)}</div>
            <input
              id={`${id}-g`}
              type="range"
              min={0}
              max={sliderMax}
              step={10000}
              value={draft ?? invested}
              aria-valuetext={draft === null ? "No guess yet" : inrShort(draft)}
              onChange={(e) => setDraft(Number(e.target.value))}
              className="mt-4"
            />
            <div className="small flex justify-between"><span>₹0</span><span>You put in {inrShort(invested)}</span><span>{inrShort(sliderMax)}</span></div>
            <button className="btn mt-6" disabled={draft === null} onClick={() => setGuess(draft)}>
              Lock my guess and show the forecast
            </button>
            {draft === null && <p className="small mt-2">Move the slider first. The forecast opens once you commit.</p>}
          </div>
        )}

        <AnimatePresence>
          {revealed && (
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} className="mt-8">
              <Verdict guess={guess!} p50={mc.p50} invested={mc.invested} years={years} sameAsGuess={years === 10 && !stepUp && monthly === null} />
              <FanChart bands={mc.bands.map((b) => ({ ...b, p10: defl(b.p10, b.year), p50: defl(b.p50, b.year), p90: defl(b.p90, b.year), invested: b.invested }))} guess={years === 10 ? guess! : null} />
              <dl className="mt-6 grid grid-cols-3 gap-4">
                <Stat term="1 run in 10 ends below" value={defl(mc.p10)} />
                <Stat term="Middle outcome" value={defl(mc.p50)} strong />
                <Stat term="1 run in 10 ends above" value={defl(mc.p90)} />
              </dl>
              <p className="small mt-3">
                2,000 simulated markets at 12% expected return and 18% yearly swings. {pct(mc.probLoss * 100, 1)} of runs end below the money you put in.
                {real ? " Shown in today's rupees at 5% inflation." : ""}
              </p>

              <fieldset className="mt-8 grid gap-6 border-t border-[var(--line)] pt-6 sm:grid-cols-2">
                <legend className="sr-only">Change the forecast</legend>
                <div>
                  <label className="field-label" htmlFor={`${id}-m`}>Monthly SIP: {inrShort(sip)}</label>
                  <input id={`${id}-m`} type="range" min={1000} max={Math.max(base * 3, 50000)} step={500} value={sip} onChange={(e) => setMonthly(Number(e.target.value))} />
                </div>
                <div>
                  <label className="field-label" htmlFor={`${id}-y`}>Years: {years}</label>
                  <input id={`${id}-y`} type="range" min={3} max={30} value={years} onChange={(e) => setYears(Number(e.target.value))} />
                </div>
                <label className="flex items-center gap-2"><input type="checkbox" checked={stepUp} onChange={(e) => setStepUp(e.target.checked)} /> Raise the SIP 10% every year</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} /> Show in today&apos;s rupees</label>
              </fieldset>
              <button className="small mt-4 min-h-9 underline underline-offset-2" onClick={() => { setGuess(null); setDraft(null); }}>Guess again</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Chapter>
  );
}

function Verdict({ guess, p50, invested, years, sameAsGuess }: { guess: number; p50: number; invested: number; years: number; sameAsGuess: boolean }) {
  if (!sameAsGuess) {
    return <p className="text-[length:var(--step-1)]">Over {years} years the middle outcome is <Money value={p50} short />, from <Money value={invested} short /> put in.</p>;
  }
  const diff = (p50 - guess) / Math.max(1, guess);
  const close = Math.abs(diff) < 0.12;
  return (
    <p className="display max-w-[24ch] text-[length:var(--step-2)]" style={{ fontWeight: 560, fontStretch: "74%" }}>
      You guessed {inrShort(guess)}. The middle outcome is {inrShort(p50)}
      {close ? ", close to your guess." : diff > 0 ? `, ${Math.round(diff * 100)}% more than you expected.` : `, ${Math.round(-diff * 100)}% less than you expected.`}
    </p>
  );
}

function Stat({ term, value, strong }: { term: string; value: number; strong?: boolean }) {
  return (
    <div>
      <dt className="small">{term}</dt>
      <dd className={strong ? "text-[length:var(--step-2)]" : "text-[length:var(--step-1)]"}><Money value={value} short /></dd>
    </div>
  );
}
