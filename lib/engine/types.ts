export type ExpenseKind = "need" | "want";

export interface Expense {
  id: string;
  label: string;
  amount: number; // ₹ per month
  kind: ExpenseKind;
}

export interface Goal {
  id: string;
  name: string;
  target: number; // ₹ in today's money
  months: number; // horizon
}

export interface Profile {
  income: number; // ₹ take-home per month
  annualGross: number; // ₹ gross salary per year (for tax)
  expenses: Expense[];
  savings: number; // ₹ liquid savings today
  goals: Goal[];
  age: number;
  deductions: Deductions;
}

export interface Deductions {
  sec80c: number;
  sec80ccd1b: number;
  sec80dSelf: number;
  sec80dParents: number;
  hraExempt: number;
  homeLoanInterest: number;
}

export type Tone = "good" | "watch" | "bad" | "info";

export interface Tip {
  id: string;
  tone: Tone;
  title: string;
  body: string;
}
