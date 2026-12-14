"use client";
import { ArrowRightLeft, FileUp, Plus, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Bar as RBar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr, inrShort } from "@/lib/engines";
import { analyzeSpend, merchantKey, parseQuickEntry, parseStatementCsv, SPEND_CATEGORIES, type Txn } from "@/lib/spend";
import { useStore } from "@/lib/client/store";
import { Notice, Panel, Stat } from "../ui";

const tip = { background: "#121a33", border: "1px solid rgb(92 200 255 / .3)", borderRadius: 4 };
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleString("en-IN", { month: "short", year: "2-digit" });

export function SpendTab({ onApplied }: { onApplied: () => void }) {
  const { state, set } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ tone: "system" | "gold" | "alert"; text: string } | null>(null);
  const [quick, setQuick] = useState("");
  const [filter, setFilter] = useState("All");
  const a = useMemo(() => analyzeSpend(state.txns, { userRules: state.userRules, goals: state.goals.map((g) => ({ name: g.name, target: g.target, current: g.current, months: g.months })) }), [state.txns, state.userRules, state.goals]);

  const importCsv = (text: string, label: string) => {
    const r = parseStatementCsv(text);
    if (!r.txns.length) { setMsg({ tone: "alert", text: `No transactions found in ${label}. The file needs a date, a description and an amount (or debit and credit) column.` }); return; }
    set((s) => ({ ...s, txns: r.txns }));
    setMsg({ tone: r.skipped.length ? "gold" : "system", text: `Imported ${r.txns.length} transactions from ${label}.${r.skipped.length ? ` Skipped ${r.skipped.length} rows (first: line ${r.skipped[0].line}, ${r.skipped[0].reason}).` : ""}` });
  };
  const loadSample = async () => importCsv(await (await fetch("/sample/statement.csv")).text(), "the sample statement");
  const recategorise = (t: Txn, category: string) => set((s) => ({
    ...s, userRules: { ...s.userRules, [merchantKey(t.description)]: category },
    txns: s.txns.map((x) => (merchantKey(x.description) === merchantKey(t.description) && x.amount > 0 ? { ...x, category, source: "user" } : x)),
  }));
  const apply = () => {
    set((s) => ({ ...s, profile: { ...s.profile, expenses: a.plannerExpenses, income: a.avgIncome || s.profile.income } }));
    onApplied();
  };

  const chart = a.months.map((m) => ({ month: monthLabel(m.month), spend: Math.round(m.spend), income: Math.round(m.income) }));
  const lastMonth = a.months.at(-1)?.month;
  if (lastMonth) a.forecast.forecast.forEach((v, i) => {
    const d = new Date(`${lastMonth}-01T00:00:00`); d.setMonth(d.getMonth() + i + 1);
    chart.push({ month: `${d.toLocaleString("en-IN", { month: "short", year: "2-digit" })}*`, spend: NaN, income: NaN, forecast: Math.round(v) } as never);
  });
  const shown = a.txns.filter((t) => filter === "All" || t.category === filter).slice().reverse();
  const perMonth = Math.max(1, a.months.length);

  return (
    <div className="space-y-5">
      <Panel title="Bring in your spending" aside="Processed on this device and on MoneyMentor's Vercel functions; nothing is sent to an AI unless you run the plan">
        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) importCsv(await f.text(), f.name); e.target.value = ""; }} />
          <button className="btn btn-primary" onClick={() => fileRef.current?.click()}><FileUp size={16} />Upload bank CSV</button>
          <button className="btn btn-ghost" onClick={() => void loadSample()}>Load sample statement</button>
          {state.txns.length > 0 && <button className="btn btn-ghost" onClick={() => { set((s) => ({ ...s, txns: [] })); setMsg(null); }}><Trash2 size={15} />Clear</button>}
          <form className="flex min-w-64 flex-1 gap-2" onSubmit={(e) => {
            e.preventDefault(); const t = parseQuickEntry(quick);
            if (!t) { setMsg({ tone: "alert", text: "Write it like \"swiggy 450\" or \"salary 85000 credited\"." }); return; }
            set((s) => ({ ...s, txns: [...s.txns, t].sort((x, y) => x.date.localeCompare(y.date)) })); setQuick("");
          }}>
            <input className="field" placeholder='Quick add: "swiggy 450"' value={quick} onChange={(e) => setQuick(e.target.value)} aria-label="Quick add a transaction" />
            <button className="btn btn-ghost" type="submit" aria-label="Add transaction"><Plus size={15} /></button>
          </form>
        </div>
        {msg && <div className="mt-3"><Notice tone={msg.tone}>{msg.text}</Notice></div>}
      </Panel>

      {a.txns.length === 0 ? (
        <Panel title="No transactions yet"><p className="text-sm text-ink/80">Upload a CSV from your bank (HDFC, ICICI, SBI and most others export one), or load the sample to see what the Spend tab finds: where money goes each month, recurring payments, unusual spends, a forecast for next month, and the odds of hitting each goal.</p></Panel>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sys p-4"><Stat label="Average monthly spend" value={inr(a.months.reduce((s, m) => s + m.spend, 0) / perMonth)} sub={`${a.quality.count} transactions, ${a.months.length} months`} /></div>
            <div className="sys p-4"><Stat label="Next month (forecast)" value={a.forecast.forecast[0] != null ? inr(a.forecast.forecast[0]) : "—"} tone="system" sub={a.forecast.mae != null ? `Typical miss so far ±${inr(a.forecast.mae)}` : "Needs 3+ months for an error band"} /></div>
            <div className="sys p-4"><Stat label="Subscriptions and bills" value={`${inr(a.subscriptionsAnnual)}/yr`} tone="gold" sub={`${a.subscriptions.length} recurring payments found; rent, EMIs and SIPs listed but not counted here`} /></div>
            <div className="sys p-4"><Stat label="Unusual spends" value={String(a.anomalies.length)} tone={a.anomalies.length ? "alert" : "ok"} sub="Far above your usual for the category" /></div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Month by month" aside="Gold line is income; * marks a forecast">
              <div className="h-64">
                <ResponsiveContainer><ComposedChart data={chart} margin={{ left: 0, right: 8, top: 4 }}>
                  <CartesianGrid stroke="rgb(92 200 255 / .08)" vertical={false} />
                  <XAxis dataKey="month" stroke="#8a96b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#8a96b8" fontSize={12} tickFormatter={inrShort} width={56} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => (Number.isFinite(Number(v)) ? inr(Number(v)) : "—")} contentStyle={tip} />
                  <RBar dataKey="spend" name="Spend" fill="#5cc8ff" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <RBar dataKey="forecast" name="Forecast" fill="#8f7cff" fillOpacity={0.55} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Line dataKey="income" name="Income" stroke="#f2c14e" strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={false} />
                </ComposedChart></ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="Where it goes" aside="Monthly average">
              <div className="h-64">
                <ResponsiveContainer><BarChart data={a.byCategory.slice(0, 9).map((c) => ({ ...c, avg: Math.round(c.total / perMonth) }))} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" hide /><YAxis type="category" dataKey="category" stroke="#8a96b8" fontSize={12} width={110} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => inr(Number(v))} contentStyle={tip} cursor={{ fill: "rgb(92 200 255 / .06)" }} />
                  <RBar dataKey="avg" name="Per month" fill="#8f7cff" radius={[0, 3, 3, 0]} isAnimationActive={false} />
                </BarChart></ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Panel title="Recurring payments" aside="Same amount, regular gap">
              <ul className="divide-y divide-line text-sm">
                {a.subscriptions.map((s) => (
                  <li key={s.merchant} className="flex items-baseline gap-3 py-2">
                    <span className="capitalize">{s.merchant}</span>
                    <span className="text-xs text-muted">{s.cadence}, next around {new Date(s.nextDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                    <span className="num ml-auto">{inr(s.amount)}</span>
                  </li>
                ))}
                {!a.subscriptions.length && <li className="py-2 text-muted">None found yet. It needs at least two matching payments.</li>}
              </ul>
            </Panel>
            <Panel title="Unusual spends">
              <ul className="space-y-2 text-sm">
                {a.anomalies.map((x, i) => (
                  <li key={i}><div className="flex gap-3"><span>{x.txn.description}</span><span className="num ml-auto text-alert">{inr(x.txn.amount)}</span></div>
                    <div className="text-xs text-muted">{x.txn.date} · {x.reason} (usual {inr(x.typical)})</div></li>
                ))}
                {!a.anomalies.length && <li className="text-muted">Nothing stands out.</li>}
              </ul>
            </Panel>
            <Panel title="Goal odds" aside="Goals share your real monthly surplus">
              <ul className="space-y-3 text-sm">
                {a.goals.map((g) => (
                  <li key={g.name}>
                    <div className="flex justify-between"><span>{g.name}</span><span className="num">{g.probability != null ? `${Math.round(g.probability * 100)}%` : "—"}</span></div>
                    <div className="text-xs text-muted">{inr(g.target)} in {g.months} months, gets {Math.round(g.share * 100)}% of each month's surplus</div>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel title="Use this in your plan" aside="Replaces the Profile expenses with these monthly averages">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              {Object.entries(a.plannerExpenses).map(([k, v]) => <span key={k}>{k} <span className="num text-system">{inr(v)}</span></span>)}
              {a.avgIncome > 0 && <span>Income <span className="num text-gold">{inr(a.avgIncome)}</span></span>}
              <button className="btn btn-primary ml-auto" onClick={apply}><ArrowRightLeft size={15} />Use in my plan</button>
            </div>
          </Panel>

          <Panel title="Transactions" aside={`${a.quality.lowConfidence} low-confidence labels · change any label and the same merchant follows`}>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {["All", ...a.byCategory.map((c) => c.category)].map((c) => (
                <button key={c} onClick={() => setFilter(c)} className={`rounded border px-2 py-0.5 text-xs ${filter === c ? "border-system text-system" : "border-line text-muted hover:text-ink"}`}>{c}</button>
              ))}
            </div>
            <div className="scroll-thin max-h-96 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gate text-left text-xs text-muted"><tr><th className="py-2 pr-3 font-normal">Date</th><th className="pr-3 font-normal">Description</th><th className="pr-3 font-normal">Category</th><th className="text-right font-normal">Amount</th></tr></thead>
                <tbody>
                  {shown.map((t, i) => (
                    <tr key={i} className="border-t border-line/60">
                      <td className="num py-1.5 pr-3 text-muted">{t.date}</td>
                      <td className="pr-3">{t.description}</td>
                      <td className="pr-3">
                        {t.amount > 0 ? (
                          <select aria-label={`Category for ${t.description}`} className="rounded border border-transparent bg-transparent py-0.5 hover:border-line" value={t.category}
                            onChange={(e) => recategorise(t, e.target.value)}>
                            {SPEND_CATEGORIES.map((c) => <option key={c} value={c} className="bg-gate">{c}</option>)}
                          </select>
                        ) : <span className="text-ok">{t.category}</span>}
                        {t.source === "model" && (t.confidence ?? 0) < 0.6 && <span className="ml-1 text-xs text-gold" title="The model wasn't sure">?</span>}
                      </td>
                      <td className={`num text-right ${t.amount < 0 ? "text-ok" : ""}`}>{t.amount < 0 ? "+" : ""}{inr(Math.abs(t.amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
