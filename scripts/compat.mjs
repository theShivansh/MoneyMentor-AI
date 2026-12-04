// Device-matrix compatibility pass. Usage: BASE=http://localhost:3000 node scripts/compat.mjs
// For every device: layout fits, navigation and primary actions are reachable, tap targets
// meet WCAG 2.2 (24 px minimum), text stays readable, the advisor sheet fits the screen,
// and the page throws no errors. A second pass runs with WebGL disabled to prove the SVG fallback.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? "e2e-shots/compat";
mkdirSync(OUT, { recursive: true });

export const DEVICES = [
  { name: "Galaxy S8 (360×740)", w: 360, h: 740, dpr: 3, mobile: true },
  { name: "iPhone SE (375×667)", w: 375, h: 667, dpr: 2, mobile: true },
  { name: "iPhone 15 Pro (393×852)", w: 393, h: 852, dpr: 3, mobile: true },
  { name: "Pixel 8 (412×915)", w: 412, h: 915, dpr: 2.6, mobile: true },
  { name: "iPad Mini portrait (768×1024)", w: 768, h: 1024, dpr: 2, mobile: true },
  { name: "iPad landscape (1024×768)", w: 1024, h: 768, dpr: 2, mobile: true },
  { name: "Laptop (1280×800)", w: 1280, h: 800, dpr: 1, mobile: false },
  { name: "Desktop (1440×900)", w: 1440, h: 900, dpr: 1, mobile: false },
  { name: "Full HD (1920×1080)", w: 1920, h: 1080, dpr: 1, mobile: false },
  { name: "QHD (2560×1440)", w: 2560, h: 1440, dpr: 1, mobile: false },
];

const CHAPTERS = ["note", "inflow", "leaks", "cushion", "goals", "compound", "tax", "council"];
const rows = [];

async function run(label, launchArgs) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: launchArgs });
  for (const d of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, isMobile: d.mobile, hasTouch: d.mobile });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(BASE, { waitUntil: "networkidle" });
    const issues = [];

    // Every chapter: no sideways scroll at any point in the story.
    for (const id of CHAPTERS) {
      await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }), id);
      await page.waitForTimeout(120);
      // Against the device width: on mobile a too-wide element silently widens the layout viewport.
      const over = await page.evaluate((w) => document.documentElement.scrollWidth - w, d.w);
      if (over > 1) issues.push(`overflow ${over}px in ${id}`);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);

    // Guided navigation for this width.
    const railVisible = await page.locator('nav[aria-label="Chapters"]').isVisible();
    const stripVisible = await page.locator("div.fixed.inset-x-0.top-0.lg\\:hidden").isVisible();
    if (d.w >= 1024 && !railVisible) issues.push("desktop rail hidden");
    if (d.w < 1024 && !stripVisible) issues.push("mobile now/next strip hidden");

    // The note: WebGL canvas or SVG fallback must be present.
    const art = await page.locator('canvas[role="img"], svg[role="img"][aria-label*="guilloch"]').count();
    if (!art) issues.push("no rosette (canvas or SVG)");

    // Hero CTA reachable without horizontal scroll.
    const cta = await page.getByRole("link", { name: "Start reading" }).boundingBox();
    if (!cta || cta.x + cta.width > d.w) issues.push("Start reading button off-screen");

    // Tap targets (WCAG 2.2 SC 2.5.8: at least 24×24 CSS px), visible controls only.
    const small = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, summary")) {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        if (!r.width || !r.height || s.visibility === "hidden" || el.closest(".sr-only")) continue;
        const inline = s.display === "inline" && el.tagName === "A"; // inline text links are exempt
        if (!inline && (r.width < 24 || r.height < 24)) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      return out;
    });
    if (small.length) issues.push(`small targets: ${small.slice(0, 4).join("; ")}${small.length > 4 ? ` (+${small.length - 4})` : ""}`);

    // Readable text: no visible paragraph or label below 12 px.
    const tiny = await page.evaluate(() =>
      [...document.querySelectorAll("p, li, label, span, dt, dd, figcaption")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && el.textContent.trim() && parseFloat(getComputedStyle(el).fontSize) < 12 && !el.closest(".sr-only,svg");
      }).length,
    );
    if (tiny) issues.push(`${tiny} text elements under 12px`);

    // Advisor sheet fits the screen and closes.
    await page.getByRole("button", { name: "Ask MoneyMentor" }).click();
    const sheet = await page.getByRole("dialog").boundingBox();
    if (!sheet || sheet.width > d.w + 1 || sheet.x < -1) issues.push("advisor sheet wider than screen");
    await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });

    // Friction still works: lock a guess with the keyboard on this device.
    await page.locator("#compound").scrollIntoViewIfNeeded();
    const g = page.getByLabel("Your guess");
    if (await g.count()) {
      await g.focus();
      await page.keyboard.press("ArrowRight");
      await page.getByRole("button", { name: "Lock my guess and show the forecast" }).click();
    }
    await page.waitForTimeout(400);
    if ((await page.locator("#compound svg[role=img]").count()) !== 1) issues.push("forecast did not reveal");
    const chart = await page.locator("#compound svg[role=img]").boundingBox();
    if (chart && chart.x + chart.width > d.w + 1) issues.push("fan chart overflows");

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const slug = d.name.replace(/[^\w]+/g, "-").replace(/-+$/, "");
    if (label === "webgl") await page.screenshot({ path: `${OUT}/${slug}.png` });
    if (errors.length) issues.push(`errors: ${errors.slice(0, 2).join(" | ")}`);
    rows.push({ pass: label, device: d.name, ok: issues.length === 0, issues });
    console.log(`${issues.length ? "FAIL" : "PASS"}  [${label}] ${d.name}${issues.length ? "  — " + issues.join(" · ") : ""}`);
    await ctx.close();
  }
  await browser.close();
}

await run("webgl", ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
await run("no-webgl", ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"]);
const failed = rows.filter((r) => !r.ok);
console.log(`\n${rows.length - failed.length}/${rows.length} device runs passed`);
process.exit(failed.length ? 1 : 0);
