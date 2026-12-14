/** Python's round(): half to even. Used so ported engines match the original app to the rupee. */
export function pyRound(x: number, digits = 0): number {
  const m = 10 ** digits;
  const v = x * m;
  const f = Math.floor(v);
  const diff = v - f;
  const EPS = 1e-9;
  let r: number;
  if (Math.abs(diff - 0.5) < EPS) r = f % 2 === 0 ? f : f + 1;
  else r = Math.round(v);
  return r / m;
}

/** Mirrors Python f"{x:,.0f}" (western grouping, half-even). */
export function westernInt(x: number): string {
  const r = pyRound(x);
  const s = Math.abs(r).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (r < 0 || Object.is(r, -0) && x < 0 ? "-" : "") + s;
}

/** Indian grouping for the UI: 1234567 -> "12,34,567". */
export function indianInt(x: number): string {
  const r = Math.round(x);
  const neg = r < 0;
  const s = Math.abs(r).toString();
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3 : last3;
  return (neg ? "-" : "") + grouped;
}

export const inr = (x: number) => `₹${indianInt(x)}`;

/** Compact Indian units: ₹4.2L, ₹1.3Cr. */
export function inrShort(x: number): string {
  const a = Math.abs(x);
  const sign = x < 0 ? "-" : "";
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)}Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(1)}L`;
  if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1)}k`;
  return `${sign}₹${a.toFixed(0)}`;
}

/** Python f"{x:.1f}" / ".0f" with half-even. */
export const pyFixed = (x: number, d: number) => pyRound(x, d).toFixed(d);
