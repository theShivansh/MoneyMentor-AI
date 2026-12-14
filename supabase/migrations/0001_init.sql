-- MoneyMentor 2.0 schema. Run once in the Supabase SQL editor (or `supabase db push`).
-- Every table is private to its owner through row-level security.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  monthly_income numeric not null default 0,
  expenses jsonb not null default '{}'::jsonb,
  savings numeric not null default 0,
  risk text not null default 'Moderate',
  age int,
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text,
  target numeric not null,
  current numeric not null default 0,
  months int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  inputs jsonb not null,
  agents jsonb not null,
  plan text,
  models jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  txn_date date not null,
  description text not null,
  amount numeric not null,
  category text,
  source text,
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_date on public.transactions(user_id, txn_date);

create table if not exists public.category_rules (
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant text not null,
  category text not null,
  primary key (user_id, merchant)
);

-- Daily AI usage counter, so one account can't use up the shared Groq key.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  runs int not null default 0,
  primary key (user_id, day)
);

-- Market research cache, one row per user and topic. Kept per user so no one can plant text
-- that other people would see (the server only ever writes with the signed-in user's session).
create table if not exists public.market_cache (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic text not null,
  body text not null,
  sources jsonb,
  fetched_at timestamptz not null default now(),
  primary key (user_id, topic)
);

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.analysis_runs enable row level security;
alter table public.transactions enable row level security;
alter table public.category_rules enable row level security;
alter table public.ai_usage enable row level security;
alter table public.market_cache enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own goals" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own runs" on public.analysis_runs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own txns" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rules" on public.category_rules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own usage read" on public.ai_usage for select using (auth.uid() = user_id);
create policy "own market cache" on public.market_cache for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Atomic increment; returns the new count. current_date is UTC on Supabase, so the cap resets at 00:00 UTC (05:30 IST).
-- security definer so users can't write ai_usage directly.
create or replace function public.bump_ai_usage() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.ai_usage(user_id, day, runs) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set runs = public.ai_usage.runs + 1
  returning runs into n;
  return n;
end $$;
revoke all on function public.bump_ai_usage() from public;
grant execute on function public.bump_ai_usage() to authenticated;
