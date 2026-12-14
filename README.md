<div align="center">

# MoneyMentor

**A personal CFO for Indian households.**
Read your salary in seven short chapters, get a 90-day plan from an AI council that shows its working, then sign a promise to pay yourself first.

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-7-000?logo=vercel)](https://ai-sdk.dev)
[![Groq](https://img.shields.io/badge/Groq-free_tier_models-f55036)](https://console.groq.com/docs/models)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FtheShivansh%2FMoneyMentor-AI&env=GROQ_API_KEY&envDescription=Optional.%20Without%20it%20the%20rules%20engine%20writes%20the%20plan.&envLink=https%3A%2F%2Fconsole.groq.com%2Fkeys)

![MoneyMentor: the opening chapter, with the income field, the unsigned promise and the guilloché rosette drawn from your numbers](docs/screenshots/01-hero.png)

</div>

## Contents

- [Why MoneyMentor](#why-moneymentor)
- [The seven chapters](#the-seven-chapters)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Design notes](#design-notes)
- [Branches](#branches)

## Why MoneyMentor

Most money apps either show a dashboard you glance at and forget, or wrap a chatbot around guesses. MoneyMentor does neither.

- **Every number is calculated, never generated.** Tax, SIP growth, Monte Carlo, runway and goal funding run in tested TypeScript engines. The AI agents can only quote what those engines return, and each answer has a "show the calculation" receipt.
- **It explains, then asks you to commit.** You scroll through your own month one concept at a time. The 10-year forecast stays sealed until you guess it. The plan ends with a promise you sign by pressing and holding.
- **It works without an API key.** With no Groq key the rules engine writes every part of the plan and the advisor still answers tax, emergency-fund and SIP questions.
- **Your data stays in your browser.** Numbers live in local storage and go to the server only when you run the council or ask a question.

## The seven chapters

| # | Chapter | What you do | What runs |
|---|---|---|---|
| 0 | Your note | Enter take-home pay; see an unsigned promise | Rosette drawn from your numbers |
| 1 | What comes in | Gross salary and age; "of every ₹100, you keep ₹X" | Income model |
| 2 | Where it goes | Edit expenses as needs or wants; try trimming one | Budget engine, 50/30/20 |
| 3 | How long you'd last | Enter savings; see the month your money would run out | Runway calculator |
| 4 | What you're saving for | Price goals in future rupees; reorder priorities | Goal funder, 5% inflation |
| 5 | What time does | Guess your 10-year corpus, then see 2,000 simulated markets | Seeded Monte Carlo |
| 6 | What the state takes | New vs old regime for FY 2026-27, with break-even deductions | Tax engine |
| 7 | The plan | Convene the council, read the receipts, sign the promise | Agent council on Groq |

<table>
  <tr>
    <td><img src="docs/screenshots/02-spending.png" alt="Chapter 2: expense strip with needs, wants and kept, and editable expense rows"></td>
    <td><img src="docs/screenshots/04-forecast.png" alt="Chapter 5: your guess compared with the Monte Carlo fan chart"></td>
  </tr>
  <tr>
    <td align="center">Where it goes</td>
    <td align="center">Predict, then reveal</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-tax.png" alt="Chapter 6: new and old regime tax compared for FY 2026-27"></td>
    <td><img src="docs/screenshots/06-council.png" alt="Chapter 7: agent council results with an expanded calculation receipt"></td>
  </tr>
  <tr>
    <td align="center">FY 2026-27 tax</td>
    <td align="center">Council with receipts</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-signed.png" alt="The signed promise with its seal"></td>
    <td><img src="docs/screenshots/08-advisor.png" alt="The advisor side sheet answering a tax question"></td>
  </tr>
  <tr>
    <td align="center">Hold to sign</td>
    <td align="center">Ask MoneyMentor</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/09-mobile-hero.png" width="260" alt="Opening chapter on a phone">
  &nbsp;&nbsp;
  <img src="docs/screenshots/10-mobile-spending.png" width="260" alt="Spending chapter on a phone">
</p>

## How it works

```mermaid
flowchart TB
    P["Your profile<br/><sub>browser storage</sub>"] --> API["/api/council<br/><sub>streams progress as NDJSON</sub>"]
    API --> S
    subgraph S ["Specialists, in parallel"]
        direction LR
        B["Budget analyst<br/><sub>gpt-oss-120b</sub>"]
        R["Risk assessor<br/><sub>gpt-oss-20b</sub>"]
        I["Investment advisor<br/><sub>gpt-oss-120b</sub>"]
        M["Market researcher<br/><sub>gpt-oss-20b + browser search</sub>"]
    end
    S -- "tool calls" --> E[("Finance engines<br/><sub>tax, SIP, Monte Carlo, budget, cushion, goals</sub>")]
    E -- "exact figures" --> S
    S --> C["CFO<br/><sub>qwen3.8-27b, waits for all four</sub>"]
    C --> PL["90-day plan<br/><sub>validated against a zod schema</sub>"]
    F["Rules engine<br/><sub>no key, models busy, or invalid plan</sub>"] -. fallback .-> PL
```

1. **Engines** (`lib/engine/`) are pure, framework-free TypeScript: FY 2026-27 income tax for both regimes (₹75,000 standard deduction, 87A rebate up to ₹12 lakh taxable, marginal relief, surcharge, cess, break-even deduction solver), SIP and step-up SIP, a seeded log-normal Monte Carlo with yearly bands, budget, runway, health score and goal funding.
2. **Tools** (`lib/agents/tools.ts`) expose seven engine functions to the models through the Vercel AI SDK: `readBudget`, `readCushion`, `compareTaxRegimes`, `projectSip`, `simulateMarkets`, `planGoals`, `requiredSip`.
3. **The council** (`lib/agents/council.ts`) runs four specialists in parallel, then a CFO that must return plan JSON matching a zod schema. Progress streams to the browser as newline-delimited JSON, so each agent's seal lights up as it finishes.
4. **Fallbacks** are layered. Each role has a second free-tier model for rate limits or retired models. If both fail, that part is written by the rules engine, and the UI says so.

### Models

Only Groq's free-tier models are used, and IDs Groq has retired are blocked even if set by environment variable.

| Role | Primary | Fallback |
|---|---|---|
| Budget analyst | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Risk assessor | `openai/gpt-oss-20b` | `openai/gpt-oss-120b` |
| Investment advisor | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Market researcher | `openai/gpt-oss-20b` with `browser_search` | `openai/gpt-oss-120b` |
| CFO | `qwen/qwen3.8-27b` | `openai/gpt-oss-120b` |
| Advisor chat | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |

Load is spread across all three models and reasoning effort is kept low so a council run fits the free plan's per-model limit of about 8K tokens a minute.

### Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| AI | Vercel AI SDK 7, `@ai-sdk/groq`, zod 4 |
| Styling | Tailwind CSS 4, self-hosted Anybody Variable and Atkinson Hyperlegible Next |
| Graphics | Hand-written WebGL2 shader with an SVG fallback |
| Motion | Motion (`motion/react`) for state changes only |
| Testing | Vitest, Playwright with Chrome, axe-core |
| Hosting | Vercel Functions (Node.js runtime) |

## Getting started

**Requirements:** Node.js 20.9 or newer.

```bash
git clone https://github.com/theShivansh/MoneyMentor-AI.git
cd MoneyMentor-AI
npm install
cp .env.example .env.local   # optional: add GROQ_API_KEY
npm run dev                  # http://localhost:3000
```

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | No | Live agents and chat. Get one at [console.groq.com/keys](https://console.groq.com/keys). Without it, the rules engine answers. |
| `MM_MODEL_BUDGET`, `MM_MODEL_RISK`, `MM_MODEL_INVEST`, `MM_MODEL_MARKET`, `MM_MODEL_CFO`, `MM_MODEL_CHAT` | No | Swap a role's primary model. Retired IDs are ignored. |

Visitors can also paste their own Groq key in the side rail. It stays in their browser and is used only when the server has no key.

## Testing

```bash
npm test                                        # unit and integration (Vitest)
npm run build && npm start                      # production server on :3000
BASE=http://localhost:3000 npm run e2e          # Chrome walkthrough + axe
BASE=http://localhost:3000 node scripts/compat.mjs   # device matrix
```

| Suite | Result | Covers |
|---|---|---|
| Unit and integration | 41 passing | Tax against worked examples (₹12.75 L gross pays zero; marginal relief at ₹12.1 L taxable), SIP maths, Monte Carlo reproducibility, budget and goals, council with mocked Groq, model fallback, retired-model blocking |
| End-to-end | 27 checks | Every chapter, the guess gate, council receipts, hold-to-sign, plan download, persistence, advisor, API validation |
| Accessibility | 0 serious axe issues | WCAG 2.1 AA rules |
| Device matrix | 20 runs | Ten viewports from 360 px phones to 2560 px screens, with WebGL on and off: no horizontal scroll, 24 px tap targets, readable text |

The e2e and device scripts expect Chrome at `/usr/bin/google-chrome`; set `CHROME=/path/to/chrome` elsewhere.

## Deployment

Use the **Deploy with Vercel** button above, or import the repository at [vercel.com/new](https://vercel.com/new). Next.js is detected automatically; add `GROQ_API_KEY` and deploy. [DEPLOY.md](DEPLOY.md) covers model overrides, function limits, post-deploy checks and rate limiting before a public launch.

## Project structure

```
app/
  api/council/route.ts   council run, streamed as NDJSON
  api/chat/route.ts      advisor chat (AI SDK UI stream)
  api/status/route.ts    reports whether a server key exists
  layout.tsx, page.tsx, globals.css
components/
  Story.tsx              page shell: rail, chapters, sticky rosette
  Rail.tsx               guided-scroll rail and mobile now/next strip
  Guilloche.tsx          WebGL2 rosette + SVG fallback
  FanChart.tsx           Monte Carlo fan chart
  HoldToSign.tsx         press-and-hold signature
  Advisor.tsx            chat side sheet
  chapters/              one file per chapter
lib/
  engine/                tax, sip, montecarlo, budget, goals, snapshot
  agents/                models, tools, council, schemas
  store.tsx              client state persisted to localStorage
tests/                   Vitest suites
scripts/                 e2e.mjs, compat.mjs, shots.mjs
legacy/streamlit/        the original Streamlit app, for reference
```

## Design notes

The interface is printed like a rupee note. Paper is the lavender of the ₹100 note and ink is intaglio indigo. Each chapter tints the paper toward another denomination: ₹500 stone, ₹200 yellow, ₹50 blue, ₹10 chocolate. The rosette on the right is a guilloché, the fine line-work printed on currency. It has one lobe per expense line, its waves deepen with your savings rate, and its ring count follows your health score. Overspending roughens its edge.

Three interaction rules shape the page:

- **Scroll as story.** Each chapter introduces one idea, in the order you need it.
- **Guided scrolling.** The rail always shows the current chapter, progress through it, the system doing the work and what comes next.
- **Intentional friction, twice.** The forecast is sealed until you commit a guess. The plan is signed by holding, not clicking.

Accessibility: every input is labelled, hold-to-sign works with a held Space or Enter key, agent progress is announced through `aria-live`, tone is shown by shape as well as colour, and reduced-motion preferences are respected.

Browser support follows Next.js 16 and Tailwind CSS 4: Chrome and Edge 111+, Firefox 128+, Safari 16.4+.

## Branches

| Branch | Contents |
|---|---|
| `main` | This app |
| `moneymentor-2.0` | Alternative Next.js build with Spend (bank CSV analysis), Simulator, Market tabs and optional Supabase login |
| `legacy-streamlit` | The original Streamlit app |

## Disclaimer

MoneyMentor gives general information about personal finance in India. It is not SEBI-registered investment advice or tax advice. Confirm tax decisions with a chartered accountant before filing.

---

Built by [Shivansh](https://github.com/theShivansh).
