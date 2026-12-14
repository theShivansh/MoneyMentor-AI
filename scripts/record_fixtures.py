"""Phase 0: record fixture outputs from the original Streamlit app's pure finance functions.

Reads finance_groq.py with `ast` (no Streamlit import), pulls out the pure functions and the
tax constants, runs them on ~30 deterministic input sets, and writes tests/fixtures/python_engines.json.
The TypeScript engines in src/lib/engines are tested against this file.

Usage: python3 -I scripts/record_fixtures.py path/to/finance_groq.py
"""
import ast
import json
import math
import random
import sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "legacy/finance_groq.py")
OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "python_engines.json"

WANT_FUNCS = {"_health", "_sip_future_value", "_tax_calc", "_monte_carlo", "_rule_tips"}
WANT_CONSTS = {
    "TAX_SLABS_NEW", "TAX_SLABS_OLD", "STD_DEDUCTION_OLD", "STD_DEDUCTION_NEW", "MAX_80C",
    "MAX_80CCD1B", "MAX_80D_SELF", "MAX_80D_PARENTS",
}

tree = ast.parse(SRC.read_text(encoding="utf-8"))
nodes = []
for node in tree.body:
    if isinstance(node, ast.FunctionDef) and node.name in WANT_FUNCS:
        nodes.append(node)
    elif isinstance(node, ast.Assign) and any(
        isinstance(t, ast.Name) and t.id in WANT_CONSTS for t in node.targets
    ):
        nodes.append(node)
module = ast.Module(body=nodes, type_ignores=[])
ns = {"math": math, "random": random, "Dict": dict, "List": list, "Optional": object}
from typing import Dict, List, Optional  # noqa: E402
ns.update({"Dict": Dict, "List": List, "Optional": Optional})
exec(compile(module, str(SRC), "exec"), ns)
missing = WANT_FUNCS - set(ns)
if missing:
    raise SystemExit(f"functions not found in {SRC}: {missing}")

rng = random.Random(20261212)
CATS = ["Rent", "Utilities", "Groceries", "Transport", "Dining", "Entertainment", "Shopping", "Other"]


def profile(i):
    income = rng.choice([18000, 32000, 45000, 60000, 75000, 95000, 120000, 180000, 250000, 400000])
    share = rng.uniform(0.35, 1.25)
    weights = [rng.uniform(0.2, 1.0) for _ in CATS]
    tot_w = sum(weights)
    expenses = {c: round(income * share * w / tot_w / 100) * 100 for c, w in zip(CATS, weights)}
    if i % 7 == 0:
        expenses = {c: 0.0 for c in CATS}  # edge: no expenses
    savings = rng.choice([0, 15000, 50000, 120000, 300000, 900000, 2500000])
    target = rng.choice([None, 100000, 500000, 1500000, 5000000])
    timeline = rng.choice([None, 6, 12, 36, 60]) if target else None
    return {"income": float(income), "expenses": {k: float(v) for k, v in expenses.items()},
            "savings": float(savings), "target": target, "timeline": timeline}


profiles = [profile(i) for i in range(30)]
profiles[1]["income"] = 0.0  # edge: zero income

health = [{"input": p, "output": ns["_health"](p["income"], p["expenses"], p["savings"], p["target"], p["timeline"])} for p in profiles]
tips = [{"input": p, "output": ns["_rule_tips"](p["income"], p["expenses"], p["savings"], p["target"], p["timeline"])} for p in profiles]

sip = []
for monthly in [0, 500, 2000, 5000, 12500, 50000]:
    for rate in [0.0, 0.08, 0.10, 0.12, 0.15]:
        for years in [0, 1, 3, 10, 2.5, 30]:
            sip.append({"input": {"monthly": monthly, "rate": rate, "years": years},
                        "output": ns["_sip_future_value"](monthly, rate, years)})

tax = []
for income in [0, 300000, 500000, 700000, 775000, 900000, 1000000, 1275000, 1500000, 2000000, 2500000, 5000000]:
    for ded in [{}, {"80c": 150000}, {"80c": 200000, "80ccd1b": 50000, "80d_self": 25000, "80d_parents": 50000, "hra": 120000}]:
        tax.append({"input": {"annual_income": income, "deductions": ded}, "output": ns["_tax_calc"](income, deductions=ded)})

mc = []
for sip_amt, years, ret, vol in [(5000, 10, 0.12, 0.18), (20000, 5, 0.10, 0.12), (1000, 20, 0.14, 0.25), (0, 10, 0.12, 0.18)]:
    random.seed(7)
    out = ns["_monte_carlo"](sip_amt, years, ret, vol, n_sims=4000)
    out.pop("simulations", None)
    mc.append({"input": {"monthly_sip": sip_amt, "years": years, "annual_return": ret, "volatility": vol, "n_sims": 4000}, "output": out})

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({"source": SRC.name, "health": health, "rule_tips": tips, "sip": sip, "tax_legacy": tax, "monte_carlo": mc}, indent=1))
print(f"wrote {OUT} : {len(health)} health, {len(tips)} tips, {len(sip)} sip, {len(tax)} tax, {len(mc)} monte carlo")
