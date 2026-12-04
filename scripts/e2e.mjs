// End-to-end walkthrough in real Chrome. Usage: BASE=http://localhost:3000 node scripts/e2e.mjs
// Runs keyless (rules-engine) mode unless the server has GROQ_API_KEY.
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) pageErrors.push(m.text()); });

await page.goto(BASE, { waitUntil: "networkidle" });

// 1. First paint
check("hero headline renders", await page.getByRole("heading", { level: 1 }).isVisible());
check("WebGL rosette canvas present", (await page.locator("canvas").count()) >= 1);

// 2. Guided rail follows scroll
await page.locator("#tax").scrollIntoViewIfNeeded();
await page.waitForTimeout(600);
const current = await page.locator('nav[aria-label="Chapters"] [aria-current="step"]').innerText();
check("rail marks the chapter in view", /state takes/.test(current), current.replace(/\s+/g, " "));
const wash = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--wash").trim());
check("paper wash changes per chapter", wash === "#e8dcd1", wash);

// 3. Editing income flows into later chapters
await page.locator("#note").scrollIntoViewIfNeeded();
const income = page.getByLabel("What reached your bank account last month?");
await income.fill("120000");
await income.blur();
await page.locator("#inflow").scrollIntoViewIfNeeded();
const keepLine = await page.locator("#inflow p.display").innerText();
check("income edit recomputes 'of every ₹100' line", /₹\d+/.test(keepLine), keepLine);

// 4. Expense editing
await page.locator("#leaks").scrollIntoViewIfNeeded();
const before = await page.locator("#leaks").getByRole("button", { name: /^Remove / }).count();
await page.getByRole("button", { name: "Add an expense" }).click();
const after = await page.locator("#leaks").getByRole("button", { name: /^Remove / }).count();
check("add expense adds a row", after === before + 1, `${before} → ${after}`);
await page.locator("#leaks").getByRole("button", { name: "Remove New expense" }).click();
check("remove expense removes it", (await page.locator("#leaks").getByRole("button", { name: /^Remove / }).count()) === before);

// 5. Friction: forecast sealed until a guess is locked
await page.locator("#compound").scrollIntoViewIfNeeded();
const lock = page.getByRole("button", { name: "Lock my guess and show the forecast" });
check("forecast is sealed before guessing", await lock.isDisabled());
check("no fan chart before guessing", (await page.locator("#compound svg[role=img]").count()) === 0);
const slider = page.getByLabel("Your guess");
await slider.focus();
for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
check("guess unlocks the button", await lock.isEnabled());
await lock.click();
await page.waitForTimeout(800);
check("fan chart appears after guess", (await page.locator("#compound svg[role=img]").count()) === 1);
const verdict = await page.locator("#compound p.display").innerText();
check("verdict compares guess with median", /You guessed/.test(verdict), verdict);
await page.screenshot({ path: `${OUT}/flow-compound-revealed.png` });

// 6. Tax regime comparison
await page.locator("#tax").scrollIntoViewIfNeeded();
const taxLine = await page.locator("#tax p.display").innerText();
check("tax chapter names the cheaper regime", /regime saves you|cost the same/.test(taxLine), taxLine);

// 7. Council (keyless engine or live)
await page.locator("#council").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Convene the council|Run the council again/ }).click();
await page.getByRole("heading", { name: "Your 90 days" }).waitFor({ timeout: 90_000 });
const sealsDone = await page.locator("#council .sr-only", { hasText: /finished|used fallback/ }).count();
check("all five agents report back", sealsDone === 5, `${sealsDone}/5`);
await page.locator("#council details summary").first().click();
check("agent receipts are inspectable", await page.locator("#council details[open] pre").first().isVisible());
await page.screenshot({ path: `${OUT}/flow-council-plan.png`, fullPage: false });

// 8. Friction: hold to sign
const sign = page.getByRole("button", { name: "Sign the promise" });
await sign.scrollIntoViewIfNeeded();
await sign.click({ delay: 200 }); // a tap is not enough
check("a short tap does not sign", await sign.isVisible());
const box = await sign.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.waitForTimeout(1500);
await page.mouse.up();
await page.getByText(/^Signed \d/).first().waitFor({ timeout: 3000 });
check("holding signs the promise", true);
await page.screenshot({ path: `${OUT}/flow-signed.png` });

// 9. Download plan
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download plan" }).click()]);
const path = await dl.path();
const { readFileSync } = await import("node:fs");
const md = readFileSync(path, "utf8");
check("downloaded plan contains the promise", /I promise to pay myself ₹/.test(md), dl.suggestedFilename());

// 10. Persistence: reload, hero shows signed promise
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(500);
const heroCaption = await page.locator("#note figcaption").innerText();
check("signature survives reload", /^Signed/.test(heroCaption), heroCaption);

// 11. Advisor chat
await page.getByRole("button", { name: "Ask MoneyMentor" }).click();
await page.getByRole("button", { name: "Should I pick the old or new tax regime?" }).click();
await page.getByRole("dialog").getByText(/regime (costs|saves)|regime/i).nth(1).waitFor({ timeout: 60_000 });
const reply = await page.getByRole("dialog").locator("div.mr-6").last().innerText();
check("advisor answers a tax question", /regime/i.test(reply), reply.slice(0, 120));
await page.screenshot({ path: `${OUT}/flow-advisor.png` });
await page.keyboard.press("Escape");
await page.getByRole("dialog").waitFor({ state: "detached", timeout: 3000 }).catch(() => {});
check("Escape closes the advisor", (await page.getByRole("dialog").count()) === 0);

// 12. Accessibility scan (WCAG 2.1 AA rules)
const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
check("axe: no serious or critical WCAG violations", serious.length === 0, serious.map((v) => `${v.id}(${v.nodes.length})`).join(", "));
if (axe.violations.length) console.log("axe (all):", axe.violations.map((v) => `${v.id}:${v.impact}:${v.nodes.length}`).join(" | "));

// 13. Mobile layout
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await m.goto(BASE, { waitUntil: "networkidle" });
await m.screenshot({ path: `${OUT}/m-note.png` });
const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check("mobile: no horizontal overflow", !overflow);
await m.locator("#leaks").scrollIntoViewIfNeeded();
await m.waitForTimeout(500);
await m.screenshot({ path: `${OUT}/m-leaks.png` });
const strip = await m.locator("div.fixed.inset-x-0.top-0").innerText();
check("mobile: now/next strip shows chapter", /Where it goes/.test(strip), strip.replace(/\s+/g, " "));

// 14. API guards
const bad = await page.request.post(`${BASE}/api/council`, { data: { profile: { income: -1 } } });
check("API rejects invalid profile with 422", bad.status() === 422);
const badChat = await page.request.post(`${BASE}/api/chat`, { data: {} });
check("chat API rejects empty body with 422", badChat.status() === 422);

check("no uncaught page errors", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
