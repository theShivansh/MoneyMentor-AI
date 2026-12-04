import type { Profile } from "./types";

/** A Bengaluru software engineer, three years in. Used for the first paint and tests. */
export const DEFAULT_PROFILE: Profile = {
  income: 95_000,
  annualGross: 1_560_000,
  savings: 180_000,
  age: 27,
  expenses: [
    { id: "rent", label: "Rent", amount: 26_000, kind: "need" },
    { id: "groceries", label: "Groceries", amount: 9_000, kind: "need" },
    { id: "emi", label: "Bike EMI", amount: 6_500, kind: "need" },
    { id: "utilities", label: "Bills and internet", amount: 3_200, kind: "need" },
    { id: "transport", label: "Commute", amount: 4_000, kind: "need" },
    { id: "insurance", label: "Health insurance", amount: 1_800, kind: "need" },
    { id: "dining", label: "Swiggy and eating out", amount: 9_500, kind: "want" },
    { id: "shopping", label: "Shopping", amount: 6_000, kind: "want" },
    { id: "subscriptions", label: "Subscriptions", amount: 1_900, kind: "want" },
    { id: "travel", label: "Weekend trips", amount: 5_000, kind: "want" },
  ],
  goals: [
    { id: "g1", name: "Goa trip with friends", target: 60_000, months: 8 },
    { id: "g2", name: "Down payment on a flat", target: 1_500_000, months: 72 },
  ],
  deductions: {
    sec80c: 90_000,
    sec80ccd1b: 0,
    sec80dSelf: 21_600,
    sec80dParents: 0,
    hraExempt: 150_000,
    homeLoanInterest: 0,
  },
};
