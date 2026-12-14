export type Expenses = Record<string, number>;
export interface Profile {
  income: number;
  expenses: Expenses;
  savings: number;
  target?: number | null;
  timeline?: number | null;
}
export const sumValues = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
