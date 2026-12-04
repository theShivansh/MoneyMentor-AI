// Quick visual pass: screenshot each chapter at desktop size.
import { chromium } from "playwright-core";
const BASE = process.env.BASE ?? "http://localhost:3100";
const OUT = process.env.OUT ?? "e2e-shots";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(BASE, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
for (const id of ["note","inflow","leaks","cushion","goals","compound","tax","council"]) {
  await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }), id);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/d-${id}.png` });
}
console.log(JSON.stringify(errors, null, 1));
await browser.close();
