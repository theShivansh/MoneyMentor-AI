"use client";
import { BarChart3, Bot, Calculator, Compass, Flag, LineChart, Settings, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StoreProvider, useStore } from "@/lib/client/store";
import { ChatTab } from "./tabs/ChatTab";
import { GoalsTab } from "./tabs/GoalsTab";
import { MarketTab } from "./tabs/MarketTab";
import { PlanTab } from "./tabs/PlanTab";
import { ProfileTab } from "./tabs/ProfileTab";
import { SettingsTab } from "./tabs/SettingsTab";
import { SimulatorTab } from "./tabs/SimulatorTab";
import { SpendTab } from "./tabs/SpendTab";
import { TaxTab } from "./tabs/TaxTab";

const TABS = [
  { id: "profile", label: "Profile", icon: UserRound, blurb: "Your income, spending and main goal" },
  { id: "plan", label: "Plan", icon: Compass, blurb: "Four AI specialists and a CFO turn your numbers into quests" },
  { id: "spend", label: "Spend", icon: Wallet, blurb: "Your bank statement, sorted and forecast" },
  { id: "simulator", label: "Simulator", icon: LineChart, blurb: "What a monthly SIP could grow into" },
  { id: "tax", label: "Tax", icon: Calculator, blurb: "Old regime or new, for FY 2026-27" },
  { id: "goals", label: "Goals", icon: Flag, blurb: "Every goal, what it needs each month, and the odds" },
  { id: "market", label: "Market", icon: BarChart3, blurb: "Live rates and figures from the web" },
  { id: "chat", label: "Chat", icon: Bot, blurb: "Ask about your own money" },
  { id: "settings", label: "Settings", icon: Settings, blurb: "AI key, account and your data" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Shell({ initial }: { initial: TabId }) {
  const [tab, setTab] = useState<TabId>(initial);
  const [runToken, setRunToken] = useState(0);
  const { ready } = useStore();
  const cur = TABS.find((t) => t.id === tab)!;
  const go = (t: TabId) => { setTab(t); if (typeof window !== "undefined") history.replaceState(null, "", `/app?tab=${t}`); };
  return (
    <div className="flex min-h-dvh">
      <nav aria-label="Sections" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-abyss/80 px-3 py-5 md:flex">
        <Link href="/" className="mb-6 px-2 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">Money<span className="text-system">Mentor</span> <span className="text-xs font-medium text-muted">2.0</span></Link>
        <ul className="space-y-0.5">
          {TABS.map((t) => (
            <li key={t.id}>
              <button onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded px-2.5 py-2 text-left text-sm transition-colors ${tab === t.id ? "bg-system/12 text-system" : "text-muted hover:bg-gate hover:text-ink"}`}>
                <t.icon size={17} />{t.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-auto px-2 text-[11px] leading-relaxed text-muted">For learning and planning. Not SEBI-registered investment advice.</p>
      </nav>
      <div className="min-w-0 flex-1">
        <nav aria-label="Sections" className="scroll-thin sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-line bg-abyss/95 px-3 py-2 md:hidden">
          {TABS.map((t) => <button key={t.id} onClick={() => go(t.id)} className={`shrink-0 rounded px-2.5 py-1.5 text-sm ${tab === t.id ? "bg-system/15 text-system" : "text-muted"}`}>{t.label}</button>)}
        </nav>
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
          <header className="mb-6">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">{cur.label}</h1>
            <p className="text-sm text-muted">{cur.blurb}</p>
          </header>
          {!ready ? <div className="h-64" /> : (
            <>
              {tab === "profile" && <ProfileTab onRun={() => { setRunToken((n) => n + 1); go("plan"); }} />}
              {tab === "plan" && <PlanTab runToken={runToken} />}
              {tab === "spend" && <SpendTab onApplied={() => go("profile")} />}
              {tab === "simulator" && <SimulatorTab />}
              {tab === "tax" && <TaxTab />}
              {tab === "goals" && <GoalsTab />}
              {tab === "market" && <MarketTab />}
              {tab === "chat" && <ChatTab />}
              {tab === "settings" && <SettingsTab />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ initial }: { initial?: string }) {
  const start = (TABS.some((t) => t.id === initial) ? initial : "profile") as TabId;
  return <StoreProvider><Shell initial={start} /></StoreProvider>;
}
