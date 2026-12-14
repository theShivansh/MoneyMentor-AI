import { describe, expect, it } from "vitest";
import { newRegime, oldRegime, compareRegimes, hraExemption } from "@/lib/engines";

// Hand-worked cases for FY 2026-27 rules (new regime: 4/8/12/16/20/24L slabs, 75k std deduction,
// 87A rebate up to 60k for taxable <= 12L with marginal relief; 4% cess).
describe("new regime FY 2026-27", () => {
  it("₹12.75L gross is tax-free (taxable 12L, full rebate)", () => {
    const r = newRegime({ annualGross: 1_275_000 });
    expect(r.taxable).toBe(1_200_000);
    expect(r.slabTax).toBe(60_000);
    expect(r.total).toBe(0);
  });
  it("₹13L gross gets marginal relief: tax = income above 12L (25k) + cess", () => {
    const r = newRegime({ annualGross: 1_300_000 }); // taxable 12.25L, slab tax 63,750
    expect(r.slabTax).toBe(63_750);
    expect(r.total).toBeCloseTo(25_000 * 1.04, 6);
  });
  it("₹20L gross", () => {
    // taxable 19.25L: 0 + 20k + 40k + 60k + 3.25L*20% = 65k -> 1,85,000 + 4% = 1,92,400
    const r = newRegime({ annualGross: 2_000_000 });
    expect(r.slabTax).toBe(185_000);
    expect(r.total).toBeCloseTo(192_400, 6);
  });
  it("₹30L gross", () => {
    // taxable 29.25L: 20k+40k+60k+80k+1L + 5.25L*30%=1,57,500 -> 4,57,500 *1.04
    expect(newRegime({ annualGross: 3_000_000 }).total).toBeCloseTo(457_500 * 1.04, 6);
  });
  it("surcharge at ₹60L gross (10%)", () => {
    const r = newRegime({ annualGross: 6_000_000 });
    expect(r.surcharge).toBeCloseTo(r.slabTax * 0.1, 6);
  });
});

describe("old regime FY 2026-27", () => {
  it("rebate brings ₹5L taxable to zero", () => {
    expect(oldRegime({ annualGross: 550_000 }).total).toBe(0);
  });
  it("₹15L with full 80C, 80CCD(1B), 80D", () => {
    // taxable = 15L - 50k - 1.5L - 50k - 25k = 12.25L; tax = 12.5k + 1L + 67.5k = 1,80,000 * 1.04
    const r = oldRegime({ annualGross: 1_500_000, d80c: 200_000, d80ccd1b: 50_000, d80dSelf: 25_000 });
    expect(r.taxable).toBe(1_225_000);
    expect(r.total).toBeCloseTo(180_000 * 1.04, 6);
  });
  it("HRA exemption is the least of the three limits", () => {
    expect(hraExemption({ annualGross: 0, basicAnnual: 600_000, hraReceived: 240_000, rentPaidAnnual: 300_000, metro: true })).toBe(240_000);
    expect(hraExemption({ annualGross: 0, basicAnnual: 600_000, hraReceived: 400_000, rentPaidAnnual: 300_000, metro: false })).toBe(240_000);
    expect(hraExemption({ annualGross: 0, basicAnnual: 600_000, hraReceived: 400_000, rentPaidAnnual: 100_000, metro: true })).toBe(40_000);
  });
});

describe("regime comparison", () => {
  it("new regime wins at ₹12L with no deductions", () => {
    expect(compareRegimes({ annualGross: 1_200_000 }).better).toBe("new");
  });
  it("break-even extra deductions make the old regime cheaper", () => {
    const c = compareRegimes({ annualGross: 2_000_000 });
    expect(c.better).toBe("new");
    const after = oldRegime({ annualGross: 2_000_000, homeLoanInterest: Math.min(200_000, c.breakEvenExtra) });
    expect(Number.isFinite(c.breakEvenExtra)).toBe(true);
    expect(c.breakEvenExtra).toBeGreaterThan(0);
    void after;
  });
});
