// Local visual inspection harness. Not part of the suite: it exists so a
// change can be looked at before it is claimed to work.
import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";

const seed = JSON.parse(readFileSync("/tmp/bpulse-seed.json", "utf8"));
const out = process.argv[2] ?? "/tmp/shots";
mkdirSync(out, { recursive: true });

const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 800 },
  { name: "390", width: 390, height: 844 },
];

const only = process.argv[3];
const browser = await chromium.launch();

async function shoot(base, token, label, steps) {
  for (const size of sizes) {
    if (only && only !== size.name) continue;
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: 2,
    });
    await context.addCookies([
      { name: "bpulse_session", value: token, domain: "127.0.0.1", path: "/" },
    ]);
    const page = await context.newPage();
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(String(err)));

    try {
      await page.goto(base, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);

      for (const step of steps) {
        if (step.click) {
          // Below 1024px the rail is a drawer, and the rail itself is still in
          // the DOM, so the click has to be scoped to whatever is visible.
          const role = step.role ?? "button";
          const inPage = page.getByRole(role, { name: step.click }).first();
          if (await inPage.isVisible().catch(() => false)) {
            await inPage.click();
          } else {
            const opener = page.getByRole("button", { name: "Open navigation" });
            if (await opener.isVisible().catch(() => false)) {
              await opener.click();
              await page.waitForTimeout(300);
            }
            await page.locator(".drawer__panel").getByRole(role, { name: step.click }).first().click();
          }
          await page.waitForTimeout(700);
        }
        if (step.wait) await page.waitForTimeout(step.wait);
        await page.screenshot({
          path: `${out}/${label}-${size.name}.png`,
          fullPage: step.fullPage ?? false,
        });
      }
    } catch (error) {
      console.log(`[${label}-${size.name}] FAILED: ${String(error).split("\n")[0]}`);
      await page.screenshot({ path: `${out}/${label}-${size.name}-error.png` }).catch(() => {});
    }

    if (errors.length) console.log(`[${label}-${size.name}] console:`, errors.slice(0, 3));
    await context.close();
  }
}

await shoot("http://127.0.0.1:5173", seed.token, "client-today", [{}]);
await shoot("http://127.0.0.1:5173", seed.token, "client-inbox", [{ click: "Inbox" }]);
await shoot("http://127.0.0.1:5173", seed.token, "client-inbox-detail", [
  { click: "Inbox" },
  { click: "Checkout migration — weekly" },
]);
await shoot("http://127.0.0.1:5173", seed.token, "client-project-detail", [
  { click: "Projects" },
  { click: "Open project" },
]);
await shoot("http://127.0.0.1:5173", seed.token, "client-knowledge-article", [
  { click: "Knowledge" },
  { click: "How a delay is recorded" },
]);
await shoot("http://127.0.0.1:5173", seed.token, "client-projects", [{ click: "Projects" }]);
await shoot("http://127.0.0.1:5173", seed.token, "client-knowledge", [{ click: "Knowledge" }]);
await shoot("http://127.0.0.1:5173", seed.token, "client-account", [{ click: "Account" }]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-overview", [{}]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-inbox", [{ click: "Inbox" }]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-clients", [{ click: "Clients" }]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-projects", [{ click: "Projects" }]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-project-detail", [
  { click: "Projects" },
  { click: "Open" },
]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-delivery", [{ click: "Delivery" }]);
await shoot("http://127.0.0.1:5174", seed.staff_token, "studio-operations", [{ click: "Operations" }]);

await browser.close();
console.log("done ->", out);
