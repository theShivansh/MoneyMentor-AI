import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeSpend, categorise, detectAnomalies, detectSubscriptions, forecastSpend, getModel, goalProbability, parseDate, parseQuickEntry, parseStatementCsv } from "@/lib/spend";

const csv = readFileSync(new URL("../public/sample/statement.csv", import.meta.url), "utf8");

describe("statement parsing", () => {
  it("parses Indian date formats", () => {
    expect(parseDate("05/11/2026")).toBe("2026-11-05");
    expect(parseDate("5-11-26")).toBe("2026-11-05");
    expect(parseDate("05 Nov 2026")).toBe("2026-11-05");
    expect(parseDate("2026-11-05")).toBe("2026-11-05");
    expect(parseDate("yesterday")).toBeNull();
  });
  it("reads the sample statement with no skipped rows", () => {
    const r = parseStatementCsv(csv);
    expect(r.skipped).toEqual([]);
    expect(r.txns.length).toBe(156);
    expect(r.txns.filter((t) => t.amount < 0).length).toBe(4); // 4 salary credits
  });
  it("handles a single Amount column with Dr/Cr and reports bad rows", () => {
    const r = parseStatementCsv("Date,Description,Amount,Dr/Cr\n01/12/2026,SWIGGY,450,Dr\n02/12/2026,REFUND,100,Cr\nbad,ROW,1,Dr\n03/12/2026,,5,Dr");
    expect(r.txns.map((t) => t.amount)).toEqual([450, -100]);
    expect(r.skipped.map((s) => s.reason)).toEqual(["date not recognised", "no description"]);
  });
  it("parses quick entries", () => {
    expect(parseQuickEntry("swiggy 450", "2026-12-12")).toMatchObject({ amount: 450, date: "2026-12-12" });
    expect(parseQuickEntry("salary ₹85,000 credited", "2026-12-12")!.amount).toBe(-85000);
    expect(parseQuickEntry("rent 18000 on 1 dec", "2026-12-12")!.date).toBe("2026-12-01");
  });
});

describe("categoriser", () => {
  // Held out: none of these strings are in the training set or the rules verbatim.
  const HELD_OUT: [string, string][] = [
    ["UPI/ZEPTO MARKETPLACE", "Groceries"], ["POS MORE RETAIL", "Groceries"], ["UPI/DOMINOS PIZZA", "Food delivery"],
    ["POS CAFE COFFEE DAY KORAMANGALA", "Dining"], ["UPI/RAPIDO", "Transport"], ["UPI/IRCTC E TICKET", "Travel"],
    ["BPCL PETROL PUMP", "Fuel"], ["UPI/FLIPKART INTERNET", "Shopping"], ["POS CROMA STORE", "Shopping"],
    ["DISNEY HOTSTAR VIP", "Subscriptions"], ["TATA POWER DDL", "Utilities"], ["AIRTEL POSTPAID", "Mobile & internet"],
    ["UPI/PHARMEASY", "Health"], ["STAR HEALTH INSURANCE", "Insurance"], ["COURSERA INC", "Education"],
    ["UPI/GOIBIBO", "Travel"], ["PVR LTD", "Entertainment"], ["HOME LOAN EMI ACH", "EMI & loans"],
    ["ZERODHA BROKING", "Investments"], ["IMPS TO FRIEND", "Transfers"],
  ];
  it("labels a held-out set; accuracy is reported, not asserted to a made-up figure", () => {
    const hits = HELD_OUT.filter(([d, c]) => categorise({ date: "2026-12-01", description: d, amount: 100 }).category === c).length;
    const acc = hits / HELD_OUT.length;
    console.log(`categoriser held-out accuracy: ${hits}/${HELD_OUT.length} (${(acc * 100).toFixed(0)}%)`);
    expect(acc).toBeGreaterThanOrEqual(0.7);
  });
  it("falls back to Other for unknown text and marks credits", () => {
    expect(categorise({ date: "2026-12-01", description: "QXZ 99812", amount: 300 }).category).toBe("Other");
    expect(categorise({ date: "2026-12-01", description: "NEFT CR SALARY", amount: -50000 }).category).toBe("Income");
  });
  it("posteriors sum to 1", () => {
    const p = getModel().predict("swiggy dinner");
    expect(p.reduce((a, x) => a + x.p, 0)).toBeCloseTo(1, 6);
  });
  it("applies a user correction to the same merchant", () => {
    const t = categorise({ date: "2026-12-01", description: "UPI/SHARMA STORES", amount: 300 }, { "sharma stores": "Groceries" });
    expect(t).toMatchObject({ category: "Groceries", source: "user" });
  });
});

describe("insights", () => {
  const a = analyzeSpend(parseStatementCsv(csv).txns, { goals: [{ name: "Goa trip", target: 60000, current: 10000, months: 6 }] });
  it("finds the monthly subscriptions in the sample", () => {
    const names = a.subscriptions.map((s) => s.merchant);
    for (const m of ["netflix subscription", "spotify premium", "jio prepaid", "cult fit", "act fibernet"]) expect(names).toContain(m);
    expect(a.subscriptions.find((s) => s.merchant === "netflix subscription")).toMatchObject({ cadence: "monthly", amount: 649, annualCost: 7788 });
  });
  it("flags the party order as unusual", () => {
    expect(a.anomalies.some((x) => x.txn.amount === 4850)).toBe(true);
  });
  it("forecasts from history and returns no forecast for empty input", () => {
    expect(a.forecast.forecast.length).toBe(3);
    expect(forecastSpend([]).forecast).toEqual([]);
    const flat = forecastSpend([1000, 1000, 1000, 1000]);
    expect(flat.forecast[0]).toBeCloseTo(1000, 6);
  });
  it("goal probability is 0/1 at the extremes and in [0,1] otherwise", () => {
    expect(goalProbability([10000], 50000, 0, 6)!.probability).toBe(1);
    expect(goalProbability([1000], 50000, 0, 6)!.probability).toBe(0);
    const g = a.goals[0].probability!;
    expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1);
  });
  it("rolls spend into the 8 planner buckets", () => {
    expect(Object.keys(a.plannerExpenses)).toEqual(["Rent", "Utilities", "Groceries", "Transport", "Dining", "Entertainment", "Shopping", "Other"]);
    expect(a.plannerExpenses.Rent).toBe(18000);
    expect(a.avgIncome).toBe(75000);
  });
  it("ignores one-off payments as subscriptions and needs history for anomalies", () => {
    expect(detectSubscriptions([{ date: "2026-01-01", description: "X SHOP", amount: 500, category: "Shopping" }])).toEqual([]);
    expect(detectAnomalies([{ date: "2026-01-01", description: "X", amount: 9000, category: "Dining" }])).toEqual([]);
  });
  it("splits the surplus across goals and damps the forecast trend", () => {
    const shares = a.goals.map((g) => g.share);
    expect(shares.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 6);
    const rising = forecastSpend([10000, 20000, 30000, 40000]);
    expect(rising.forecast[2] - rising.forecast[1]).toBeLessThan(rising.forecast[1] - rising.forecast[0]);
  });
  it("headline subscription cost leaves out rent and SIPs", () => {
    expect(a.subscriptionsAnnual).toBe(a.subscriptions.filter((s) => !["Rent", "Investments"].includes(s.category ?? "")).reduce((x, s) => x + s.annualCost, 0));
    expect(a.subscriptionsAnnual).toBeLessThan(50000);
  });
});
