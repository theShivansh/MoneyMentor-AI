<div align="center">

# MoneyMentor

### Delightful. Beautiful. Production-ready.

**Your salary, read line by line.** Seven short chapters turn an Indian salary into something you can read. Calculators do the maths, AI agents write a 90-day plan and show their working, and you sign a promise to pay yourself first.

[![Live demo](https://img.shields.io/badge/Live_demo-moneymentor--ochre.vercel.app-221a4a?style=for-the-badge)](https://moneymentor-ochre.vercel.app)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FtheShivansh%2FMoneyMentor-AI&env=GROQ_API_KEY&envDescription=Optional.%20Without%20it%20the%20rules%20engine%20writes%20the%20plan.&envLink=https%3A%2F%2Fconsole.groq.com%2Fkeys)

[![Stars](https://img.shields.io/github/stars/theShivansh/MoneyMentor-AI?style=flat&color=221a4a)](https://github.com/theShivansh/MoneyMentor-AI/stargazers)
[![Forks](https://img.shields.io/github/forks/theShivansh/MoneyMentor-AI?style=flat&color=221a4a)](https://github.com/theShivansh/MoneyMentor-AI/network/members)
[![Last commit](https://img.shields.io/github/last-commit/theShivansh/MoneyMentor-AI?color=08806f)](https://github.com/theShivansh/MoneyMentor-AI/commits/main)
[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)](https://nextjs.org)
[![AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-7-000?logo=vercel)](https://ai-sdk.dev)
[![Groq](https://img.shields.io/badge/Groq-free--tier_models-f55036)](https://console.groq.com/docs/models)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

![MoneyMentor opening chapter: the headline, the income field and the guilloché rosette drawn from your numbers](docs/screenshots/01-hero.png)

</div>

## Contents

- [Why this MVP slaps](#why-this-mvp-slaps)
- [Screens](#screens)
- [UI/UX style guide, 2026 edition](#uiux-style-guide-2026-edition)
- [Features](#features)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [License and disclaimer](#license-and-disclaimer)

## Why this MVP slaps

Most money apps give you a dashboard you glance at and forget, or a chatbot that guesses. MoneyMentor works differently:

- **Every number is calculated, never generated.** Tax, SIP growth, Monte Carlo, runway and goal funding run in tested TypeScript engines. The agents can only quote what the engines return.
- **It teaches, then asks you to commit.** One idea per chapter. The 10-year forecast stays sealed until you guess. The plan ends with a promise you press and hold to sign.
- **It works with no API key.** Without a Groq key, a rules engine writes the plan and the advisor still answers.
- **Your data stays in your browser.** Nothing reaches the server until you run the council or ask a question.

<table>
  <tr>
    <td width="50%"><img src="docs/gifs/01-first-screen.gif" alt="Typing a take-home salary; the rosette and the next chapter update instantly"></td>
    <td width="50%"><img src="docs/gifs/02-spending-edit.gif" alt="Adding a Food delivery expense; needs, wants and kept recompute as you type"></td>
  </tr>
  <tr>
    <td align="center"><b>Type one number, get the whole picture.</b><br>Your salary redraws the rosette and fills in what you keep of every ₹100.</td>
    <td align="center"><b>Edit a line, watch the month rebalance.</b><br>Needs, wants and savings recompute on every keystroke.</td>
  </tr>
  <tr>
    <td><img src="docs/gifs/03-guess-then-reveal.gif" alt="Moving the guess slider, locking the guess, then the Monte Carlo fan chart appears with a verdict"></td>
    <td><img src="docs/gifs/04-agent-council.gif" alt="Five agent cards report progress one by one, then the 90-day plan appears"></td>
  </tr>
  <tr>
    <td align="center"><b>Guess first, then see 2,000 futures.</b><br>The forecast unlocks only after you commit, so the gap actually lands.</td>
    <td align="center"><b>Five agents, live progress, zero blank screens.</b><br>Each card reports as it finishes, and the plan streams in last.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/gifs/06-sign-the-promise.gif" alt="Holding the Sign button fills a ring, the seal lands, then the plan downloads"></td>
    <td align="center"><img src="docs/gifs/05-mobile.gif" width="300" alt="Scrolling chapters on a phone while the top strip shows the current and next chapter"></td>
  </tr>
  <tr>
    <td align="center"><b>Hold to sign. A tap is not a promise.</b><br>The seal lands, the plan downloads, and the hero remembers it on reload.</td>
    <td align="center"><b>Built for the phone in your pocket.</b><br>A now-and-next strip keeps you oriented on small screens.</td>
  </tr>
</table>

<sub>Recorded from the production build in Chrome. The council runs keyless here, so the rules engine writes the plan; with a Groq key the same cards fill with model output.</sub>

## Screens

### Desktop

<table>
  <tr>
    <td><img src="docs/screenshots/02-spending.png" alt="Where it goes: needs, wants and kept strip with editable expense rows"></td>
    <td><img src="docs/screenshots/04-forecast.png" alt="What time does: your guess against the Monte Carlo fan chart"></td>
  </tr>
  <tr><td align="center">Desktop · Where it goes</td><td align="center">Desktop · Predict, then reveal</td></tr>
  <tr>
    <td><img src="docs/screenshots/05-tax.png" alt="What the state takes: new and old regime compared for FY 2026-27"></td>
    <td><img src="docs/screenshots/06-council.png" alt="The plan: agent council with an expanded calculation receipt"></td>
  </tr>
  <tr><td align="center">Desktop · FY 2026-27 tax</td><td align="center">Desktop · Council with receipts</td></tr>
  <tr>
    <td><img src="docs/screenshots/07-signed.png" alt="The signed promise with its seal"></td>
    <td><img src="docs/screenshots/08-advisor.png" alt="The advisor side sheet answering a tax question"></td>
  </tr>
  <tr><td align="center">Desktop · Signed</td><td align="center">Desktop · Ask MoneyMentor</td></tr>
</table>

### Mobile and print

<p align="center">
  <img src="docs/screenshots/09-mobile-hero.png" width="250" alt="Opening chapter on a phone">
  &nbsp;
  <img src="docs/screenshots/10-mobile-spending.png" width="250" alt="Spending chapter on a phone">
  &nbsp;
  <img src="docs/design/print-view.png" width="420" alt="The plan in print view: white paper, no chrome">
</p>
<p align="center"><sub>Mobile · Opening &nbsp;·&nbsp; Mobile · Where it goes &nbsp;·&nbsp; Print · Your 90 days</sub></p>

### Design system

![Design tokens: core palette, eight chapter washes named after rupee notes, fluid type scale, faces, spacing and tone marks](docs/design/design-tokens.png)

![Components in every state, captured from the running app: primary button disabled, default, hover and keyboard focus; fields; toggles; slider; hold to sign idle, holding and signed; rail; agent card; mobile strip](docs/design/component-states.png)

### User flow

```mermaid
flowchart LR
    A["Enter take-home pay"] --> B["What comes in<br/><sub>keep ₹X of every ₹100</sub>"]
    B --> C["Where it goes<br/><sub>edit needs and wants</sub>"]
    C --> D["How long you'd last<br/><sub>runway in months</sub>"]
    D --> E["What you're saving for<br/><sub>goals in future rupees</sub>"]
    E --> F{"Guess your<br/>10-year corpus"}
    F -->|locked| G["2,000 simulated markets"]
    G --> H["What the state takes<br/><sub>new vs old regime</sub>"]
    H --> I["Convene the council"]
    I --> J{"Hold to sign"}
    J --> K["Download or print the plan"]
```

## UI/UX style guide, 2026 edition

The interface is printed like a rupee note. Paper is the lavender of the ₹100 note, ink is intaglio indigo, and each chapter tints the paper toward another denomination, so colour tells you where you are. The rosette is a guilloché, the fine line-work printed on currency: one lobe per expense line, waves that deepen with your savings rate, rings that follow your health score.

<details>
<summary><b>Colour palette</b></summary>

| Token | Hex | Tailwind / CSS | Use |
|---|---|---|---|
| Paper | `#e8e5f1` | `bg-paper` · `--paper` | Page ground |
| Paper deep | `#dcd7ea` | `--paper-deep` | Pressed surfaces |
| Ink | `#221a4a` | `text-ink` · `bg-ink` | Text, primary button |
| Ink soft | `#57517e` | `text-ink-soft` | Secondary text, ledes |
| Ink faint | `#8f8aac` | `--ink-faint` | Rules, hints |
| Thread | `#08806f` | `text-thread` · `bg-thread` | Focus ring, good tone, money kept |
| Seal | `#b4301b` | `text-seal` | Act-now tone, overspend |
| Marigold | `#8a5f00` | `text-marigold` | Watch tone on text (4.5:1 on paper) |
| Marigold bright | `#e0a100` | `--marigold-bright` | Watch ring, 50% and 80% ticks |
| Line | `rgb(34 26 74 / 0.16)` | `--line` | Hairlines and card borders |

Chapter washes: `#e8e5f1` ₹100 lavender, `#e2e3d6` ₹500 stone, `#efe5c0` ₹200 yellow, `#e4e0f0` ₹100 lavender, `#e2e8da` ₹20 green-yellow, `#d8e6ee` ₹50 blue, `#e8dcd1` ₹10 chocolate, `#eedbe5` ₹2000 magenta. The page cross-fades between them over 900 ms as you scroll.

```css
/* app/globals.css */
:root {
  --paper: #e8e5f1;  --ink: #221a4a;  --thread: #08806f;  --seal: #b4301b;
  --wash: var(--paper);              /* Story.tsx sets this per chapter on scroll */
}
html { background: var(--wash); transition: background-color 900ms ease; }
```

</details>

<details>
<summary><b>Typography</b></summary>

| Role | Face | Size token | Weight | Line height |
|---|---|---|---|---|
| Hero | Anybody Variable, width 78% | `--step-4` · clamp(3rem → 6.4rem) | 760 | 0.94 |
| Chapter title | Anybody Variable | `--step-3` · clamp(2.2rem → 3.6rem) | 760 | 0.94 |
| Money figure | Anybody Variable, tabular | `--step-2` · clamp(1.6rem → 2.2rem) | 650 | 1 |
| Lede | Atkinson Hyperlegible Next | `--step-1` · clamp(1.25rem → 1.5rem) | 400 | 1.45 |
| Body | Atkinson Hyperlegible Next | `--step-0` · clamp(1rem → 1.1rem) | 400 | 1.6 |
| Label, caption | Atkinson Hyperlegible Next | `--step--1` · clamp(0.84rem → 0.9rem) | 400 / 700 | 1.4 |

Both faces are self-hosted through Fontsource, so there are no third-party font requests. Money figures stretch wider as the amount grows (`font-stretch` animates over 500 ms). Body copy is capped at 62 characters a line.

</details>

<details>
<summary><b>Spacing, grid and breakpoints</b></summary>

- **Spacing:** Tailwind's 4 px scale. Chapters use `pb-16 pt-24` (64 / 96 px), cards `p-5`, stacked fields `gap-6`.
- **Grid:** content column up to 1400 px. From `xl` (1280 px) the rosette gets its own sticky column, `minmax(340px, 34vw)`.
- **Breakpoints, mobile first:** base (phones) shows a fixed now/next strip; `sm` 640 px widens gutters; `lg` 1024 px brings in the 248 px chapter rail; `xl` 1280 px adds the rosette column. Below `xl` the rosette becomes a faint watermark.
- **Radius:** 999 px for buttons and chips, 18 px for sheets, 4 px for focus rings.

</details>

<details>
<summary><b>Component library</b></summary>

| Component | Class or file | States |
|---|---|---|
| Primary button | `.btn` | default, hover `#31276a`, active `scale(0.98)`, disabled 45%, focus ring |
| Ghost button | `.btn .btn-ghost` | transparent, hover 6% ink |
| Small button | `.btn-sm` | for inline actions |
| Money field | `.field` + `MoneyInput` | underline 1.5 px ink; focus turns it thread green with a 2 px shadow |
| Plain field | `.field .field-plain` | body font for names and labels |
| Chip | `.chip` | pill, 35% white, hairline |
| Sheet | `.sheet` | 42% white, 18 px radius, 6 px backdrop blur |
| Tone mark | `.tone-good` `.tone-watch` `.tone-bad` `.tone-info` | dot, ring, diamond, outline: shape carries meaning |
| Engraved rule | `.engraved` | double 1 px line, like a note border |
| Hold to sign | `components/HoldToSign.tsx` | idle, filling ring (1.2 s), signed seal, withdraw |
| Fan chart | `components/FanChart.tsx` | P10–P90 hatched band, median line, your guess marked |
| Rail | `components/Rail.tsx` | current chapter, system at work, up next, progress |
| Advisor sheet | `components/Advisor.tsx` | slides in, Escape closes, suggested questions |

```tsx
import { MoneyInput, ToneMark } from "@/components/ui";

<MoneyInput id="income" label="Take-home per month" value={income} onChange={setIncome} />
<button className="btn" disabled={!guessed}>Lock my guess and show the forecast</button>
<p><ToneMark tone="watch" /> Your cushion lasts 2.5 months</p>
```

</details>

<details>
<summary><b>Motion</b></summary>

Motion answers a person's action or marks a change of place; nothing moves for decoration.

| Moment | Implementation | Timing |
|---|---|---|
| Chapter wash cross-fade | CSS `background-color` on `html` | 900 ms ease |
| Button press | CSS `transform: scale(0.98)` | 160 ms ease |
| Money figure widening | CSS `font-stretch` | 500 ms `cubic-bezier(.2,.8,.2,1)` |
| Forecast and plan reveal | Motion `motion.div`, fade and rise 24–30 px | 600–700 ms, same curve |
| Advisor sheet | Motion spring | stiffness 320, damping 34 |
| Rosette | WebGL2 fragment shader, SVG fallback | continuous, pauses off-screen |

With `prefers-reduced-motion`, every transition drops to 1 ms and smooth scrolling is turned off.

</details>

<details>
<summary><b>Accessibility</b></summary>

- Tested with axe-core against WCAG 2.1 A and AA rules on every run: 0 serious or critical issues.
- Every control is at least 24 × 24 px (WCAG 2.2 target size, checked across ten viewports).
- Visible focus everywhere: 2 px thread-green ring, 3 px offset.
- Hold to sign works with a held Space or Enter key, not only a pointer.
- Agent progress and rail changes are announced through `aria-live="polite"`.
- Tone uses shape as well as colour, so it survives greyscale printing and colour blindness.
- Body face is Atkinson Hyperlegible, designed for low-vision readers.

</details>

<details>
<summary><b>Themes</b></summary>

MoneyMentor ships one deliberate light theme, the paper-and-ink print, plus a print stylesheet that drops the chrome and prints the plan on white. There is no dark mode yet; it is on the [roadmap](#roadmap).

</details>

## Features

- [x] ⭐ Seven-chapter scroll story with a guided rail (chapter, progress, system at work, up next)
- [x] ⭐ FY 2026-27 income tax, new vs old regime, with the break-even deduction
- [x] ⭐ Agent council: four specialists in parallel plus a CFO, with calculation receipts
- [x] ⭐ Works with no API key: rules engine fallback for every part of the plan
- [x] ⭐ Data kept in the browser; clear it with one link
- [x] Budget engine with needs, wants and kept against 50/30/20
- [x] Emergency runway in months, drawn as blocks
- [x] Goals priced in future rupees at 5% inflation, funded in order
- [x] Seeded Monte Carlo (2,000 runs) behind a guess-first gate
- [x] Hold-to-sign promise, plan download (Markdown) and print view
- [x] Advisor chat with suggested questions
- [x] Bring your own Groq key from the rail when the server has none
- [x] Live market context through Groq browser search (with a key)
- [x] Mobile now/next strip, 360 px and up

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

1. **Engines** (`lib/engine/`) are pure TypeScript: FY 2026-27 tax for both regimes (₹75,000 standard deduction, 87A rebate up to ₹12 lakh taxable, marginal relief, surcharge, cess), SIP and step-up SIP, a seeded log-normal Monte Carlo, budget, runway, health score and goal funding.
2. **Tools** (`lib/agents/tools.ts`) expose seven engine functions to the models through the Vercel AI SDK: `readBudget`, `readCushion`, `compareTaxRegimes`, `projectSip`, `simulateMarkets`, `planGoals`, `requiredSip`.
3. **The council** (`lib/agents/council.ts`) runs four specialists in parallel, then a CFO that must return plan JSON matching a zod schema. Progress streams as newline-delimited JSON, so each agent's card lights up as it finishes.
4. **Fallbacks** are layered: a second free-tier model per role, then the rules engine. The UI always says which one wrote each part.

### Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 7 (strict) |
| AI | Vercel AI SDK 7, `@ai-sdk/groq`, zod 4 |
| Models | Groq free tier only: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` |
| Styling | Tailwind CSS 4, self-hosted Anybody Variable and Atkinson Hyperlegible Next |
| Graphics and motion | Hand-written WebGL2 shader with SVG fallback; Motion for state changes |
| Database | None. State lives in `localStorage`; the server is stateless |
| Testing | Vitest, Playwright (Chrome), axe-core |
| Deployment | Vercel Functions, Node.js runtime |

<details>
<summary><b>Model routing</b></summary>

| Role | Primary | Fallback |
|---|---|---|
| Budget analyst | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Risk assessor | `openai/gpt-oss-20b` | `openai/gpt-oss-120b` |
| Investment advisor | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Market researcher | `openai/gpt-oss-20b` + `browser_search` | `openai/gpt-oss-120b` |
| CFO | `qwen/qwen3.8-27b` | `openai/gpt-oss-120b` |
| Advisor chat | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |

Retired Groq IDs are blocked even if set by environment variable. Load is spread across three models and reasoning effort is kept low, so one council run fits the free plan's limit of about 8K tokens a minute per model.

</details>

## Quick start

```bash
git clone https://github.com/theShivansh/MoneyMentor-AI.git && cd MoneyMentor-AI && npm install && npm run dev
```

Open http://localhost:3000. It runs fully without a key.

### API keys and config

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | No | Live agents and chat. Free at [console.groq.com/keys](https://console.groq.com/keys). Server-side only, never sent to the browser. |
| `MM_MODEL_BUDGET` `MM_MODEL_RISK` `MM_MODEL_INVEST` `MM_MODEL_MARKET` `MM_MODEL_CFO` `MM_MODEL_CHAT` | No | Swap a role's primary model. Retired IDs are ignored. |

Visitors can paste their own Groq key in the rail. It stays in their browser and is used only when the server has none.

Requires Node.js 20.9 or newer (Vercel builds on Node 26).

## Testing

```bash
npm test                                            # unit and integration
npm run build && npm start                          # production server on :3000
BASE=http://localhost:3000 npm run e2e              # Chrome walkthrough + axe
BASE=http://localhost:3000 node scripts/compat.mjs  # device matrix
```

| Suite | Result | Covers |
|---|---|---|
| Unit and integration | 41 passing | Tax against worked examples (₹12.75 L gross pays zero; marginal relief at ₹12.1 L taxable), SIP maths, Monte Carlo reproducibility, budget, goals, council with mocked Groq, model fallback, retired-model blocking |
| End-to-end | 27 checks | Every chapter, the guess gate, council receipts, hold to sign, plan download, persistence, advisor, API validation |
| Accessibility | 0 serious axe issues | WCAG 2.1 AA rules |
| Device matrix | 20 runs | Ten viewports from 360 px to 2560 px, WebGL on and off: no sideways scroll, 24 px targets, readable text |

The browser scripts expect Chrome at `/usr/bin/google-chrome`; set `CHROME=/path/to/chrome` elsewhere.

## Deployment

Click **Deploy with Vercel** above, or import the repo at [vercel.com/new](https://vercel.com/new). Next.js is detected automatically. Add `GROQ_API_KEY` for Production and Preview, then deploy. Check `/api/status`: `"serverKey": true` means the agents are live. [DEPLOY.md](DEPLOY.md) covers model overrides, function limits and rate limiting.

<details>
<summary><b>Project structure</b></summary>

```
app/
  api/council/route.ts   council run, streamed as NDJSON
  api/chat/route.ts      advisor chat (AI SDK UI stream)
  api/status/route.ts    reports whether a server key exists
components/
  Story.tsx  Rail.tsx  Guilloche.tsx  FanChart.tsx  HoldToSign.tsx  Advisor.tsx
  chapters/              one file per chapter
lib/
  engine/                tax, sip, montecarlo, budget, goals, snapshot
  agents/                models, tools, council, schemas
  store.tsx              client state in localStorage
tests/                   Vitest suites
scripts/                 e2e.mjs, compat.mjs, shots.mjs
docs/                    gifs, screenshots, design sheets
legacy/streamlit/        the original Streamlit app
```

</details>

## Contributing

1. Fork the repo and create a branch: `git checkout -b feat/short-name`.
2. Keep maths in `lib/engine/` and cover it with a Vitest case that uses a worked example.
3. Run `npm run lint && npm test`, then the e2e script against `npm start`.
4. For UI changes, attach before and after screenshots at 390 px and 1440 px.
5. Open a pull request that says what changed and why.

Bug reports are most useful with the chapter, the numbers you entered and your browser.

## Roadmap

- [ ] Dark "night print" theme that keeps the note palette
- [ ] Hindi and regional-language chapters
- [ ] Bank-statement CSV import, ported from the `moneymentor-2.0` branch
- [ ] HRA and home-loan detail inside the tax chapter
- [ ] Installable PWA with offline chapters
- [ ] Shareable read-only plan links

<details>
<summary><b>Branches</b></summary>

| Branch | Contents |
|---|---|
| `main` | This app |
| `moneymentor-2.0` | Alternative Next.js build: Spend (bank CSV analysis), Simulator, Market tabs, optional Supabase login |
| `legacy-streamlit` | The original Streamlit app |

</details>

## License and disclaimer

No open-source license has been added yet, so default copyright applies: you can read and fork the code on GitHub, but reuse elsewhere needs the author's permission.

MoneyMentor gives general information about personal finance in India. It is not SEBI-registered investment advice or tax advice. Confirm tax decisions with a chartered accountant before filing.

---

<div align="center">

Built by [Shivansh](https://github.com/theShivansh). If it helped you read your salary, a star helps others find it.

</div>
