export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** False in demo mode: no login, data stays in the browser. */
export const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
