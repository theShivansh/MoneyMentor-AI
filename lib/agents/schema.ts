import { z } from "zod";

const money = z.number().finite().min(0).max(1e10);

export const ProfileSchema = z.object({
  income: money,
  annualGross: money,
  savings: money,
  age: z.number().int().min(16).max(100),
  expenses: z
    .array(
      z.object({
        id: z.string().max(40),
        label: z.string().min(1).max(60),
        amount: money,
        kind: z.enum(["need", "want"]),
      }),
    )
    .max(30),
  goals: z
    .array(
      z.object({
        id: z.string().max(40),
        name: z.string().min(1).max(80),
        target: money,
        months: z.number().int().min(1).max(600),
      }),
    )
    .max(8),
  deductions: z.object({
    sec80c: money,
    sec80ccd1b: money,
    sec80dSelf: money,
    sec80dParents: money,
    hraExempt: money,
    homeLoanInterest: money,
  }),
});

export const PlanSchema = z.object({
  day30: z.array(z.string().min(3).max(240)).min(1).max(4),
  day60: z.array(z.string().min(3).max(240)).min(1).max(4),
  day90: z.array(z.string().min(3).max(240)).min(1).max(4),
  boldMove: z.string().min(3).max(240),
  promise: z.number().min(0).max(1e9), // ₹ per month the user commits to paying themselves
  confidence: z.number().min(0).max(100),
});

export type Plan = z.infer<typeof PlanSchema>;

export type AgentId = "budget" | "risk" | "invest" | "market" | "cfo";

export interface Receipt {
  tool: string;
  input: unknown;
  output: unknown;
}

export type CouncilEvent =
  | { type: "start"; mode: "live" | "engine"; models: Record<AgentId, string> }
  | { type: "agent"; id: AgentId; status: "running" }
  | { type: "agent"; id: AgentId; status: "done"; text: string; receipts: Receipt[]; ms: number; model?: string }
  | { type: "agent"; id: AgentId; status: "error"; text: string; ms: number }
  | { type: "plan"; plan: Plan; source: "model" | "engine" }
  | { type: "done"; ms: number };
