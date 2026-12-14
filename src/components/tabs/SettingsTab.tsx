"use client";
import { Download, LogIn, LogOut, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { supabaseEnabled } from "@/lib/supabase/env";
import { loadRemote, saveRemote } from "@/lib/client/sync";
import { DEFAULT_STATE, useStore } from "@/lib/client/store";
import { Notice, Panel } from "../ui";

export function SettingsTab() {
  const { state, set } = useStore();
  const [email, setEmail] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [key, setKey] = useState(state.groqKey);
  const [mode, setMode] = useState<{ mode: string; supabase: boolean } | null>(null);
  useEffect(() => { void browserClient()?.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null)); void fetch("/api/health").then((r) => r.json()).then(setMode).catch(() => null); }, []);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="AI access" aside={mode ? (mode.mode === "live" ? "Server key set: live agents" : "No server key: demo mode") : ""}>
        <p className="mb-3 text-sm text-ink/80">Optional: paste your own free Groq key to use your own limits. It stays in this browser and is sent only with your own requests; it's never saved on the server.</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); set((s) => ({ ...s, groqKey: key.trim() })); setMsg(key.trim() ? "Groq key saved in this browser." : "Groq key removed."); }}>
          <input className="field" type="password" autoComplete="off" placeholder="gsk_…" value={key} onChange={(e) => setKey(e.target.value)} aria-label="Groq API key" />
          <button className="btn btn-primary" type="submit"><Save size={15} />Save key</button>
        </form>
      </Panel>
      <Panel title="Account" aside={supabaseEnabled ? (email ? `Signed in as ${email}` : "Signed out") : "Login is off: Supabase isn't configured"}>
        {supabaseEnabled ? (
          email ? (
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={async () => setMsg((await saveRemote(state)) === "saved" ? "Saved to your account." : "Couldn't save. Try signing in again.")}><Save size={15} />Save to account</button>
              <button className="btn btn-ghost" onClick={async () => { const r = await loadRemote(); if (r) { set((s) => ({ ...s, ...r })); setMsg("Loaded your saved data."); } }}>Load saved data</button>
              <button className="btn btn-ghost" onClick={async () => { await browserClient()?.auth.signOut(); setEmail(null); }}><LogOut size={15} />Sign out</button>
            </div>
          ) : <Link className="btn btn-primary" href="/login"><LogIn size={15} />Sign in</Link>
        ) : <p className="text-sm text-ink/80">Your data is saved in this browser only. Add the Supabase variables (see the deployment guide) to turn on Google and email login and keep your data across devices.</p>}
      </Panel>
      <Panel title="Your data">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => { const b = new Blob([JSON.stringify({ ...state, groqKey: undefined }, null, 2)], { type: "application/json" }); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "moneymentor-data.json"; a.click(); URL.revokeObjectURL(u); }}><Download size={15} />Export as JSON</button>
          <button className="btn btn-ghost text-alert" onClick={() => { if (confirm("Reset everything in this browser to the sample profile?")) { set(() => DEFAULT_STATE); setKey(""); setMsg("Reset to the sample profile."); } }}><Trash2 size={15} />Reset this browser</button>
        </div>
      </Panel>
      {msg && <div className="lg:col-span-2"><Notice>{msg}</Notice></div>}
    </div>
  );
}
