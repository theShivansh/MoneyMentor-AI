import { RULES, TRAINING } from "./training";
import type { Txn } from "./types";

export function tokens(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
    .filter((t) => t.length > 1 && !["upi", "pos", "neft", "imps", "ach", "payment", "order", "online", "bill"].includes(t));
}

/** Multinomial Naive Bayes with light additive smoothing (alpha 0.05), trained once at module load (≈150 rows). */
export class NaiveBayes {
  private prior = new Map<string, number>();
  private counts = new Map<string, Map<string, number>>();
  private totals = new Map<string, number>();
  private vocab = new Set<string>();
  constructor(rows: [string, string][], private alpha = 0.05) {
    for (const [text, label] of rows) this.learn(text, label);
  }
  learn(text: string, label: string) {
    this.prior.set(label, (this.prior.get(label) ?? 0) + 1);
    const c = this.counts.get(label) ?? new Map<string, number>();
    for (const t of tokens(text)) {
      c.set(t, (c.get(t) ?? 0) + 1);
      this.totals.set(label, (this.totals.get(label) ?? 0) + 1);
      this.vocab.add(t);
    }
    this.counts.set(label, c);
  }
  /** Returns labels ranked by posterior probability (softmax of log scores). */
  predict(text: string): { label: string; p: number }[] {
    const toks = tokens(text).filter((t) => this.vocab.has(t));
    const n = [...this.prior.values()].reduce((a, b) => a + b, 0);
    const V = this.vocab.size;
    const scores = [...this.prior.entries()].map(([label, cnt]) => {
      const c = this.counts.get(label)!;
      const tot = this.totals.get(label) ?? 0;
      let s = Math.log(cnt / n);
      for (const t of toks) s += Math.log(((c.get(t) ?? 0) + this.alpha) / (tot + this.alpha * V));
      return { label, s };
    });
    const max = Math.max(...scores.map((x) => x.s));
    const z = scores.reduce((a, x) => a + Math.exp(x.s - max), 0);
    return scores.map((x) => ({ label: x.label, p: Math.exp(x.s - max) / z })).sort((a, b) => b.p - a.p);
  }
  knownTokens(text: string) { return tokens(text).filter((t) => this.vocab.has(t)).length; }
}

let model: NaiveBayes | null = null;
export const getModel = () => (model ??= new NaiveBayes(TRAINING));

/** Rule first, then model; below 0.3 posterior or with no known words it falls back to Other. */
export function categorise(txn: Txn, userRules: Record<string, string> = {}): Txn {
  if (txn.amount < 0) return { ...txn, category: /salary|sal cr|payroll/i.test(txn.description) ? "Income" : "Transfers in", confidence: 1, source: "rule" };
  const key = merchantKey(txn.description);
  if (userRules[key]) return { ...txn, category: userRules[key], confidence: 1, source: "user" };
  for (const [re, cat] of RULES) if (re.test(txn.description)) return { ...txn, category: cat, confidence: 0.97, source: "rule" };
  const m = getModel();
  if (m.knownTokens(txn.description) === 0) return { ...txn, category: "Other", confidence: 0, source: "model" };
  const [top] = m.predict(txn.description);
  return top.p < 0.3
    ? { ...txn, category: "Other", confidence: top.p, source: "model" }
    : { ...txn, category: top.label, confidence: top.p, source: "model" };
}

/** Stable merchant key: drop refs, digits and rail prefixes, keep the first two words. */
export function merchantKey(desc: string): string {
  return tokens(desc.replace(/\b(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{6,}\b/g, " ")).slice(0, 2).join(" ") || desc.toLowerCase().slice(0, 16);
}
