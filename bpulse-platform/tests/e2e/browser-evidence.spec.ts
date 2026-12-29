// Browser evidence for the platform's two applications.
//
// It signs in with a real seeded session cookie, so the screenshots show
// authorised data rather than an empty shell. Run against the Vite dev
// servers, which proxy /api to the API on :8080.
//
// These are evidence, not assertions: the only claim is that the named
// heading rendered, which is what makes a screenshot meaningful.
//
// Usage:
//   go run ./services/platform/cmd/devseed
//   npx playwright test tests/e2e/browser-evidence.spec.ts

import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const OUT = "docs/screenshots/platform";
const CLIENT_URL = process.env.CLIENT_URL ?? "http://127.0.0.1:5173";
const STUDIO_URL = process.env.STUDIO_URL ?? "http://127.0.0.1:5174";

type Seed = {
  token: string;
  staff_token: string;
  organization_id: string;
  conversation_id: string;
};

const seed: Seed = JSON.parse(
  readFileSync(process.env.SEED_FILE ?? "/tmp/bpulse-seed.json", "utf8"),
);

const widths = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 800 },
  { name: "390", width: 390, height: 844 },
];

async function signIn(page: Page, base: string, token: string) {
  await page.context().addCookies([
    { name: "bpulse_session", value: token, domain: new URL(base).hostname, path: "/" },
  ]);
  await page.goto(base, { waitUntil: "networkidle" });
}

/** Below 1024px the rail is a drawer, and the rail itself is still in the DOM. */
async function navigate(page: Page, label: string, width: number) {
  if (width < 1024) {
    const opener = page.getByRole("button", { name: "Open navigation" });
    if (await opener.isVisible().catch(() => false)) {
      await opener.click();
      await page.waitForTimeout(200);
    }
    await page.locator(".drawer__panel").getByRole("button", { name: label }).first().click();
  } else {
    await page.getByRole("button", { name: label }).first().click();
  }
  await page.waitForTimeout(400);
}

for (const viewport of widths) {
  test(`client workspace at ${viewport.name}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await signIn(page, CLIENT_URL, seed.token);

    await expect(page.getByRole("heading", { name: /where your product stands/i })).toBeVisible();
    await page.screenshot({ path: `${OUT}/client-today-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Inbox", viewport.width);
    await expect(page.getByRole("heading", { name: "Conversations" })).toBeVisible();
    await page.screenshot({ path: `${OUT}/client-inbox-${viewport.name}.png`, fullPage: true });

    await page.getByRole("button", { name: /checkout migration/i }).first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/client-conversation-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Projects", viewport.width);
    await expect(page.getByRole("heading", { name: "Your projects" })).toBeVisible();
    await page.screenshot({ path: `${OUT}/client-projects-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Account", viewport.width);
    await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
    await page.screenshot({ path: `${OUT}/client-account-${viewport.name}.png`, fullPage: true });
  });

  test(`studio at ${viewport.name}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await signIn(page, STUDIO_URL, seed.staff_token);

    await expect(page.getByRole("heading", { name: /what needs attention/i })).toBeVisible();
    await page.screenshot({ path: `${OUT}/studio-overview-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Inbox", viewport.width);
    await expect(page.getByRole("heading", { name: /client conversations/i })).toBeVisible();
    await page.screenshot({ path: `${OUT}/studio-inbox-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Clients", viewport.width);
    await expect(page.getByRole("heading", { name: /client contacts/i })).toBeVisible();
    await page.screenshot({ path: `${OUT}/studio-clients-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Projects", viewport.width);
    await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
    await page.screenshot({ path: `${OUT}/studio-projects-${viewport.name}.png`, fullPage: true });

    await navigate(page, "Operations", viewport.width);
    await expect(page.getByRole("heading", { name: /intake and access/i })).toBeVisible();
    await page.screenshot({ path: `${OUT}/studio-operations-${viewport.name}.png`, fullPage: true });
  });
}

test("sign-in screens render without a session", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto(CLIENT_URL, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /^sign in$/i })).toBeVisible();
  await page.screenshot({ path: `${OUT}/client-signin-1440.png`, fullPage: true });

  await page.goto(STUDIO_URL, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /studio sign in/i })).toBeVisible();
  await page.screenshot({ path: `${OUT}/studio-signin-1440.png`, fullPage: true });
});
