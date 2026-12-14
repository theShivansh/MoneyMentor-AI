/** Measures the Spend ML on this machine: parse + categorise + insights, sample and a 5,000-row statement. */
import { readFileSync } from "node:fs";
import { analyzeSpend, parseStatementCsv } from "../src/lib/spend";

const csv = readFileSync(new URL("../public/sample/statement.csv", import.meta.url), "utf8");
const lines = csv.trim().split("\n");
const big = [lines[0], ...Array.from({ length: Math.ceil(5000 / (lines.length - 1)) }, (_, k) =>
  lines.slice(1).map((l) => l.replace(/\/(\d{4})/, (_, y) => `/${Number(y) - (k % 3)}`))).flat()].slice(0, 5001).join("\n");

function bench(label: string, text: string, runs = 20) {
  analyzeSpend(parseStatementCsv(text).txns); // warm-up (JIT, model build)
  const ts: number[] = [];
  for (let i = 0; i < runs; i++) { const t0 = performance.now(); analyzeSpend(parseStatementCsv(text).txns); ts.push(performance.now() - t0); }
  ts.sort((a, b) => a - b);
  console.log(`${label}: rows=${text.split("\n").length - 1} median=${ts[runs >> 1].toFixed(1)}ms p90=${ts[Math.floor(runs * 0.9)].toFixed(1)}ms`);
}
const c0 = performance.now(); await import("../src/lib/spend/categorise").then((m) => m.getModel()); console.log(`model build (cold): ${(performance.now() - c0).toFixed(1)}ms`);
bench("sample statement", csv);
bench("5,000-row statement", big, 10);
console.log(`heap used: ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB`);
