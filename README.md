# MoneyMentor 2.0

AI money planner for Indian households, rebuilt from the Streamlit app (`legacy/`) as a Next.js app that runs entirely on Vercel's free Hobby plan.

- **Plan**: budget, risk, investment and live-market agents run in parallel on Groq; a CFO agent streams a 30/60/90-day plan.
- **Spend** (the CashTwin merge): upload a bank CSV; every line is categorised, recurring payments and unusual spends are found, next month is forecast, and goal odds come from your real surplus.
- **Simulator**, **Tax** (FY 2026-27, old vs new), **Goals**, **Market** (web search), **Chat**, **Settings**.
- Login and saved data with Supabase (optional). Without Supabase or a Groq key the app still runs in **demo mode**.

## Deploy

Step-by-step guide (Groq key, Supabase, Vercel import, free-tier limits): https://claude.ai/artifact/Bc8D86gu3wvCQeJr6BEje3. Short version: push this folder to GitHub, import it on vercel.com/new, set the variables from `.env.example`, deploy, then open `/api/health?ping=1`.

## Run locally

```bash
npm install
cp .env.example .env.local   # add GROQ_API_KEY for live AI; leave empty for demo mode
npm run dev                  # http://localhost:3000
npm test                     # 92 tests: engine parity with the Python app, FY 2026-27 tax, Spend ML
npm run bench:spend          # times the Spend ML on your machine
```

## Models (Groq, checked 12 Dec 2026)

| Agent | Primary | Fallback |
|---|---|---|
| Budget analyst | `openai/gpt-oss-20b` | `openai/gpt-oss-120b` |
| Risk specialist | `openai/gpt-oss-20b` | `openai/gpt-oss-120b` |
| Investment educator | `openai/gpt-oss-120b` | `qwen/qwen3.8-27b` (preview) |
| Market researcher | `openai/gpt-oss-20b` + browser search | `openai/gpt-oss-120b` + browser search |
| CFO supervisor (streamed) | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Chat (streamed) | `openai/gpt-oss-20b` | `qwen/qwen3.8-27b` (preview) |

The old app called `deepseek-r1-distill-llama-70b`, `qwen/qwen3.6-27b` and `compound-beta`, which Groq has shut down. `GET /api/health?ping=1` sends a one-line prompt to every model above so the next shutdown shows up before users hit it.

## How it's laid out

```
src/app/            pages (/, /app, /login) and API routes
  api/analyze       4 agents in parallel, then the streamed plan (NDJSON)
  api/chat          streamed chat
  api/market        browser-search research, cached 12 h
  api/spend         Spend ML on a Node function (same code also runs in the browser)
  api/health        config status, optional model ping
src/lib/engines     finance maths ported from finance_groq.py (tested against recorded Python outputs)
src/lib/spend       statement parser, categoriser (rules + Naive Bayes), forecasts, recurring, anomalies, goal odds
src/lib/agents      models, prompts, demo answers, Groq runner
src/lib/supabase    browser/server clients; src/proxy.ts refreshes the session
supabase/migrations 0001_init.sql (tables + row-level security + daily AI cap)
legacy/             the Streamlit app with the Phase 0 model fix (+ original and patch)
tests/              vitest suites and the recorded Python fixtures
```

## Honest notes

- The finance engines match the Python app on 30 profiles, 180 SIP cases and 36 tax cases (recorded by `scripts/record_fixtures.py`). Monte Carlo is checked statistically because the two random generators differ.
- Tax uses FY 2026-27 slabs. The old app used pre-2025 slabs; `taxLegacy.ts` keeps the old maths only to prove the port.
- CashTwin's own code wasn't available, so the Spend tab was built from the plan. The categoriser scored 19/20 on a small held-out list written for the tests; that is a sanity check, not a real-world accuracy figure.
- Live Groq and Supabase calls were not run while building (no keys). Everything AI-facing was checked in demo mode only.
- Not SEBI-registered advice. AI answers can be wrong.
