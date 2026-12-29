// Cross-browser, accessibility and keyboard verification.
//
// Run: CLIENT_URL=http://127.0.0.1:5175 STUDIO_URL=http://127.0.0.1:5176 \
//        npx playwright test tests/e2e/verification.spec.ts
//
// Requires a seeded database (cmd/devseed) and both dev servers running.

import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const CLIENT_URL = process.env.CLIENT_URL ?? "http://127.0.0.1:5175";
const STUDIO_URL = process.env.STUDIO_URL ?? "http://127.0.0.1:5176";

type Seed = { token: string; staff_token: string };
const seed: Seed = JSON.parse(
  readFileSync(process.env.SEED_FILE ?? "/tmp/bpulse-seed.json", "utf8"),
);

async function signIn(page: Page, base: string, token: string) {
  await page.context().addCookies([
    { name: "bpulse_session", value: token, domain: new URL(base).hostname, path: "/" },
  ]);
  await page.goto(base, { waitUntil: "networkidle" });
}

// ── Cross-browser smoke: the two shells render with real data ────────

test("client workspace renders", async ({ page }) => {
  await signIn(page, CLIENT_URL, seed.token);
  await expect(page.getByRole("heading", { name: /where your product stands/i })).toBeVisible();
  // The review spotlight is driven by a real pending review in the seed.
  await expect(page.getByRole("button", { name: /review now/i })).toBeVisible();
});

test("studio renders", async ({ page }) => {
  await signIn(page, STUDIO_URL, seed.staff_token);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("client project workroom renders journal, documents and decisions", async ({ page }) => {
  await signIn(page, CLIENT_URL, seed.token);
  await page.getByRole("button", { name: "Projects" }).first().click();
  await page
    .locator("article", { hasText: "Atlas Design System" })
    .getByRole("button", { name: /open project/i })
    .click();
  await expect(page.getByRole("heading", { name: "Atlas Design System" })).toBeVisible();
  await expect(page.getByText("Deliverables").first()).toBeVisible();
  await expect(page.getByText("Journal").first()).toBeVisible();
  await expect(page.getByText("Decisions").first()).toBeVisible();
});

// ── Accessibility scans (chromium only: axe needs one engine) ────────

test("axe: client Today has no serious violations", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "axe runs once, on chromium");
  await signIn(page, CLIENT_URL, seed.token);
  await page.waitForTimeout(800);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious,
    serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join("\n"),
  ).toEqual([]);
});

test("axe: client project workroom has no serious violations", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "axe runs once, on chromium");
  await signIn(page, CLIENT_URL, seed.token);
  await page.getByRole("button", { name: "Projects" }).first().click();
  await page
    .locator("article", { hasText: "Atlas Design System" })
    .getByRole("button", { name: /open project/i })
    .click();
  await page.waitForTimeout(800);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious,
    serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join("\n"),
  ).toEqual([]);
});

test("axe: studio delivery queue has no serious violations", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "axe runs once, on chromium");
  await signIn(page, STUDIO_URL, seed.staff_token);
  await page.getByRole("button", { name: "Delivery" }).first().click();
  await page.waitForTimeout(800);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious,
    serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join("\n"),
  ).toEqual([]);
});

// ── Keyboard-only journey ────────────────────────────────────────────

test("keyboard-only: palette navigates to a project", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Meta+K is intercepted by the WebKit test shell");
  await signIn(page, CLIENT_URL, seed.token);
  await page.keyboard.press(process.platform === "darwin" ? "Meta+k" : "Control+k");
  await expect(page.getByRole("dialog", { name: /go to/i })).toBeVisible();
  await page.keyboard.type("atlas");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Atlas Design System" })).toBeVisible();
});

test("keyboard-only: tab reaches the review action", async ({ page }) => {
  await signIn(page, CLIENT_URL, seed.token);
  // Tab until the spotlight's Review button has focus; bounded attempts.
  let focused = "";
  for (let i = 0; i < 40 && !/review now/i.test(focused); i++) {
    await page.keyboard.press("Tab");
    focused = (await page.evaluate(() => document.activeElement?.textContent ?? "")) || "";
  }
  expect(focused).toMatch(/review now/i);
});
