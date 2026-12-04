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
| `MM_MODEL_BUDGET` / `_RISK` / `_INVEST` / `_MARKET` / `_CFO` / `_CHAT` | No | Override a model if Groq deprecates one. Defaults: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `groq/compound-mini`, `openai/gpt-oss-120b`, `openai/gpt-oss-120b`. |

Set them for Production and Preview, then **Redeploy**.

The key is read only on the server (`app/api/*`). It is never sent to the browser. `/api/status` reports whether a key exists, never its value.

## 3. Function limits

`/api/council` and `/api/chat` set `maxDuration = 60`, well inside every plan's limit (Hobby allows up to 300 s with Fluid compute, which is on by default). Each agent call also has its own 45 s timeout, after which it falls back to the rules engine instead of hanging the request.

## 4. Check the deployment

1. Open the site. The side rail should say **Agents run on: Groq, via this site's key**.
2. Scroll to chapter 7 and press **Convene the council**. All five agents should finish, each with a "Show the calculation" link.
3. Open **Ask MoneyMentor** and ask a tax question.
4. If an agent shows "Fell back to the rules engine", read its message: invalid key, rate limit, or a retired model (override it with the env vars above).

## 5. Before a public launch

- **Rate limiting.** `lib/ratelimit.ts` is per instance only. Add Vercel Firewall rate-limit rules on `/api/council` and `/api/chat`, or swap in Upstash Ratelimit.
- **Spend cap.** Set a monthly limit in the Groq console.
- **Domain.** Add it under Project → Domains.

## Legacy Streamlit app

`legacy/streamlit/` still runs on Streamlit Community Cloud if you need it (`streamlit run legacy/streamlit/finance_groq.py`). It is not part of the Vercel build.
