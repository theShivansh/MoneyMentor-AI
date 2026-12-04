"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/lib/store";
import { Chapter, Money } from "../ui";
import { HoldToSign } from "../HoldToSign";
import { RosetteSvg } from "../Guilloche";
import type { AgentId, CouncilEvent, Receipt } from "@/lib/agents/schema";
import { download, planMarkdown } from "@/lib/report";
import { inr } from "@/lib/engine/format";

const AGENTS: { id: AgentId; name: string; job: string }[] = [
  { id: "budget", name: "Budget analyst", job: "Finds the costliest habit" },
  { id: "risk", name: "Risk assessor", job: "Rates how exposed you are" },
  { id: "invest", name: "Investment advisor", job: "Splits the surplus across instruments" },
  { id: "market", name: "Market researcher", job: "Searches the web for live RBI and inflation figures" },
  { id: "cfo", name: "CFO", job: "Waits for all four, then writes the plan" },
];

type AgentState = { status: "idle" | "running" | "done" | "error"; text?: string; receipts?: Receipt[]; ms?: number; model?: string };

export function CouncilChapter() {
  const store = useStore();
  const { profile, snap, plan, planSource, signature, byok } = store;
  const [agents, setAgents] = useState<Record<AgentId, AgentState>>(() => idle());
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<"live" | "engine" | null>(null);
  const [models, setModels] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const run = async () => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setRunning(true);
    setError(null);
    setAgents(idle());
    store.setPlan(null, null);
    try {
      const res = await fetch("/api/council", {
        method: "POST",
        headers: { "content-type": "application/json", ...(byok ? { "x-groq-key": byok } : {}) },
        body: JSON.stringify({ profile }),
        signal: ctl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `The council could not start (HTTP ${res.status}).`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (line) handle(JSON.parse(line) as CouncilEvent | { type: "fatal"; error: string });
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const handle = (e: CouncilEvent | { type: "fatal"; error: string }) => {
    if (e.type === "start") { setMode(e.mode); setModels(e.models); }
    else if (e.type === "agent") {
      setAgents((a) => ({ ...a, [e.id]: { status: e.status, text: "text" in e ? e.text : undefined, receipts: "receipts" in e ? e.receipts : undefined, ms: "ms" in e ? e.ms : undefined, model: "model" in e ? e.model : undefined } }));
    } else if (e.type === "plan") store.setPlan(e.plan, e.source);
    else if (e.type === "fatal") setError(e.error);
  };

  const anyStarted = Object.values(agents).some((a) => a.status !== "idle");

  return (
    <Chapter id="council" n={7} title="The plan" lede="Four agents read your numbers in parallel, each through calculator tools, so they can't invent maths. A fifth, the CFO, waits for all of them and writes a 90-day plan.">
      <div className="max-w-[46rem]">
        <button className="btn" onClick={run} disabled={running}>
          {running ? "The council is reading…" : plan ? "Run the council again" : "Convene the council"}
        </button>
        {mode && (
          <p className="small mt-3">
            {mode === "live" ? "Running on Groq." : "No Groq key found, so the rules engine is writing each part. Add a key in the side rail for live agents."}
          </p>
        )}
        {error && <p role="alert" className="mt-3 font-bold text-[var(--seal)]">{error}</p>}

        <ol className="mt-10 space-y-3" aria-live="polite">
          {AGENTS.map((a, i) => (
            <AgentLine key={a.id} index={i} agent={a} state={agents[a.id]} model={agents[a.id].model ?? models[a.id]} dim={!anyStarted} />
          ))}
        </ol>
      </div>

      <AnimatePresence>
        {plan && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="mt-16 max-w-[46rem]">
            <hr className="engraved mb-10" />
            <h3 className="display text-[length:var(--step-3)]">Your 90 days</h3>
            <p className="small mt-2">Written by {planSource === "model" ? "the CFO agent" : "the rules engine"}. Confidence {plan.confidence}/100.</p>
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {([["Days 1–30", plan.day30], ["Days 31–60", plan.day60], ["Days 61–90", plan.day90]] as const).map(([h, items]) => (
                <section key={h}>
                  <h4 className="font-bold">{h}</h4>
                  <ul className="mt-3 space-y-3">
                    {items.map((x, i) => (
                      <li key={i} className="flex gap-2"><span aria-hidden className="mt-[0.55em] h-[7px] w-[7px] flex-none rotate-45 bg-[var(--thread)]" />{x}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <p className="display mt-12 text-[length:var(--step-2)]" style={{ fontWeight: 600, fontStretch: "72%" }}>{plan.boldMove}</p>

            <PromiseNote amount={plan.promise} signed={signature} onSign={() => store.sign(plan.promise)} onUnsign={store.unsign} />

            <div className="no-print mt-12 flex flex-wrap gap-3">
              <button className="btn btn-ghost" onClick={() => download("moneymentor-plan.md", planMarkdown(profile, snap, plan, planSource, signature))}>Download plan</button>
              <button className="btn btn-ghost" onClick={() => window.print()}>Print plan</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Chapter>
  );
}

function AgentLine({ agent, state, index, model, dim }: { agent: (typeof AGENTS)[number]; state: AgentState; index: number; model?: string; dim: boolean }) {
  const s = state.status;
  return (
    <li className="sheet p-4 sm:p-5" style={{ borderStyle: dim ? "dashed" : "solid" }}>
      <div className="flex items-start gap-4">
        <Seal status={s} n={index + 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-bold">{agent.name}</span>
            <span className="small">
              {s === "idle" && agent.job}
              {s === "running" && "Reading your numbers…"}
              {s === "done" && `Done in ${((state.ms ?? 0) / 1000).toFixed(1)} s${model && model !== "engine" ? ` on ${model}` : ""}`}
              {s === "error" && "Fell back to the rules engine"}
            </span>
          </div>
          {state.text && <p className="mt-2 text-[0.97rem] leading-relaxed">{state.text}</p>}
          {state.receipts && state.receipts.length > 0 && (
            <details className="mt-2">
              <summary className="small cursor-pointer underline underline-offset-2">Show the {state.receipts.length === 1 ? "calculation" : `${state.receipts.length} calculations`} behind this</summary>
              <ul className="mt-2 space-y-2">
                {state.receipts.map((r, i) => (
                  <li key={i} className="rounded border border-[var(--line)] bg-white/40 p-3 text-[0.8rem]">
                    <div className="font-bold">{r.tool}</div>
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words text-[var(--ink-soft)]">{JSON.stringify(r.output, null, 1).slice(0, 900)}</pre>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </li>
  );
}

/** A small stamped seal: ring while working, filled when done, struck when it fell back. */
function Seal({ status, n }: { status: AgentState["status"]; n: number }) {
  return (
    <span className="relative grid h-10 w-10 flex-none place-items-center rounded-full border-2"
      style={{
        borderColor: status === "error" ? "var(--marigold-bright)" : status === "idle" ? "var(--ink-faint)" : "var(--thread)",
        background: status === "done" ? "var(--thread)" : "transparent",
        color: status === "done" ? "var(--paper)" : "var(--ink)",
      }}>
      {status === "running" && <span aria-hidden className="absolute inset-[-5px] animate-spin rounded-full border-2 border-transparent border-t-[var(--thread)]" />}
      <span className="figure text-[0.95rem]">{n}</span>
      <span className="sr-only">{{ idle: "waiting", running: "working", done: "finished", error: "used fallback" }[status]}</span>
    </span>
  );
}

function PromiseNote({ amount, signed, onSign, onUnsign }: { amount: number; signed: ReturnType<typeof useStore>["signature"]; onSign: () => void; onUnsign: () => void }) {
  const { snap } = useStore();
  const seal = { petals: 9, amp: 0.035, rings: 12, radius: 0.16, twist: 0.3, jitter: 0, ink: [0.13, 0.1, 0.29] as [number, number, number], accent: [0.03, 0.5, 0.44] as [number, number, number] };
  return (
    <figure className="sheet relative mt-12 overflow-hidden p-6 sm:p-10">
      <div aria-hidden className="perf absolute inset-x-0 top-0 h-2" />
      <blockquote className="display text-[length:var(--step-3)]" style={{ fontStretch: "70%", fontWeight: 540, maxWidth: "16ch" }}>
        I promise to pay myself <Money value={amount} /> every month.
      </blockquote>
      <figcaption className="mt-4 max-w-[40ch] text-[var(--ink-soft)]">
        Paid on salary day, before anything else. That is {amount > 0 && snap.budget.surplus > 0 ? `${Math.round((amount / Math.max(1, (snap.budget.surplus))) * 100)}% of today's surplus of ${inr(snap.budget.surplus)}` : "your target"}.
      </figcaption>
      <div className="mt-8">
        {signed ? (
          <div className="flex flex-wrap items-center gap-6">
            <div className="h-24 w-24"><RosetteSvg params={seal} label="Signed seal" size={200} /></div>
            <div>
              <div className="font-bold">Signed {new Date(signed.signedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
              <button className="small min-h-9 underline underline-offset-2" onClick={onUnsign}>Withdraw signature</button>
            </div>
          </div>
        ) : (
          <HoldToSign label="Sign the promise" onSigned={onSign} disabled={amount <= 0} />
        )}
      </div>
    </figure>
  );
}

function idle(): Record<AgentId, AgentState> {
  return { budget: { status: "idle" }, risk: { status: "idle" }, invest: { status: "idle" }, market: { status: "idle" }, cfo: { status: "idle" } };
}
