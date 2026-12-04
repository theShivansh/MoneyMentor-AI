import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
await p.goto(process.env.BASE ?? "http://localhost:3100", { waitUntil: "networkidle" });
for (const id of ["note","inflow","leaks","cushion","goals","compound","tax","council"]) {
  await p.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }), id);
  await p.waitForTimeout(700);
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2aa"]).analyze();
  for (const v of r.violations) for (const n of v.nodes) console.log(id, v.id, n.target.join(" "), "|", (n.any[0]?.message ?? "").slice(0, 160));
}
await b.close();
