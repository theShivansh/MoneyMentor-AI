import Link from "next/link";

const QUESTS = [
  { title: "Fill the safety net", amount: "₹93,000", note: "6 months of spending, parked in a liquid fund" },
  { title: "Cut food delivery by a third", amount: "₹1,400/mo", note: "Spotted in your bank statement" },
  { title: "Start a Nifty 50 index SIP", amount: "₹8,000/mo", note: "After the safety net is half full" },
];

export default function Landing() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 md:px-8">
      <nav className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-display)] text-lg font-bold">Money<span className="text-system">Mentor</span> <span className="text-xs text-muted">2.0</span></span>
        <div className="flex gap-2"><Link href="/login" className="btn btn-ghost text-sm">Sign in</Link><Link href="/app" className="btn btn-primary text-sm">Open the app</Link></div>
      </nav>

      <section className="mt-16 grid items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight [text-wrap:balance] sm:text-5xl lg:text-[2.6rem] xl:text-[2.9rem]"><span className="block">Your money gets a rank.</span><span className="block">Then a plan to level it up.</span></h1>
          <p className="mt-6 max-w-xl text-lg text-ink/80">Enter your income and spending, or drop in a bank statement. Four AI specialists read it in parallel, and a CFO agent writes your next 30, 60 and 90 days as quests with rupee amounts.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="btn btn-primary px-5 py-3 text-base">Open the app</Link>
            <Link href="/app?tab=spend" className="btn btn-ghost px-5 py-3 text-base">Try the Spend tab</Link>
          </div>
          <p className="mt-4 text-sm text-muted">No sign-up needed to try it. Your data stays in your browser unless you sign in.</p>
        </div>

        <div className="sys p-6" aria-label="Example plan">
          <div className="flex items-center justify-between">
            <span className="sys-title">[A new quest log has arrived]</span>
            <span className="num rounded border border-gold/50 px-2 py-0.5 text-sm text-gold">Rank C → B</span>
          </div>
          <ol className="mt-5 space-y-4">
            {QUESTS.map((q, i) => (
              <li key={q.title} className="flex gap-4">
                <span className="num mt-0.5 text-gold">{i + 1}</span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-medium">{q.title}</span><span className="num text-system">{q.amount}</span></div>
                  <div className="text-sm text-muted">{q.note}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 border-t border-line pt-4 text-sm text-muted">Example output for a ₹75,000 take-home salary in Bengaluru.</div>
        </div>
      </section>

      <section className="mt-24 grid gap-5 md:grid-cols-3">
        {[
          ["Plan", "Budget, risk, investment and live-market agents run at once on Groq's open models. You see each answer as it lands."],
          ["Spend", "Upload a CSV from your bank. It sorts every line, spots subscriptions and unusual spends, and forecasts next month."],
          ["Tax and SIPs", "Old versus new regime with FY 2026-27 slabs, and a SIP simulator that shows bad, middle and good outcomes."],
        ].map(([h, b]) => (
          <div key={h} className="sys p-5"><h2 className="sys-title">[{h}]</h2><p className="mt-2 text-sm text-ink/80">{b}</p></div>
        ))}
      </section>
      <p className="mt-16 text-center text-xs text-muted">MoneyMentor is a learning and planning tool. It is not a SEBI-registered investment adviser, and its AI answers can be wrong.</p>
    </main>
  );
}
