"use client";
import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inr } from "@/lib/engines";
import { analyzeSpend, spendSummaryForAgents } from "@/lib/spend";
import { keyHeader, useStore } from "@/lib/client/store";
import { AgentText, Notice } from "../ui";

type Msg = { role: "user" | "assistant"; content: string };
const STARTERS = ["Can I afford a ₹15,000 phone this month?", "How do I build my emergency fund faster?", "Which expense should I cut first?", "Is a ₹10,000 SIP realistic for me?"];

export function ChatTab() {
  const { state } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);
  const p = state.profile;
  const total = Object.values(p.expenses).reduce((a, b) => a + b, 0);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: text.trim() }];
    setMsgs([...next, { role: "assistant", content: "" }]); setInput(""); setBusy(true); setErr(null);
    const spend = state.txns.length ? spendSummaryForAgents(analyzeSpend(state.txns, { userRules: state.userRules }), inr) : undefined;
    const snapshot = state.run?.plan ? `Latest 30-day plan: ${state.run.plan.d30.join("; ")}` : undefined;
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader(state.groqKey) }, body: JSON.stringify({ messages: next, ctx: { income: p.income, total, savings: p.savings }, snapshot, spend }) });
      if (!r.ok || !r.body) { setErr((await r.json().catch(() => ({}))).error ?? "No reply."); setMsgs(next); setBusy(false); return; }
      const reader = r.body.getReader(); const dec = new TextDecoder(); let acc = "";
      for (;;) { const { value, done } = await reader.read(); if (done) break; acc += dec.decode(value, { stream: true }); setMsgs([...next, { role: "assistant", content: acc }]); }
    } catch { setErr("The connection dropped."); }
    setBusy(false);
  };

  return (
    <div className="sys flex h-[calc(100dvh-9rem)] min-h-[28rem] flex-col">
      <div className="scroll-thin flex-1 space-y-4 overflow-y-auto p-5">
        {msgs.length === 0 && (
          <div className="mx-auto max-w-xl pt-6 text-center">
            <div className="sys-title">[Ask the mentor]</div>
            <p className="mt-2 text-sm text-ink/80">It knows your income ({inr(p.income)}), spend ({inr(total)}) and savings ({inr(p.savings)}){state.txns.length ? ", plus what your statement shows" : ""}.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">{STARTERS.map((s) => <button key={s} className="rounded border border-line px-3 py-1.5 text-sm text-muted hover:border-system hover:text-ink" onClick={() => void send(s)}>{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[80%] rounded bg-system/15 px-3.5 py-2 text-sm" : "max-w-[85%]"}>
            {m.role === "user" ? m.content : m.content ? <AgentText text={m.content} /> : <Loader2 size={16} className="animate-spin text-muted" />}
          </div>
        ))}
        <div ref={end} />
      </div>
      {err && <div className="px-5 pb-2"><Notice tone="alert">{err}</Notice></div>}
      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything about your money" aria-label="Message" />
        <button className="btn btn-primary" disabled={busy || !input.trim()} aria-label="Send"><Send size={16} /></button>
      </form>
    </div>
  );
}
