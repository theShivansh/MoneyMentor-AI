import Papa from "papaparse";
import type { Txn } from "./types";

const pick = (row: Record<string, string>, names: RegExp) => {
  const k = Object.keys(row).find((h) => names.test(h.trim()));
  return k ? row[k] : undefined;
};
const num = (s?: string) => {
  if (s == null) return NaN;
  const t = s.replace(/[₹,\s]|INR|Rs\.?/gi, "");
  if (!t) return NaN;
  return Number(t.replace(/^\((.*)\)$/, "-$1"));
};

/** Dates as Indian banks export them: DD/MM/YYYY, DD-MM-YY, DD Mon YYYY, or ISO. */
export function parseDate(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  m = t.match(/^(\d{1,2})[\s-]([A-Za-z]{3})[a-z]*[\s-,]+(\d{2,4})$/);
  if (m) {
    const mon = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 + 1;
    if (mon < 1) return null;
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${String(mon).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}

export interface ParseReport { txns: Txn[]; skipped: { line: number; reason: string }[]; columns: string[] }

/** Deterministic CSV import. Every row either becomes a transaction or is listed in `skipped` with a reason. */
export function parseStatementCsv(csv: string): ParseReport {
  const res = Papa.parse<Record<string, string>>(csv.trim(), { header: true, skipEmptyLines: true });
  const txns: Txn[] = [];
  const skipped: ParseReport["skipped"] = [];
  res.data.forEach((row, i) => {
    const line = i + 2;
    const d = pick(row, /^(txn |transaction |value )?date$/i) ?? pick(row, /date/i);
    const desc = pick(row, /narration|description|particulars|details|remarks|merchant/i) ?? "";
    const debit = num(pick(row, /withdrawal|debit|dr\b|amount out|paid out/i));
    const credit = num(pick(row, /deposit|credit|cr\b|amount in|paid in/i));
    const amtRaw = pick(row, /^amount( \(inr\))?$/i);
    const drcr = pick(row, /^(dr\/cr|type|cr\/dr)$/i);
    const date = d ? parseDate(d) : null;
    if (!date) return skipped.push({ line, reason: "date not recognised" });
    let amount: number;
    if (!Number.isNaN(debit) && debit !== 0) amount = Math.abs(debit);
    else if (!Number.isNaN(credit) && credit !== 0) amount = -Math.abs(credit);
    else if (amtRaw !== undefined && !Number.isNaN(num(amtRaw))) {
      const a = num(amtRaw);
      amount = drcr ? (/^c/i.test(drcr.trim()) ? -Math.abs(a) : Math.abs(a)) : a;
    } else return skipped.push({ line, reason: "no amount" });
    if (!desc.trim()) return skipped.push({ line, reason: "no description" });
    txns.push({ date, description: desc.trim().replace(/\s+/g, " "), amount: Math.round(amount * 100) / 100 });
  });
  txns.sort((a, b) => a.date.localeCompare(b.date));
  return { txns, skipped, columns: res.meta.fields ?? [] };
}

/** Free-text quick entry: "swiggy 450", "rent 18000 on 1 dec", "salary 85000 credited". */
export function parseQuickEntry(text: string, today = new Date().toISOString().slice(0, 10)): Txn | null {
  const m = text.match(/(.+?)\s+(?:rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)\s*(.*)$/i);
  if (!m) return null;
  const amount = Number(m[2].replace(/,/g, ""));
  if (!amount) return null;
  const rest = m[3] ?? "";
  const credit = /credit|received|salary|refund|cashback/i.test(m[1] + " " + rest);
  const dm = rest.match(/(\d{1,2})\s*([A-Za-z]{3})/);
  let date = today;
  if (dm) {
    const mon = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(dm[2].toLowerCase()) / 3 + 1;
    if (mon >= 1) date = `${today.slice(0, 4)}-${String(mon).padStart(2, "0")}-${dm[1].padStart(2, "0")}`;
  }
  return { date, description: m[1].trim(), amount: credit ? -amount : amount, source: "user" };
}
