import type { Plan } from "./agents/schema";
import type { Profile } from "./engine/types";
import type { Snapshot } from "./engine/snapshot";
import type { Signature } from "./store";
import { inr, pct } from "./engine/format";

/** Plain markdown so the plan opens anywhere: Notes, Notion, WhatsApp, email. */
export function planMarkdown(p: Profile, s: Snapshot, plan: Plan, source: "model" | "engine" | null, sig: Signature | null) {
  const lines = [
    `# My MoneyMentor plan`,
    ``,
    `Made ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Written by ${source === "model" ? "the agent council on Groq" : "the MoneyMentor rules engine"}; every figure comes from the calculators.`,
    ``,
    `## Where I stand`,
    `- Take-home ${inr(p.income)} a month, spending ${inr(s.budget.total)}, keeping ${inr(s.budget.surplus)} (${pct(s.budget.savingsRate, 1)}).`,
    `- Health score ${s.score}/100 (${s.grade}).`,
    `- Savings cover ${s.cushion.runwayMonths.toFixed(1)} months; six months needs ${inr(s.cushion.target)}.`,
    `- Tax: the ${s.tax.better} regime is cheaper by ${inr(s.tax.saving)} a year.`,
    ``,
    `## Next 30 days`,
    ...plan.day30.map((x) => `- [ ] ${x}`),
    ``,
    `## Days 31–60`,
    ...plan.day60.map((x) => `- [ ] ${x}`),
    ``,
    `## Days 61–90`,
    ...plan.day90.map((x) => `- [ ] ${x}`),
    ``,
    `## The bold move`,
    plan.boldMove,
    ``,
  ];
  if (sig) {
    lines.push(`## My promise`, `I promise to pay myself ${inr(sig.promise)} every month.`, `Signed ${new Date(sig.signedAt).toLocaleString("en-IN")}.`, ``);
  }
  lines.push(`_General information, not SEBI-registered investment advice or tax advice._`);
  return lines.join("\n");
}

export function download(name: string, text: string, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
