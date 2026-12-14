/** Writes public/sample/statement.csv: 4 months of made-up transactions in an HDFC-like layout. */
import { writeFileSync } from "node:fs";

let s = 20261212;
const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const rows: [string, string, number, number][] = [];
const d = (y: number, m: number, day: number) => `${String(day).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;

const months: [number, number][] = [[2026, 8], [2026, 9], [2026, 10], [2026, 11]];
for (const [y, m] of months) {
  rows.push([d(y, m, 1), "NEFT CR-ACME TECH PVT LTD-SALARY", 0, 75000]);
  rows.push([d(y, m, 2), "UPI/NOBROKER/RENT PAYMENT", 18000, 0]);
  rows.push([d(y, m, 3), "ACH D-GROWW MUTUAL FUND SIP", 5000, 0]);
  rows.push([d(y, m, 5), "NETFLIX SUBSCRIPTION", 649, 0]);
  rows.push([d(y, m, 7), "SPOTIFY PREMIUM", 119, 0]);
  rows.push([d(y, m, 9), "JIO PREPAID RECHARGE", 349, 0]);
  rows.push([d(y, m, 12), "BESCOM ELECTRICITY BILL", Math.round(1400 + rnd() * 900), 0]);
  rows.push([d(y, m, 15), "ACT FIBERNET BROADBAND", 799, 0]);
  rows.push([d(y, m, 20), "CULT FIT MEMBERSHIP", 1499, 0]);
  for (let i = 0; i < 9; i++) rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["UPI/SWIGGY/ORDER", "UPI/ZOMATO/ORDER", "UPI/EATSURE"]), Math.round(220 + rnd() * 480), 0]);
  for (let i = 0; i < 6; i++) rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["UPI/BLINKIT", "UPI/ZEPTO", "POS DMART READY", "UPI/BIGBASKET"]), Math.round(500 + rnd() * 1400), 0]);
  for (let i = 0; i < 7; i++) rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["UBER TRIP", "UPI/RAPIDO BIKE", "OLA CABS RIDE", "METRO CARD RECHARGE"]), Math.round(90 + rnd() * 380), 0]);
  for (let i = 0; i < 3; i++) rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["POS STARBUCKS", "CHAAYOS", "BARBEQUE NATION"]), Math.round(250 + rnd() * 1200), 0]);
  for (let i = 0; i < 2; i++) rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["AMAZON PAY INDIA", "FLIPKART ORDER", "MYNTRA FASHION"]), Math.round(600 + rnd() * 2400), 0]);
  rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), pick(["BOOKMYSHOW MOVIE", "PVR CINEMAS"]), Math.round(400 + rnd() * 500), 0]);
  rows.push([d(y, m, 1 + Math.floor(rnd() * 28)), "ATM CASH WITHDRAWAL", 2000, 0]);
}
// One spike for the anomaly detector, one yearly renewal.
rows.push([d(2026, 10, 18), "UPI/ZOMATO/ORDER PARTY", 4850, 0]);
rows.push([d(2026, 9, 22), "AMAZON PRIME MEMBERSHIP", 1499, 0]);
rows.push([d(2026, 11, 26), "APOLLO PHARMACY", 860, 0]);
rows.push([d(2026, 11, 27), "MAKEMYTRIP BOOKING GOA", 9400, 0]);

const iso = (x: string) => x.split("/").reverse().join("-");
rows.sort((a, b) => iso(a[0]).localeCompare(iso(b[0])));
const csv = ["Date,Narration,Withdrawal Amt.,Deposit Amt.", ...rows.map(([dt, n, w, c]) => `${dt},"${n}",${w || ""},${c || ""}`)].join("\n");
writeFileSync(new URL("../public/sample/statement.csv", import.meta.url), csv + "\n");
console.log(`wrote ${rows.length} rows`);
