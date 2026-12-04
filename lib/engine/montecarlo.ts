/**
 * Seeded Monte Carlo for a monthly SIP. Log-normal monthly returns so that a
 * bad month can never take the corpus below zero, and the same seed always
 * yields the same fan — results are reproducible and testable.
 */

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
  let u = 0;
  while (u === 0) u = rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface MonteCarloInput {
  monthly: number;
  years: number;
  annualReturn: number; // expected arithmetic annual return, e.g. 0.12
  volatility: number; // annual σ, e.g. 0.18
  stepUp?: number;
  sims?: number;
  seed?: number;
}

export interface MonteCarloResult {
  invested: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  mean: number;
  probLoss: number; // share of runs ending below invested
  /** Per-year percentile bands for a fan chart. */
  bands: { year: number; invested: number; p10: number; p50: number; p90: number }[];
}

export function monteCarlo(input: MonteCarloInput): MonteCarloResult {
  const { monthly, years, annualReturn, volatility } = input;
  const sims = input.sims ?? 2000;
  const stepUp = input.stepUp ?? 0;
  const empty: MonteCarloResult = {
    invested: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, mean: 0, probLoss: 0, bands: [],
  };
  if (monthly <= 0 || years <= 0) return empty;

  const rand = mulberry32(input.seed ?? 2027);
  const n = Math.round(years * 12);
  // Convert arithmetic annual mean/σ to monthly log-normal parameters.
  const sigM = volatility / Math.sqrt(12);
  // E[1+r] = exp(μ + σ²/2) = (1+R)^(1/12): expected growth matches R, and the
  // median sits below it (volatility drag) — the honest shape of equity returns.
  const muM = Math.log(1 + annualReturn) / 12 - (sigM * sigM) / 2;

  const yearly: number[][] = Array.from({ length: years }, () => new Array(sims));
  const ends = new Float64Array(sims);
  let invested = 0;

  for (let s = 0; s < sims; s++) {
    let corpus = 0;
    let sip = monthly;
    let paid = 0;
    for (let m = 0; m < n; m++) {
      if (m > 0 && m % 12 === 0) sip *= 1 + stepUp;
      const r = Math.exp(muM + sigM * gaussian(rand)) - 1;
      corpus = (corpus + sip) * (1 + r);
      paid += sip;
      if ((m + 1) % 12 === 0) yearly[(m + 1) / 12 - 1][s] = corpus;
    }
    ends[s] = corpus;
    if (s === 0) invested = paid;
  }

  const sorted = Array.from(ends).sort((a, b) => a - b);
  const q = (arr: number[], p: number) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))];
  let sum = 0;
  let losses = 0;
  for (const v of sorted) {
    sum += v;
    if (v < invested) losses++;
  }

  let paidByYear = 0;
  let sip = monthly;
  const bands = yearly.map((col, i) => {
    for (let k = 0; k < 12; k++) paidByYear += sip;
    sip *= 1 + stepUp;
    const c = col.slice().sort((a, b) => a - b);
    return { year: i + 1, invested: paidByYear, p10: q(c, 0.1), p50: q(c, 0.5), p90: q(c, 0.9) };
  });

  return {
    invested,
    p10: q(sorted, 0.1),
    p25: q(sorted, 0.25),
    p50: q(sorted, 0.5),
    p75: q(sorted, 0.75),
    p90: q(sorted, 0.9),
    mean: sum / sims,
    probLoss: losses / sims,
    bands,
  };
}
