"use client";
import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr, inrShort, monteCarlo, sipSchedule } from "@/lib/engines";
import { useStore } from "@/lib/client/store";
import { MoneyInput, NumInput, Panel, Stat } from "../ui";

export function SimulatorTab() {
  const { state } = useStore();
  const surplus = Math.max(0, state.profile.income - Object.values(state.profile.expenses).reduce((a, b) => a + b, 0));
  const [sip, setSip] = useState(Math.max(1000, Math.round((surplus * 0.6) / 500) * 500));
  const [years, setYears] = useState(10);
  const [ret, setRet] = useState(12);
  const [vol, setVol] = useState(18);
  const mc = useMemo(() => monteCarlo(sip, years, ret / 100, vol / 100, 2000, 42), [sip, years, ret, vol]);
  const table = useMemo(() => sipSchedule(sip, years), [sip, years]);
  const data = mc.bands.map((b) => ({ year: `Y${b.year}`, band: [b.p10, b.p90], p50: b.p50, invested: b.invested }));

  return (
    <div className="space-y-5">
      <Panel title="SIP simulator" aside="2,000 simulated markets, seeded so results repeat">
        <div className="grid gap-4 sm:grid-cols-4">
          <MoneyInput label="Monthly SIP" value={sip} onChange={setSip} />
          <NumInput label="Years" value={years} onChange={setYears} min={1} max={40} suffix="yrs" />
          <NumInput label="Expected return" value={ret} onChange={setRet} min={0} max={30} step={0.5} suffix="% / yr" />
          <NumInput label="Volatility" value={vol} onChange={setVol} min={0} max={50} suffix="% / yr" />
        </div>
      </Panel>
      <div className="grid gap-5 sm:grid-cols-4">
        <div className="sys p-4"><Stat label="You put in" value={inr(mc.invested)} /></div>
        <div className="sys p-4"><Stat label="Bad case (1 in 10)" value={inr(mc.p10)} tone="alert" /></div>
        <div className="sys p-4"><Stat label="Middle case" value={inr(mc.p50)} tone="system" /></div>
        <div className="sys p-4"><Stat label="Good case (1 in 10)" value={inr(mc.p90)} tone="gold" /></div>
      </div>
      <Panel title="Range of outcomes" aside="Shaded band: 10th to 90th percentile">
        <div className="h-72">
          <ResponsiveContainer><ComposedChart data={data} margin={{ left: 0, right: 8, top: 4 }}>
            <CartesianGrid stroke="rgb(92 200 255 / .08)" vertical={false} />
            <XAxis dataKey="year" stroke="#8a96b8" fontSize={12} tickLine={false} />
            <YAxis stroke="#8a96b8" fontSize={12} tickFormatter={inrShort} width={60} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => (Array.isArray(v) ? `${inr(Number(v[0]))} to ${inr(Number(v[1]))}` : inr(Number(v)))} contentStyle={{ background: "#121a33", border: "1px solid rgb(92 200 255 / .3)" }} />
            <Area dataKey="band" name="10th–90th" fill="#8f7cff" fillOpacity={0.22} stroke="none" isAnimationActive={false} />
            <Line dataKey="p50" name="Middle" stroke="#5cc8ff" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line dataKey="invested" name="Invested" stroke="#f2c14e" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
          </ComposedChart></ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Fixed-return table" aside="No volatility; for comparison">
        <div className="scroll-thin max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2 font-normal">Year</th><th className="font-normal">Invested</th><th className="font-normal">At 8%</th><th className="font-normal">At 12%</th><th className="font-normal">At 15%</th></tr></thead>
            <tbody>{table.map((r) => <tr key={r.year} className="num border-t border-line/60"><td className="py-1.5">{r.year}</td><td>{inr(r.invested)}</td><td>{inr(r.r8)}</td><td>{inr(r.r12)}</td><td>{inr(r.r15)}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
