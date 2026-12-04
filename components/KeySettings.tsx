"use client";

import { useEffect, useId, useState } from "react";
import { useStore } from "@/lib/store";

/** Shows which brain is running the agents and lets a visitor bring their own Groq key. */
export function KeySettings() {
  const { byok, setByok } = useStore();
  const [serverKey, setServerKey] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const id = useId();

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setServerKey(Boolean(d.serverKey)))
      .catch(() => setServerKey(false));
  }, []);

  const mode = serverKey ? "Groq, via this site's key" : byok ? "Groq, via your key" : "Rules engine only";
  const valid = /^gsk_[A-Za-z0-9]{20,}$/.test(draft.trim());

  return (
    <div className="border-t border-[var(--line)] pt-3">
      <div className="text-[var(--ink-soft)]">Agents run on</div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">{serverKey === null ? "Checking…" : mode}</span>
        {!serverKey && serverKey !== null && (
          <button className="min-h-8 px-1 underline underline-offset-2" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id}>
            {byok ? "Change" : "Add key"}
          </button>
        )}
      </div>
      {open && (
        <form
          id={id}
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) {
              setByok(draft.trim());
              setDraft("");
              setOpen(false);
            }
          }}
        >
          <label className="field-label" htmlFor={`${id}-k`}>Groq API key (stays in this browser)</label>
          <input id={`${id}-k`} className="field field-plain" type="password" autoComplete="off" placeholder="gsk_…" value={draft} onChange={(e) => setDraft(e.target.value)} />
          {draft && !valid && <p className="text-[var(--seal)]">Groq keys start with gsk_ followed by letters and digits.</p>}
          <div className="flex gap-2">
            <button className="btn btn-sm" disabled={!valid}>Use this key</button>
            {byok && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setByok(""); setOpen(false); }}>
                Remove key
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
