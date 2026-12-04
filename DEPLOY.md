# Deploying MoneyMentor 2027 to Vercel

The app is a standard Next.js 16 project at the repository root. Vercel detects it with no `vercel.json`.

## 1. Push and import

```bash
git push origin main            # or push the branch with these changes
```

In Vercel: **Add New → Project → Import** `theShivansh/MoneyMentor-AI`.
Framework preset: Next.js (auto). Root directory: `/`. Build command and output: defaults.

## 2. Environment variables

| Name | Required | Value |
|---|---|---|
| `GROQ_API_KEY` | Recommended | From https://console.groq.com/keys. Without it the app runs on the rules engine, and visitors can paste their own key in the side rail. |
| `MM_MODEL_BUDGET` / `_RISK` / `_INVEST` / `_MARKET` / `_CFO` / `_CHAT` | No | Swap a model. Only free-tier IDs make sense: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`. Retired IDs are ignored with a log warning. |

Set them for Production and Preview, then **Redeploy**.

The key is read only on the server (`app/api/*`). It is never sent to the browser. `/api/status` reports whether a key exists, never its value.

## 3. Models (free tier)

| Role | Primary | Fallback | Why |
|---|---|---|---|
| Budget analyst | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` | Tool calling, reasoning |
| Risk assessor | `openai/gpt-oss-20b` | `openai/gpt-oss-120b` | Short structured answer |
| Investment advisor | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` | Several tool calls |
| Market researcher | `openai/gpt-oss-20b` + `browser_search` | `openai/gpt-oss-120b` | Groq's built-in web search replaces the retired Compound systems |
| CFO | `qwen/qwen3.8-27b` | `openai/gpt-oss-120b` | No tools needed; uses a separate quota |
| Advisor chat | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` | Streaming tool calls |

On the free plan each model allows about 30 requests/minute, 1,000/day and 8K tokens/minute ([Groq rate limits](https://console.groq.com/docs/rate-limits)). The council spreads load across all three models, sets gpt-oss reasoning effort to low, and caps output tokens. A rate-limited or retired model moves the agent to its fallback; if both fail, that part falls back to the rules engine with a plain message. `qwen/qwen3.8-27b` is a Groq preview model; if it disappears, the CFO runs on gpt-oss-120b automatically.

## 4. Function limits

`/api/council` and `/api/chat` set `maxDuration = 60`, well inside every plan's limit (Hobby allows up to 300 s with Fluid compute, which is on by default). Each agent call also has its own 45 s timeout, after which it falls back to the rules engine instead of hanging the request.

## 5. Check the deployment

1. Open the site. The side rail should say **Agents run on: Groq, via this site's key**.
2. Scroll to chapter 7 and press **Convene the council**. All five agents should finish, each with a "Show the calculation" link.
3. Open **Ask MoneyMentor** and ask a tax question.
4. If an agent shows "Fell back to the rules engine", read its message: invalid key, rate limit, or a retired model (override it with the env vars above).

## 6. Before a public launch

- **Rate limiting.** `lib/ratelimit.ts` is per instance only. Add Vercel Firewall rate-limit rules on `/api/council` and `/api/chat`, or swap in Upstash Ratelimit.
- **Spend cap.** Set a monthly limit in the Groq console.
- **Domain.** Add it under Project → Domains.

## Legacy Streamlit app

`legacy/streamlit/` still runs on Streamlit Community Cloud if you need it (`streamlit run legacy/streamlit/finance_groq.py`). It is not part of the Vercel build.
