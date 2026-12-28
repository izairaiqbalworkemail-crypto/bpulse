// Browser evidence for the platform's two applications.
//
// It signs in with a real seeded session cookie, so the screenshots show
// authorised data rather than an empty shell. Run against the Vite dev
// servers, which proxy /api to the API on :8080.
//
// Usage:
//   BENCH_TOKEN=... BENCH_ORG=... BENCH_CONVERSATION=... \
//     playwright test browser-evidence.spec.ts

import { test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const OUT = "docs/screenshots/platform";

type Seed = {
  token: string;
  staff_token: string;
  organization_id: string;
  conversation_id: string;
};

const seed: Seed = JSON.parse(readFileSync(process.env.SEED_FILE ?? "/tmp/bench-seed2.json", "utf8"));

async function signIn(page: Page, base: string, token = seed.token) {
  await page.context().addCookies([
    {
      name: "bpulse_session",
      value: token,
      domain: new URL(base).hostname,
      path: "/",
    },
  ]);
  await page.goto(base, { waitUntil: "networkidle" });
}

const widths = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

for (const viewport of widths) {
  test(`client workspace at ${viewport.name}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await signIn(page, "http://localhost:5173");

    await page.getByRole("heading", { name: /where your product stands/i }).waitFor();
    await page.screenshot({ path: `${OUT}/client-today-${viewport.name}.png`, fullPage: true });

    await page.getByRole("button", { name: "Inbox" }).click();
    await page.getByRole("heading", { name: "Conversations" }).waitFor();
    await page.screenshot({ path: `${OUT}/client-inbox-${viewport.name}.png`, fullPage: true });
  });

  test(`studio at ${viewport.name}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await signIn(page, "http://localhost:5174", seed.staff_token);

    await page.getByRole("heading", { name: /what needs attention/i }).waitFor();
    await page.screenshot({ path: `${OUT}/studio-overview-${viewport.name}.png`, fullPage: true });

    await page.getByRole("button", { name: "Enquiries" }).click();
    await page.getByRole("heading", { name: "Enquiries" }).waitFor();
    await page.screenshot({ path: `${OUT}/studio-enquiries-${viewport.name}.png`, fullPage: true });
  });
}

test("sign-in screens render without a session", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("http://localhost:5173", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /sign in to breakthrough pulse/i }).waitFor();
  await page.screenshot({ path: `${OUT}/client-signin-1440.png`, fullPage: true });

  await page.goto("http://localhost:5174", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /staff sign in/i }).waitFor();
  await page.screenshot({ path: `${OUT}/studio-signin-1440.png`, fullPage: true });
});
