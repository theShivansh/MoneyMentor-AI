"use client";
import { Loader2, Search } from "lucide-react";
import { useState } from "react";
import { TOPICS } from "@/lib/agents/topics";
import { keyHeader, useStore } from "@/lib/client/store";
import { AgentText, Notice, Panel } from "../ui";

interface Result { topic: string; body: string; cached?: boolean; demo?: boolean; fetchedAt?: string; model?: string; sources?: number }

export function MarketTab() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const ask = async (topic: string, refresh = false) => {
    setBusy(true); setErr(null);
    const r = await fetch("/api/market", { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader(state.groqKey) }, body: JSON.stringify({ topic, refresh }) }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !j) setErr(j?.error ?? "Market search didn't answer."); else setRes(j);
    setBusy(false);
  };
  return (
    <div className="space-y-5">
      <Panel title="Market intel" aside="Live web search through Groq; answers are cached for 12 hours">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 3) void ask(q.trim()); }}>
          <input className="field" placeholder="Ask about rates, funds, gold, inflation…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Market question" />
          <button className="btn btn-primary" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}Search</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map((t) => <button key={t} className="rounded border border-line px-2.5 py-1 text-xs text-muted hover:border-system hover:text-ink" onClick={() => { setQ(t); void ask(t); }} disabled={busy}>{t}</button>)}
        </div>
      </Panel>
      {err && <Notice tone="alert">{err}</Notice>}
      {res && (
        <Panel title={res.topic} aside={res.demo ? "Demo data, not live" : `${res.cached ? "Cached" : "Fetched"} ${res.fetchedAt ? new Date(res.fetchedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}`}>
          {res.demo && <div className="mb-3"><Notice tone="gold">Demo mode: these figures are placeholders. Add a Groq key for live search.</Notice></div>}
          <AgentText text={res.body} />
          {!res.demo && <button className="btn btn-ghost mt-4 text-sm" onClick={() => void ask(res.topic, true)} disabled={busy}>Refresh now</button>}
          <p className="mt-3 text-xs text-muted">Educational only, not investment advice. Check figures with the source before acting.</p>
        </Panel>
      )}
    </div>
  );
}
