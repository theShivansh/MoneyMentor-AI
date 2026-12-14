export interface Txn {
  date: string;          // YYYY-MM-DD
  description: string;
  amount: number;        // positive = money out (debit), negative = money in (credit)
  category?: string;
  confidence?: number;   // categoriser posterior for the chosen category
  source?: "rule" | "model" | "user";
}

export const SPEND_CATEGORIES = [
  "Rent", "Groceries", "Food delivery", "Dining", "Transport", "Fuel", "Shopping", "Subscriptions",
  "Utilities", "Mobile & internet", "Health", "Insurance", "Education", "Travel", "Entertainment",
  "EMI & loans", "Investments", "Transfers", "Cash", "Other",
] as const;
export type SpendCategory = (typeof SPEND_CATEGORIES)[number];

/** How Spend categories roll up into the planner's expense buckets. */
export const PLANNER_BUCKET: Record<string, string> = {
  Rent: "Rent", Utilities: "Utilities", "Mobile & internet": "Utilities", Groceries: "Groceries",
  Transport: "Transport", Fuel: "Transport", "Food delivery": "Dining", Dining: "Dining",
  Entertainment: "Entertainment", Subscriptions: "Entertainment", Shopping: "Shopping", Travel: "Shopping",
  Health: "Other", Insurance: "Other", Education: "Other", "EMI & loans": "Other", Cash: "Other", Other: "Other",
};
