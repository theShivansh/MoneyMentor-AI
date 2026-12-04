"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useStore } from "@/lib/store";

const STARTERS = [
  "Should I pick the old or new tax regime?",
  "How big should my emergency fund be?",
  "Can I afford a ₹25,000 phone this month?",
];

const TOOL_NAMES: Record<string, string> = {
  readBudget: "Read your budget",
  readCushion: "Checked your cushion",
  compareTaxRegimes: "Compared tax regimes",
  projectSip: "Projected a SIP",
  simulateMarkets: "Ran 2,000 market simulations",
  planGoals: "Funded your goals",
  requiredSip: "Solved for the SIP needed",
};

/** A side sheet that reads the same profile as the story and calls the same calculators. */
export function Advisor() {
  const { profile, byok } = useStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const latest = useRef({ profile, byok });
  latest.current = { profile, byok };
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: () => ({ profile: latest.current.profile }),
        headers: (): Record<string, string> => (latest.current.byok ? { "x-groq-key": latest.current.byok } : {}),
      }),
    [],
  );
  const { messages, sendMessage, status, error, stop } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);
  useEffect(() => {
    if (open) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    sendMessage({ text: t });
    setInput("");
  };

  return (
    <>
      <button className="btn btn-sm sm:px-[1.4rem] sm:py-[0.8rem] no-print fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5 shadow-[0_6px_24px_rgb(34_26_74/0.25)]" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        Ask MoneyMentor
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-[rgb(34_26_74/0.25)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              role="dialog" aria-modal="true" aria-labelledby="advisor-h"
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[30rem] flex-col border-l border-[var(--line)] bg-[var(--paper)]"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <header className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
                <h2 id="advisor-h" className="display text-[length:var(--step-1)]">Ask about your money</h2>
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Close</button>
              </header>

              <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
                {messages.length === 0 && (
                  <div>
                    <p className="text-[var(--ink-soft)]">Answers use your numbers from the story and the same calculators. Try one:</p>
                    <ul className="mt-4 space-y-2">
                      {STARTERS.map((s) => (
                        <li key={s}><button className="chip text-left" onClick={() => send(s)}>{s}</button></li>
                      ))}
                    </ul>
                  </div>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={m.role === "user" ? "ml-10 rounded-2xl rounded-br-sm bg-[var(--ink)] px-4 py-3 text-[var(--paper)]" : "mr-6"}>
                    {m.parts.map((part, i) => {
                      if (part.type === "text") return <p key={i} className="whitespace-pre-wrap leading-relaxed">{part.text}</p>;
                      if (part.type.startsWith("tool-")) {
                        const name = part.type.slice(5);
                        return <p key={i} className="small my-1 flex items-center gap-2"><span aria-hidden className="h-[6px] w-[6px] rotate-45 bg-[var(--thread)]" />{TOOL_NAMES[name] ?? name}</p>;
                      }
                      return null;
                    })}
                  </div>
                ))}
                {status === "submitted" && <p className="small">Thinking…</p>}
                {error && <p role="alert" className="font-bold text-[var(--seal)]">The advisor could not answer. {error.message.includes("429") ? "Too many messages; wait a minute." : "Try again."}</p>}
              </div>

              <form className="border-t border-[var(--line)] p-4" onSubmit={(e) => { e.preventDefault(); send(input); }}>
                <label htmlFor="advisor-in" className="sr-only">Your question</label>
                <textarea
                  id="advisor-in" ref={inputRef} rows={2} value={input} maxLength={600}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                  className="field field-plain resize-none"
                  placeholder="Ask about tax, SIPs, your cushion…"
                />
                <div className="mt-3 flex justify-between gap-3">
                  <span className="small self-center">General information, not investment advice.</span>
                  {busy ? <button type="button" className="btn btn-sm btn-ghost" onClick={stop}>Stop</button> : <button className="btn btn-sm" disabled={!input.trim()}>Send</button>}
                </div>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
