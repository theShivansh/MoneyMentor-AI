const full = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹1,23,456 — Indian digit grouping. */
export function inr(n: number): string {
  if (!Number.isFinite(n)) return "₹—";
  const sign = n < 0 ? "−" : "";
  return `${sign}₹${full.format(Math.round(Math.abs(n)))}`;
}

/** ₹1.2 L, ₹3.45 Cr, ₹48.5 K — for headlines where precision is noise. */
export function inrShort(n: number): string {
  if (!Number.isFinite(n)) return "₹—";
  const sign = n < 0 ? "−" : "";
  const a = Math.abs(n);
  const trim = (x: number, d: number) => x.toFixed(d).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
  if (a >= 1e7) return `${sign}₹${trim(a / 1e7, 2)} Cr`;
  if (a >= 1e5) return `${sign}₹${trim(a / 1e5, 2)} L`;
  if (a >= 1e3) return `${sign}₹${trim(a / 1e3, 1)} K`;
  return `${sign}₹${Math.round(a)}`;
}

export function pct(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return "—";
  return `${n.toFixed(digits)}%`;
}

export function months(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n < 1) return `${Math.round(n * 30)} days`;
  const r = Math.round(n * 10) / 10;
  return `${r} ${r === 1 ? "month" : "months"}`;
}
