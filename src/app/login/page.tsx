"use client";
import Link from "next/link";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { supabaseEnabled } from "@/lib/supabase/env";

export default function Login() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const sb = browserClient();
  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback?next=/app` : undefined;
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="sys w-full max-w-sm p-6">
        <h1 className="sys-title text-lg">[Sign in]</h1>
        {!supabaseEnabled || !sb ? (
          <>
            <p className="mt-3 text-sm text-ink/80">Login isn't set up on this copy of MoneyMentor yet, so everything you enter is saved in this browser only.</p>
            <Link href="/app" className="btn btn-primary mt-5 w-full justify-center">Continue without an account</Link>
          </>
        ) : (
          <>
            <button className="btn btn-primary mt-5 w-full justify-center" onClick={() => void sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })}>Continue with Google</button>
            <div className="my-4 text-center text-xs text-muted">or get a sign-in link by email</div>
            <form className="space-y-3" onSubmit={async (e) => {
              e.preventDefault();
              const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
              setMsg(error ? error.message : "Check your inbox for the sign-in link.");
            }}>
              <input className="field" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
              <button className="btn btn-ghost w-full justify-center" type="submit">Email me a link</button>
            </form>
            {msg && <p className="mt-3 text-sm text-system">{msg}</p>}
            <Link href="/app" className="mt-5 block text-center text-sm text-muted hover:text-ink">Continue without an account</Link>
          </>
        )}
      </div>
    </main>
  );
}
