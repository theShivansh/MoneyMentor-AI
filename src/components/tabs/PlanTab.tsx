"use client";
import { Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { budgetFacts, healthScore, inr } from "@/lib/engines";
import { analyzeSpend, spendSummaryForAgents } from "@/lib/spend";
import { type AgentResult, keyHeader, type RunState, useStore } from "@/lib/client/store";
import { AgentText, Notice, Panel } from "../ui";
import { RankCard } from "./RankCard";

const AGENTS: { id: string; name: string; role: string }[] = [
  { id: "budget", name: "Budget analyst", role: "Where the money goes" },
  { id: "risk", name: "Risk specialist", role: "What could go wrong" },
  { id: "investment", name: "Investment educator", role: "Where the surplus could go" },
  { id: "research", name: "Market researcher", role: "Live rates and figures" },
];

export function PlanTab({ runToken }: { runToken: number }) {
  const { state, set } = useStore();
  const p = state.profile;
  const f = budgetFacts(p.income, p.expenses, p.savings, p.target, p.timeline);
  const score = healthScore(p.income, p.expenses, p.savings, p.target, p.timeline);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState<RunState | null>(null);
  const lastToken = useRef(0);
  const run = live ?? state.run;

  const start = useCallback(async () => {
    setBusy(true); setErr(null);
    const draft: RunState = { at: new Date().toISOString(), agents: {}, planText: "" };
    setLive({ ...draft });
    const spend = state.txns.length ? spendSummaryForAgents(analyzeSpend(state.txns, { userRules: state.userRules }), inr) : undefined;
    try {
      const res = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json", ...keyHeader(state.groqKey) },
        body: JSON.stringify({ income: p.income, expenses: p.expenses, savings: p.savings, target: p.target, timeline: p.timeline, spendSummary: spend }),
      });
      if (!res.ok || !res.body) { setErr((await res.json().catch(() => ({}))).error ?? "The plan couldn't start."); setBusy(false); setLive(null); return; }
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "agent") draft.agents[ev.id] = ev as AgentResult;
          else if (ev.type === "plan-delta") draft.planText += ev.text;
          else if (ev.type === "done") { draft.plan = ev.plan; draft.model = ev.model; draft.demo = ev.demo; }
          else if (ev.type === "error") setErr(ev.message);
          setLive({ ...draft, agents: { ...draft.agents } });
        }
      }
      set((s) => ({ ...s, run: draft }));
    } catch { setErr("The connection dropped. Run it again."); }
    setLive(null); setBusy(false);
  }, [p, state.groqKey, state.txns, state.userRules, set]);

  useEffect(() => { if (runToken > lastToken.current) { lastToken.current = runToken; void start(); } }, [runToken, start]);

  const split = [
    { name: "Needs", value: f.needs, color: "#5cc8ff" },
    { name: "Wants", value: f.wants, color: "#8f7cff" },
    { name: "Other spend", value: Math.max(0, f.total - f.needs - f.wants), color: "#8a96b8" },
    { name: "Surplus", value: Math.max(0, f.net), color: "#f2c14e" },
  ].filter((x) => x.value > 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <RankCard score={score} net={f.net} runway={f.runway} awaken={Boolean(run?.plan) && !busy} />
        <Panel title="50/30/20 check" aside={`Needs ${f.needsPct.toFixed(0)}% · Wants ${f.wantsPct.toFixed(0)}% · Saved ${Math.max(0, f.savingsRate).toFixed(0)}%`}>
          <div className="flex items-center gap-4">
            <div className="h-36 w-36 shrink-0">
              <ResponsiveContainer><PieChart><Pie data={split} dataKey="value" innerRadius={42} outerRadius={64} stroke="none" isAnimationActive={false}>
                {split.map((s) => <Cell key={s.name} fill={s.color} />)}
              </Pie><Tooltip formatter={(v) => inr(Number(v))} contentStyle={{ background: "#121a33", border: "1px solid rgb(92 200 255 / .3)" }} /></PieChart></ResponsiveContainer>
            </div>
            <ul className="space-y-1.5 text-sm">
              {split.map((s) => <li key={s.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.name}<span className="num ml-auto pl-4">{inr(s.value)}</span></li>)}
            </ul>
          </div>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={() => void start()} disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}{busy ? "Agents are working" : run ? "Run again" : "Run my AI plan"}
        </button>
        {run && !busy && <span className="text-xs text-muted">Last run {new Date(run.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}{run.model ? ` · plan by ${run.model}` : ""}</span>}
      </div>
      {err && <Notice tone="alert">{err}</Notice>}
      {run?.demo && <Notice tone="gold">Demo mode: these answers are templates built from your numbers, not live AI. Add a Groq key in Settings, or set GROQ_API_KEY on the server, for real agents.</Notice>}

      {run ? (
        <>
          <Panel title="Quest log" aside="Your 30/60/90-day plan">
            {run.plan && (run.plan.d30.length || run.plan.d60.length || run.plan.d90.length) ? (
              <div className="grid gap-4 md:grid-cols-3">
                {([["30 days", run.plan.d30], ["60 days", run.plan.d60], ["90 days", run.plan.d90]] as const).map(([label, items]) => (
                  <div key={label} className="rounded border border-line bg-abyss/60 p-4">
                    <div className="sys-title mb-2 text-sm">[Quest] {label}</div>
                    <ol className="space-y-2 text-sm">
                      {items.map((it, i) => <li key={i} className="flex gap-2"><span className="num text-gold">{i + 1}</span><span>{it}</span></li>)}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <div className="min-h-24 whitespace-pre-wrap text-sm text-ink/85">{run.planText || (busy ? "Waiting for the specialists…" : "")}</div>
            )}
            {run.plan?.bold && (
              <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded border border-gold/40 bg-gold/5 p-3">
                <span className="sys-title text-gold">[Bold move]</span><span className="text-sm">{run.plan.bold}</span>
                {run.plan.confidence != null && <span className="num ml-auto text-sm text-muted">CFO confidence {run.plan.confidence}/100</span>}
              </div>
            )}
          </Panel>
          <div className="grid gap-5 md:grid-cols-2">
            {AGENTS.map((a) => {
              const r = run.agents[a.id];
              return (
                <Panel key={a.id} title={a.name} aside={r ? `${r.model}${r.ms ? ` · ${(r.ms / 1000).toFixed(1)}s` : ""}` : a.role}>
                  {r ? (r.ok ? <AgentText text={r.text} /> : <Notice tone="alert">{r.text}</Notice>) : <div className="flex items-center gap-2 text-sm text-muted"><Loader2 size={14} className="animate-spin" />Working…</div>}
                </Panel>
              );
            })}
          </div>
        </>
      ) : (
        <Panel title="No plan yet"><p className="text-sm text-ink/80">Four specialists read your numbers in parallel, then a CFO agent turns their findings into quests for the next 30, 60 and 90 days. Check your figures on the Profile tab, then run the plan.</p></Panel>
      )}
    </div>
  );
}
