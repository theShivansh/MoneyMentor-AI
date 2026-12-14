"use client";
import { inr, rankFor } from "@/lib/engines";

const RANK_LINE: Record<string, string> = {
  S: "Your money runs itself. Protect the habits that got you here.",
  A: "Strong footing. A few upgrades and you're at the top.",
  B: "Solid, with room to grow your buffer and investments.",
  C: "Getting by. Most of the gains are in your spending mix.",
  D: "Thin margins. The plan below starts with the safety net.",
  E: "Fragile. One surprise bill hurts. The first quest is stability.",
};

/** Health score shown as a Hunter rank, with the gap to the next rank in rupees of surplus. */
const ORDER = ["E", "D", "C", "B", "A", "S"] as const;

/**
 * The score is the original app's formula (tested for parity). The rank on top is capped by the
 * emergency buffer, so a high saver with 2 months of runway doesn't read as "S".
 */
export function RankCard({ score, net, runway, awaken = false }: { score: number; net: number; runway: number; awaken?: boolean }) {
  const base = rankFor(score);
  const cap = runway < 3 ? "B" : runway < 6 ? "A" : "S";
  const capped = ORDER.indexOf(base.rank) > ORDER.indexOf(cap);
  const rank = capped ? cap : base.rank;
  const next = capped ? null : base.next;
  const tone = rank === "S" || rank === "A" ? "text-gold" : rank === "B" || rank === "C" ? "text-system" : "text-alert";
  return (
    <div className={`sys flex items-center gap-5 p-5 ${awaken ? "awaken" : ""}`}>
      <div className="relative grid h-24 w-24 shrink-0 place-items-center rounded-md border border-line bg-abyss">
        <span className={`num text-6xl font-bold leading-none ${tone}`} aria-label={`Rank ${rank}`}>{rank}</span>
        <span className="absolute -bottom-2 rounded bg-gate px-1.5 text-[11px] text-muted">rank</span>
      </div>
      <div className="min-w-0">
        <div className="sys-title text-sm">[Status]</div>
        <div className="num mt-0.5 text-3xl font-semibold">{score}<span className="text-base text-muted">/100 health</span></div>
        <p className="mt-1 text-sm text-ink/80">{RANK_LINE[rank]}</p>
        <p className="mt-1 text-xs text-muted">
          {capped ? `Held at ${rank} until your buffer reaches 6 months (now ${runway.toFixed(1)})` : next != null ? `${next - score} points to the next rank` : "Top rank"} · surplus {inr(net)}/mo
        </p>
      </div>
    </div>
  );
}
