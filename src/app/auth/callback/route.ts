import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase/server";

/** OAuth / magic-link landing. Only redirects within this site. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const target = URL.parse(url.searchParams.get("next") || "/app", url.origin);
  const next = target && target.host === url.host && !target.pathname.startsWith("//") ? `${target.pathname}${target.search}` : "/app";
  const sb = await serverClient();
  if (code && sb) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=callback", url.origin));
}
