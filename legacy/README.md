# Legacy Streamlit app

- `finance_groq.original.py`: the app as it was in MoneyMentor-AI.
- `finance_groq.py`: Phase 0 fix. Shut-down Groq models replaced with `openai/gpt-oss-120b` / `openai/gpt-oss-20b`, `compound-beta` research replaced with gpt-oss + built-in browser search, and new-regime tax slabs updated to FY 2026-27 with the ₹12L rebate.
- `phase0-fix.patch`: the diff between the two.

Drop `finance_groq.py` over the old file in the MoneyMentor-AI repo to keep the Streamlit version working while 2.0 rolls out.
