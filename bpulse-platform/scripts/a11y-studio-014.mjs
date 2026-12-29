#!/usr/bin/env node
/**
 * Recapture studio screenshots after a real staff sign-in.
 * Does not print tokens. Fails if the studio shell did not open.
 */
import { chromium, firefox, webkit } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs/screenshots/mission-014");
const STUDIO = "http://127.0.0.1:5176";
const API = "http://127.0.0.1:8081";
mkdirSync(join(OUT, "after"), { recursive: true });

async function latestToken(email) {
  const mail = await (await fetch(`${API}/api/v1/dev/mail?email=${encodeURIComponent(email)}`)).json();
  const text = mail.messages?.[0]?.text ?? "";
  const match = text.match(/token=([A-Za-z0-9._~-]+)/);
  if (!match) throw new Error("mail catcher did not return a token");
  return match[1];
}

async function signIn(page) {
  await page.goto(STUDIO, { waitUntil: "networkidle" });
  let previous = "";
  try {
    previous = await latestToken("aneeb@bpulse.example");
  } catch {
    previous = "";
  }
  await page.getByLabel(/email/i).fill("aneeb@bpulse.example");
  await page.getByRole("button", { name: "Send sign in link" }).click();
  await page.getByLabel("Token").waitFor({ timeout: 15000 });
  let token = "";
  for (let i = 0; i < 30 && !token; i++) {
    await page.waitForTimeout(250);
    try {
      const next = await latestToken("aneeb@bpulse.example");
      if (next && next !== previous) token = next;
    } catch {
      token = "";
    }
  }
  if (!token) throw new Error("sign-in token missing");
  await page.getByLabel("Token").fill(token);
  await page.getByRole("button", { name: "Verify and open studio" }).click();
  await page.getByRole("heading", { name: "What needs attention" }).waitFor({ timeout: 15000 });
}

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
  await page.waitForTimeout(400);
  const heading = (await page.getByRole("heading", { level: 1 }).first().textContent()) ?? "";
  if (/sign in/i.test(heading)) throw new Error("refusing to screenshot a sign-in token form");
  await page.screenshot({ path: join(OUT, "after", `${name}-${width}.png`), fullPage: true });
}

async function openNav(page, name) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const button = page.getByRole("button", { name, exact: true }).first();
  if (await button.isVisible().catch(() => false)) {
    await button.click();
    return;
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name, exact: true }).first().click();
}

const browser = await chromium.launch();
const context = await browser.newContext();
const studio = await context.newPage();
await signIn(studio);
for (const [name, nav] of [
  ["studio-overview", "Overview"],
  ["studio-inbox", "Inbox"],
  ["studio-clients", "Clients"],
  ["studio-projects", "Projects"],
  ["studio-delivery", "Delivery"],
  ["studio-knowledge", "Knowledge"],
  ["studio-operations", "Operations"],
]) {
  await openNav(studio, nav);
  await shot(studio, name, 1440);
  await shot(studio, name, 390);
}
const axe = await new AxeBuilder({ page: studio }).analyze();
await browser.close();

const findings = [];
for (const [engine, launcher] of [
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const b = await launcher.launch();
  const ctx = await b.newContext();
  const page = await ctx.newPage();
  await signIn(page);
  const results = await new AxeBuilder({ page }).analyze();
  findings.push({
    label: `${engine} studio overview`,
    serious: results.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.length })),
  });
  await b.close();
}

const previous = JSON.parse(readFileSync(join(OUT, "axe.json"), "utf8"));
previous.findings = previous.findings.filter((item) => !/studio overview/.test(item.label));
previous.findings.push({
  label: "chromium studio overview",
  serious: axe.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.length })),
});
previous.findings.push(...findings);
previous.studio_recapture = "signed-in studio views recaptured after the first pass photographed the token form";
writeFileSync(join(OUT, "axe.json"), JSON.stringify(previous, null, 2));
console.log("STUDIO SHOTS OK");
