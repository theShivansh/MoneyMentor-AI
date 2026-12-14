/** Seeded RNG (mulberry32) + Box-Muller, so runs are reproducible in tests and in the browser. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number) {
  let spare: number | null = null;
  return (mu: number, sigma: number) => {
    if (spare !== null) { const s = spare; spare = null; return mu + sigma * s; }
    let u = 0, v = 0;
    while (u === 0) u = rand();
    v = rand();
    const mag = Math.sqrt(-2 * Math.log(u));
    spare = mag * Math.sin(2 * Math.PI * v);
    return mu + sigma * mag * Math.cos(2 * Math.PI * v);
  };
}

export interface MonteCarloResult {
  p10: number; p25: number; p50: number; p75: number; p90: number;
  invested: number; mean: number;
  /** Percentile band per year, for the fan chart. */
  bands: { year: number; p10: number; p50: number; p90: number; invested: number }[];
}

/** Port of _monte_carlo: normal monthly returns, SIP added at the start of each month. */
export function monteCarlo(monthlySip: number, years: number, annualReturn: number, volatility: number, nSims = 1200, seed = 42): MonteCarloResult {
  const empty = { p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, invested: 0, mean: 0, bands: [] };
  if (monthlySip <= 0 || years <= 0) return empty;
  const nMonths = years * 12;
  const mu = annualReturn / 12;
  const sig = volatility / Math.sqrt(12);
  const g = gaussian(mulberry32(seed));
  const ends = new Float64Array(nSims);
  const yearly: Float64Array[] = Array.from({ length: years }, () => new Float64Array(nSims));
  for (let s = 0; s < nSims; s++) {
    let corpus = 0;
    for (let m = 0; m < nMonths; m++) {
      corpus = (corpus + monthlySip) * (1 + g(mu, sig));
      if ((m + 1) % 12 === 0) yearly[(m + 1) / 12 - 1][s] = corpus;
    }
    ends[s] = corpus;
  }
  const sorted = Array.from(ends).sort((a, b) => a - b);
  const pick = (arr: number[], q: number) => arr[Math.floor(q * arr.length)];
  const bands = yearly.map((col, i) => {
    const c = Array.from(col).sort((a, b) => a - b);
    return { year: i + 1, p10: pick(c, 0.1), p50: pick(c, 0.5), p90: pick(c, 0.9), invested: monthlySip * 12 * (i + 1) };
  });
  return {
    p10: pick(sorted, 0.1), p25: pick(sorted, 0.25), p50: pick(sorted, 0.5), p75: pick(sorted, 0.75), p90: pick(sorted, 0.9),
    invested: monthlySip * nMonths,
    mean: sorted.reduce((a, b) => a + b, 0) / nSims,
    bands,
  };
}
