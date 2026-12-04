import { describe, expect, it } from "vitest";
import { compareRegimes, newRegime, oldRegime, breakEven } from "../lib/engine/tax";
import { sipFutureValue, stepUpSipFutureValue, requiredMonthlySip, sipSchedule } from "../lib/engine/sip";
import { monteCarlo } from "../lib/engine/montecarlo";
import { budget, cushion, healthScore, ruleTips } from "../lib/engine/budget";
import { planGoals } from "../lib/engine/goals";
import { snapshot } from "../lib/engine/snapshot";
import { DEFAULT_PROFILE } from "../lib/engine/defaults";
import { inr, inrShort } from "../lib/engine/format";

describe("tax · FY 2026-27 new regime", () => {
  it("salary of ₹12.75 L pays zero (std deduction + 87A rebate)", () => {
    expect(newRegime(1_275_000).total).toBe(0);
  });
  it("₹15.6 L gross → ₹1,06,860 including cess", () => {
    const r = newRegime(1_560_000);
    expect(r.taxable).toBe(1_485_000);
    expect(r.baseTax).toBeCloseTo(102_750, 6);
    expect(r.total).toBeCloseTo(106_860, 6);
  });
  it("applies marginal relief just above the ₹12 L threshold", () => {
    const r = newRegime(1_285_000); // taxable 12.10 L
    expect(r.baseTax).toBeCloseTo(61_500, 6);
    expect(r.marginalRelief).toBeCloseTo(51_500, 6);
    expect(r.total).toBeCloseTo(10_400, 6);
  });
  it("tax is monotonic in income across the rebate cliff", () => {
    let prev = -1;
    for (let g = 1_200_000; g <= 1_400_000; g += 5_000) {
      const t = newRegime(g).total;
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });
  it("applies 10% surcharge above ₹50 L taxable", () => {
    expect(newRegime(6_000_000).surcharge).toBeGreaterThan(0);
  });
});

describe("tax · old regime", () => {
  it("₹10 L gross, no deductions → ₹1,06,600", () => {
    expect(oldRegime(1_000_000).total).toBeCloseTo(106_600, 6);
  });
  it("87A rebate zeroes tax at ₹5 L taxable", () => {
    expect(oldRegime(550_000).total).toBe(0);
  });
  it("caps 80C at ₹1.5 L", () => {
    const a = oldRegime(1_500_000, { sec80c: 150_000 });
    const b = oldRegime(1_500_000, { sec80c: 900_000 });
    expect(a.total).toBe(b.total);
  });
  it("break-even deduction makes the old regime cheaper", () => {
    const g = 2_500_000;
    const be = breakEven(g)!;
    expect(be).toBeGreaterThan(0);
    // Build that deduction out of uncapped HRA so caps do not interfere.
    expect(oldRegime(g, { hraExempt: be }).total).toBeLessThan(newRegime(g).total);
    expect(oldRegime(g, { hraExempt: be - 5_000 }).total).toBeGreaterThanOrEqual(newRegime(g).total - 1);
  });
  it("comparison picks the cheaper regime", () => {
    const c = compareRegimes(1_560_000, DEFAULT_PROFILE.deductions);
    const cheaper = Math.min(c.newRegime.total, c.oldRegime.total);
    expect(c[c.better === "new" ? "newRegime" : "oldRegime"].total).toBe(cheaper);
  });
});

describe("SIP maths", () => {
  it("₹10,000/mo at 12% for 10 years ≈ ₹23.23 L", () => {
    expect(Math.round(sipFutureValue(10_000, 0.12, 10))).toBe(2_323_391);
  });
  it("step-up with 0% equals flat SIP", () => {
    expect(stepUpSipFutureValue(10_000, 0.12, 10, 0)).toBeCloseTo(sipFutureValue(10_000, 0.12, 10), 4);
  });
  it("required SIP round-trips", () => {
    const need = requiredMonthlySip(2_000_000, 120, 0.12);
    expect(sipFutureValue(need, 0.12, 10)).toBeCloseTo(2_000_000, 2);
  });
  it("schedule's last year equals FV", () => {
    const s = sipSchedule(5_000, 0.1, 5);
    expect(s).toHaveLength(5);
    expect(s[4].value).toBeCloseTo(sipFutureValue(5_000, 0.1, 5), 4);
    expect(s[4].invested).toBe(300_000);
  });
});

describe("Monte Carlo", () => {
  const input = { monthly: 20_000, years: 10, annualReturn: 0.12, volatility: 0.18, sims: 1500, seed: 7 };
  it("is reproducible for a seed", () => {
    expect(monteCarlo(input).p50).toBe(monteCarlo(input).p50);
  });
  it("percentiles are ordered and bands cover every year", () => {
    const r = monteCarlo(input);
    expect(r.p10).toBeLessThan(r.p25);
    expect(r.p25).toBeLessThan(r.p50);
    expect(r.p50).toBeLessThan(r.p75);
    expect(r.p75).toBeLessThan(r.p90);
    expect(r.bands).toHaveLength(10);
    expect(r.invested).toBe(2_400_000);
  });
  it("mean lands near the deterministic SIP value", () => {
    const r = monteCarlo({ ...input, sims: 4000 });
    const det = sipFutureValue(20_000, 0.12, 10);
    expect(Math.abs(r.mean - det) / det).toBeLessThan(0.05);
  });
  it("handles zero input", () => {
    expect(monteCarlo({ ...input, monthly: 0 }).p50).toBe(0);
  });
});

describe("budget, cushion, score", () => {
  it("splits needs and wants", () => {
    const b = budget(DEFAULT_PROFILE.income, DEFAULT_PROFILE.expenses);
    expect(b.total).toBe(b.needs + b.wants);
    expect(b.surplus).toBe(DEFAULT_PROFILE.income - b.total);
    expect(b.biggest?.id).toBe("rent");
  });
  it("cushion runway and gap", () => {
    const c = cushion(60_000, 30_000, 10_000);
    expect(c.runwayMonths).toBe(2);
    expect(c.gap).toBe(120_000);
    expect(c.monthsToClose).toBe(12);
  });
  it("cushion with no surplus can never close", () => {
    expect(cushion(0, 30_000, -100).monthsToClose).toBeNull();
  });
  it("score is clamped 0–100", () => {
    expect(healthScore({ income: 10_000, expenses: [{ id: "a", label: "a", amount: 90_000, kind: "need" }], savings: 0, goals: [] })).toBe(0);
    expect(healthScore({ income: 500_000, expenses: [], savings: 5_000_000, goals: [] })).toBeLessThanOrEqual(100);
  });
  it("deficit profile gets a 'bad' tip first", () => {
    const tips = ruleTips({ ...DEFAULT_PROFILE, income: 50_000 });
    expect(tips[0].id).toBe("deficit");
    expect(tips[0].tone).toBe("bad");
  });
});

describe("goals and snapshot", () => {
  it("funds goals in order until money runs out", () => {
    const plans = planGoals(
      [
        { id: "a", name: "A", target: 100_000, months: 10 },
        { id: "b", name: "B", target: 10_000_000, months: 60 },
      ],
      15_000,
    );
    expect(plans[0].feasible).toBe(true);
    expect(plans[1].feasible).toBe(false);
    expect(plans[0].allocated + plans[1].allocated).toBeCloseTo(15_000, 6);
  });
  it("snapshot is internally consistent", () => {
    const s = snapshot(DEFAULT_PROFILE);
    const a = s.allocation;
    expect(a.cushionTopUp + a.goalSpend + a.freeSip).toBeCloseTo(a.surplus, 6);
    expect(s.score).toBeGreaterThan(0);
  });
});

describe("format", () => {
  it("uses Indian grouping", () => {
    expect(inr(1234567)).toBe("₹12,34,567");
    expect(inr(-500)).toBe("−₹500");
    expect(inrShort(2_323_391)).toBe("₹23.23 L");
    expect(inrShort(31_000_000)).toBe("₹3.1 Cr");
    expect(inrShort(48_500)).toBe("₹48.5 K");
  });
});
