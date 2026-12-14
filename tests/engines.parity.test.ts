import { describe, expect, it } from "vitest";
import fx from "./fixtures/python_engines.json";
import { healthScore, sipFutureValue, ruleTips, pythonMoney, monteCarlo } from "@/lib/engines";
import { legacyTax } from "@/lib/engines/taxLegacy";

// Parity with the original Streamlit app (fixtures recorded by scripts/record_fixtures.py).
describe("Python parity: health score", () => {
  for (const [i, c] of fx.health.entries())
    it(`case ${i}`, () => {
      const p = c.input as any;
      expect(healthScore(p.income, p.expenses, p.savings, p.target, p.timeline)).toBe(c.output);
    });
});

describe("Python parity: SIP future value (to the paisa)", () => {
  it(`all ${fx.sip.length} cases`, () => {
    for (const c of fx.sip) expect(sipFutureValue(c.input.monthly, c.input.rate, c.input.years)).toBeCloseTo(c.output, 2);
  });
});

describe("Python parity: legacy tax engine", () => {
  it(`all ${fx.tax_legacy.length} cases`, () => {
    for (const c of fx.tax_legacy) {
      const r = legacyTax(c.input.annual_income, c.input.deductions as any);
      const o = c.output as any;
      expect(r.tax_new).toBeCloseTo(o.tax_new, 4);
      expect(r.tax_old).toBeCloseTo(o.tax_old, 4);
      expect(r.taxable_old).toBeCloseTo(o.taxable_old, 4);
      expect(r.better).toBe(o.better);
    }
  });
});

describe("Python parity: rule tips (text identical)", () => {
  for (const [i, c] of fx.rule_tips.entries())
    it(`case ${i}`, () => {
      const p = c.input as any;
      const ts = ruleTips(p.income, p.expenses, p.savings, p.target, p.timeline, pythonMoney);
      const py = c.output as { cls: string; ico: string; txt: string }[];
      expect(ts.map((t) => t.text)).toEqual(py.map((t) => t.txt));
      expect(ts.map((t) => `tip-${t.tone}`)).toEqual(py.map((t) => t.cls));
    });
});

// Different RNGs can't match path by path, so compare distributions at 4,000 paths each.
describe("Python parity: Monte Carlo (statistical)", () => {
  for (const c of fx.monte_carlo) {
    it(`SIP ${c.input.monthly_sip} x ${c.input.years}y`, () => {
      const nTs = 20000;
      const r = monteCarlo(c.input.monthly_sip, c.input.years, c.input.annual_return, c.input.volatility, nTs, 11);
      const o = c.output as any;
      expect(r.invested).toBe(o.invested);
      if (o.p50 === 0) return expect(r.p50).toBe(0);
      // Tolerance = 4 standard errors of a sample quantile, from the spread of the simulated outcomes.
      const sigmaLog = (Math.log(r.p90) - Math.log(r.p10)) / 2.563;
      const se = 1.2533 * sigmaLog * Math.sqrt(1 / c.input.n_sims + 1 / nTs);
      expect(Math.abs(Math.log(r.p50 / o.p50))).toBeLessThan(4 * se);
      expect(Math.abs(Math.log(r.p10 / o.p10))).toBeLessThan(6 * se);
      expect(Math.abs(Math.log(r.p90 / o.p90))).toBeLessThan(6 * se);
    });
  }
});
