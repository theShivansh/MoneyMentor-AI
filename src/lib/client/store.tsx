"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Txn } from "@/lib/spend";

export interface Goal { id: string; name: string; icon: string; target: number; current: number; months: number }
export interface Profile { income: number; expenses: Record<string, number>; savings: number; target: number; timeline: number; age: number; risk: "Conservative" | "Moderate" | "Aggressive" }
export interface AgentResult { id: string; ok: boolean; text: string; model: string; ms: number; demo?: boolean }
export interface RunState { at: string; agents: Record<string, AgentResult>; planText: string; plan?: { d30: string[]; d60: string[]; d90: string[]; bold?: string; confidence?: number }; model?: string; demo?: boolean }
export interface AppState { profile: Profile; goals: Goal[]; txns: Txn[]; userRules: Record<string, string>; groqKey: string; run: RunState | null }

// Defaults match the Streamlit app's sample profile.
export const DEFAULT_STATE: AppState = {
  profile: {
    income: 75000,
    expenses: { Rent: 18000, Utilities: 3000, Groceries: 6000, Transport: 4000, Dining: 3000, Entertainment: 2000, Shopping: 2500, Other: 2000 },
    savings: 150000, target: 500000, timeline: 24, age: 26, risk: "Moderate",
  },
  goals: [
    { id: "g1", name: "Emergency fund", icon: "shield", target: 243000, current: 150000, months: 12 },
    { id: "g2", name: "Goa trip", icon: "plane", target: 60000, current: 12000, months: 6 },
    { id: "g3", name: "Laptop upgrade", icon: "laptop", target: 120000, current: 30000, months: 12 },
  ],
  txns: [], userRules: {}, groqKey: "", run: null,
};

const KEY = "moneymentor2:v1";
const Ctx = createContext<{ state: AppState; set: (fn: (s: AppState) => AppState) => void; ready: boolean } | null>(null);

/** All app data lives in localStorage; Supabase sync (when configured) mirrors profile, goals and transactions. */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) }); } catch { /* ignore corrupt storage */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);
  const value = useMemo(() => ({ state, set: (fn: (s: AppState) => AppState) => setState(fn), ready }), [state, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
}

export const keyHeader = (k: string): Record<string, string> => (k ? { "x-groq-key": k } : {});
