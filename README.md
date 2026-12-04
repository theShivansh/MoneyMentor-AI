# MoneyMentor AI · 2027

A personal CFO for Indian households, rebuilt from a Streamlit script into a Next.js app that deploys to Vercel.

You read your month in seven short chapters: income, spending, emergency cushion, goals, compounding, tax, and a plan. Calculators do every piece of maths. A council of Groq agents writes the plan through tool calls to those calculators, and each agent shows the calculation behind its answer.

| The note (hero) | Predict, then reveal | Hold to sign |
|---|---|---|
| ![Hero](docs/screenshots/d-note.png) | ![Compounding](docs/screenshots/flow-compound-revealed.png) | ![Signed promise](docs/screenshots/flow-signed.png) |

## What changed from the Streamlit version

| Area | v1 (Streamlit) | 2027 |
|---|---|---|
| Runtime | Python + Streamlit, one 2,700-line file | Next.js 16 App Router on Vercel, TypeScript |
| AI layer | Raw Groq SDK calls, prompt-only maths | Vercel AI SDK 7 + `@ai-sdk/groq`, real tool calling against deterministic engines |
| Agents | 4 parallel + supervisor on now-retired models (`compound-beta`, `deepseek-r1-distill`, llama-3.3, llama-4-scout) | 4 parallel + CFO on Groq free-tier models only (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`), each with a fallback; web data via gpt-oss `browser_search`; retired IDs blocked |
| Tax | New-regime slabs out of date | FY 2026-27 slabs (unchanged by Budget 2026), 87A rebate to ₹12 L, marginal relief, surcharge, break-even deduction solver |
| Monte Carlo | Unseeded, normal returns | Seeded log-normal, 2,000 runs, yearly fan bands, step-up SIP, inflation toggle |
| Without a key | App stops | Works fully: a rules engine writes the plan and answers common questions |
| Key handling | Pasted into the UI each session | Server env `GROQ_API_KEY`; optional bring-your-own key kept in the browser |
| Tests | None | 41 unit/integration tests (Vitest) + Chrome/Firefox/WebKit walkthroughs across phone, tablet and desktop sizes, with axe |

## The interface

- **Scroll as story.** Seven chapters, each changing the paper tint to a different rupee note (₹500 stone, ₹200 yellow, ₹50 blue…).
- **Guided scrolling.** A security-thread rail shows the chapter you're in, progress within it, which system is working ("Runway calculator", "Tax engine, FY 2026-27") and what the next chapter is about. On phones it becomes a top thread with a now/next strip.
- **WebGL guilloché.** A live rosette like the line-work on banknotes, drawn from your numbers: one lobe per expense line, wave depth from savings rate, ring count from health score, a rough edge if you overspend. It falls back to SVG without WebGL2 and holds still under reduced motion.
- **Intentional friction, used twice.**
  1. *Predict, then reveal.* The 10-year forecast stays sealed until you lock a guess. The verdict compares your guess with the median outcome.
  2. *Hold to sign.* The plan ends with a promise ("I promise to pay myself ₹X every month") signed by pressing and holding for 1.2 s, by mouse, touch or keyboard. The unsigned clause appears in the hero, so the story closes the loop it opened.
- **Receipts.** Each agent's answer expands to show the tool calls and outputs it used.
- **Advisor.** A side sheet chat (AI SDK `useChat`) using the same tools and your profile.
- **Export.** Download the plan as Markdown or print it.

## Run locally

```bash
npm install
cp .env.example .env.local     # optional: add GROQ_API_KEY
npm run dev                    # http://localhost:3000
```

## Test

```bash
npm test                       # 41 Vitest tests: engines, council (mocked Groq), schemas
npm run build && npm start &   # production server on :3000
BASE=http://localhost:3000 npm run e2e   # 27-check Chrome walkthrough + axe (needs Chrome; set CHROME=/path)
```

## Project map

```
app/                 Next.js routes: page, layout, /api/council (NDJSON stream), /api/chat, /api/status
components/          Story, Rail, Guilloche (WebGL), FanChart, HoldToSign, Advisor, chapters/*
lib/engine/          Pure finance engines: tax, sip, montecarlo, budget, goals, snapshot
lib/agents/          Model registry, tools, council orchestration, zod schemas
tests/               Vitest suites
scripts/e2e.mjs      Chrome walkthrough
legacy/streamlit/    The original Streamlit app, kept for reference
```

Deployment: see [DEPLOY.md](DEPLOY.md).

_General information, not SEBI-registered investment advice or tax advice._
