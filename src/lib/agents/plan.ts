/** Parse the Supervisor's fixed-format plan into quests for the UI. Tolerant of small format drift. */
export interface ParsedPlan { d30: string[]; d60: string[]; d90: string[]; bold?: string; confidence?: number }

export function parsePlan(text: string): ParsedPlan {
  const clean = text.replace(/\*\*/g, "");
  const section = (label: string) => {
    const re = new RegExp(`${label}[^\\n]*\\n([\\s\\S]*?)(?=\\n\\s*(?:\\d{2}-DAY PLAN|BOLD MOVE|CFO CONFIDENCE)|$)`, "i");
    const m = clean.match(re);
    if (!m) return [];
    return m[1].split("\n").map((l) => l.replace(/^\s*(?:\d+[.)]|[-•])\s*/, "").trim()).filter(Boolean).slice(0, 5);
  };
  const bold = clean.match(/BOLD MOVE:\s*(.+)/i)?.[1]?.trim();
  const conf = clean.match(/CFO CONFIDENCE:\s*(\d{1,3})/i)?.[1];
  return { d30: section("30-DAY PLAN"), d60: section("60-DAY PLAN"), d90: section("90-DAY PLAN"), bold, confidence: conf ? Math.min(100, Number(conf)) : undefined };
}

/** Browser search answers carry citation markers like 【2†L6-L10】; strip them for display. */
export const stripCitations = (t: string) => t.replace(/【[^】]*】/g, "").replace(/[ \t]+\n/g, "\n").trim();
