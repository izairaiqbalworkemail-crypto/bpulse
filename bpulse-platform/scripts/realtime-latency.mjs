#!/usr/bin/env node
// Two browser contexts: studio publishes a delivery, client sees it; client
// requests changes, studio queue updates. Local only.
import { chromium } from "@playwright/test";

const clientUrl = process.env.CLIENT_URL ?? "http://127.0.0.1:5175";
const studioUrl = process.env.STUDIO_URL ?? "http://127.0.0.1:5176";

async function signIn(page, email) {
  await page.getByLabel(/email/i).fill(email);
  await page.getByRole("button", { name: /send|continue|email me|sign in/i }).click();
  const token = page.getByLabel(/token|code|link/i);
  await token.waitFor({ timeout: 15000 });
  // Development sign-in fills the catcher token when it arrives.
  for (let i = 0; i < 20; i++) {
    if ((await token.inputValue()).trim()) break;
    await page.waitForTimeout(300);
  }
  await page.getByRole("button", { name: /verify|continue|open/i }).click();
  await page.getByText(/Today|Overview|Where your product/i).first().waitFor({ timeout: 15000 });
}

const browser = await chromium.launch();
const client = await browser.newContext();
const studio = await browser.newContext();
const clientPage = await client.newPage();
const studioPage = await studio.newPage();

await clientPage.goto(clientUrl);
await studioPage.goto(studioUrl);
await signIn(clientPage, "elena@northwind.example");
await signIn(studioPage, "aneeb@bpulse.example");

await clientPage.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Projects" }).click();
await clientPage.getByRole("button", { name: /Open/i }).first().click();
await clientPage.getByText("Deliverables").waitFor();

await studioPage.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Projects" }).click();
await studioPage.locator("tr", { hasText: "Atlas Design System" }).getByRole("button", { name: "Open" }).click();
await studioPage.getByRole("button", { name: "New deliverable" }).waitFor();

const title = `Live delivery ${Date.now()}`;
await studioPage.getByRole("button", { name: /New deliverable|Create deliverable|Add deliverable/i }).click();
await studioPage.getByLabel("Title").fill(title);
await studioPage.getByLabel(/What changed/i).fill("A live collaboration check with enough detail to submit.");
const publishedAt = Date.now();
await studioPage.getByRole("button", { name: /Submit version/i }).click();

await clientPage.locator(".deliverable__title", { hasText: title }).waitFor({ timeout: 15000 });
const clientSawMs = Date.now() - publishedAt;

await clientPage.locator(".deliverable", { hasText: title }).getByRole("button", { name: "Request changes" }).click();
await clientPage.getByLabel("What should change").fill("Please revise the empty state before we approve.");
const requestedAt = Date.now();
await clientPage.getByRole("button", { name: "Send to the studio" }).click();

await studioPage.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Delivery" }).click();
await studioPage.getByRole("tab", { name: /changes requested/i }).click().catch(() => undefined);
await studioPage.locator(".queue-row__title", { hasText: title }).waitFor({ timeout: 15000 });
const studioSawMs = Date.now() - requestedAt;

console.log(JSON.stringify({ title, clientSawMs, studioSawMs }, null, 2));
await browser.close();
if (clientSawMs > 5000 || studioSawMs > 5000) process.exit(2);
