#!/usr/bin/env node
/**
 * Mission 014 accessibility and screenshot sweep.
 * Run from bpulse-platform so Playwright resolves.
 * Signs in through the Token field and the development mail catcher.
 * Does not print tokens.
 */
import { chromium, firefox, webkit } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs/screenshots/mission-014");
const CLIENT = "http://127.0.0.1:5175";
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

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, "after", `${name}-${width}.png`), fullPage: true });
}

async function signIn(page, base, email) {
  await page.goto(base, { waitUntil: "networkidle" });
  let previous = "";
  try {
    previous = await latestToken(email);
  } catch {
    previous = "";
  }
  await page.getByLabel(/email/i).fill(email);
  await page.getByRole("button", { name: /Email me a link|Send sign in link/ }).click();
  await page.getByLabel("Token").waitFor({ timeout: 15000 });
  let token = "";
  for (let i = 0; i < 30 && !token; i++) {
    await page.waitForTimeout(250);
    try {
      const next = await latestToken(email);
      if (next && next !== previous) token = next;
    } catch {
      token = "";
    }
  }
  if (!token) throw new Error("sign-in token missing");
  await page.getByLabel("Token").fill(token);
  await page.getByRole("button", { name: /Open workspace|Verify and open studio/ }).click();
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 15000 });
  const heading = (await page.getByRole("heading", { level: 1 }).first().textContent()) ?? "";
  if (/sign in/i.test(heading)) throw new Error("sign-in did not open the workspace");
}

async function openNav(page, name) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const button = page.getByRole("button", { name, exact: true }).first();
  if (await button.isVisible().catch(() => false)) {
    await button.click();
    return;
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("button", { name: "Open navigation" }).first();
  if (await menu.isVisible().catch(() => false)) {
    await menu.click();
    await page.getByRole("button", { name, exact: true }).first().click();
  }
}

async function openProject(page, name) {
  await openNav(page, "Projects");
  const back = page.getByRole("button", { name: "All projects" });
  if (await back.isVisible().catch(() => false)) await back.click();
  const card = page.locator("article").filter({ hasText: name, visible: true }).first();
  await card.getByRole("button", { name: /Open project/ }).click();
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 15000 });
}

const findings = [];
const interactions = [];

async function axe(page, label) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  findings.push({
    label,
    serious: serious.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.length })),
  });
}

function note(label, ok, detail) {
  interactions.push({ label, ok, detail });
}

const browser = await chromium.launch();

const clientSignIn = await browser.newContext();
const clientSignInPage = await clientSignIn.newPage();
await clientSignInPage.goto(CLIENT, { waitUntil: "networkidle" });
await shot(clientSignInPage, "client-signin", 1440);
await shot(clientSignInPage, "client-signin", 390);
await clientSignIn.close();

const studioSignIn = await browser.newContext();
const studioSignInPage = await studioSignIn.newPage();
await studioSignInPage.goto(STUDIO, { waitUntil: "networkidle" });
await shot(studioSignInPage, "studio-signin", 1440);
await shot(studioSignInPage, "studio-signin", 390);
await studioSignIn.close();

const clientContext = await browser.newContext();
const client = await clientContext.newPage();
await signIn(client, CLIENT, "elena@northwind.example");
for (const [name, nav] of [
  ["client-today", "Today"],
  ["client-inbox", "Inbox"],
  ["client-projects", "Projects"],
  ["client-knowledge", "Knowledge"],
  ["client-account", "Account"],
]) {
  await openNav(client, nav);
  await shot(client, name, 1440);
  await shot(client, name, 390);
}

await openProject(client, "Atlas Design System");
await shot(client, "client-workroom-atlas", 1440);
await shot(client, "client-workroom-atlas", 390);
await axe(client, "chromium client workroom");

await openProject(client, /Mobile/);
await shot(client, "client-workroom-mobile-handover", 1440);
await shot(client, "client-workroom-mobile-handover", 390);

await client.setViewportSize({ width: 1440, height: 900 });
await openNav(client, "Today");
await axe(client, "chromium client today");
await client.emulateMedia({ forcedColors: "active" });
await axe(client, "chromium client today forced-colors");
await client.emulateMedia({ forcedColors: "none" });

await openNav(client, "Knowledge");
await client.setViewportSize({ width: 390, height: 844 });
await client.waitForTimeout(300);
const overflow = await client.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
note("knowledge overflow at 390", overflow <= 2, `scrollWidth excess ${overflow}px`);

await client.setViewportSize({ width: 390, height: 844 });
await client.getByRole("button", { name: "Open navigation" }).click();
const drawer = client.getByRole("dialog", { name: "Navigation" });
note("mobile navigation opens", await drawer.isVisible(), "drawer");
await client.keyboard.press("Escape");
note("mobile navigation closes on Escape", !(await drawer.isVisible().catch(() => false)), "escape");

await client.setViewportSize({ width: 1440, height: 900 });
await openNav(client, "Today");
await client.keyboard.press("Tab");
const skip = await client.evaluate(() => document.activeElement?.textContent ?? "");
note("first tab reaches a focusable control", skip.length > 0, skip.slice(0, 80));

await client.keyboard.press("Meta+K");
const palette = client.getByRole("dialog", { name: "Go to" });
const paletteOpen = await palette.isVisible().catch(() => false);
if (!paletteOpen) await client.keyboard.press("Control+K");
note("command palette opens", await palette.isVisible(), "dialog Go to");
await client.keyboard.press("Escape");
note("command palette closes on Escape", !(await palette.isVisible().catch(() => false)), "escape");

await openNav(client, "Inbox");
const thread = client.locator("button, a").filter({ hasText: /.+/ }).nth(0);
const conversation = client.getByRole("button").filter({ hasText: /./ }).first();
if (await client.getByLabel("Message").count()) {
  note("composer already visible", true, "message field");
} else {
  const row = client.locator("[data-conversation], .thread, .inbox-row, button").filter({ hasText: /./ });
  if (await row.count()) await row.first().click();
}
const composer = client.getByRole("textbox", { name: "Message", exact: true });
note("composer is labelled Message", await composer.count() > 0, "aria-label Message");
if (await composer.count()) {
  await composer.focus();
  note("composer accepts keyboard focus", await composer.evaluate((el) => el === document.activeElement), "focus");
}

const studioContext = await browser.newContext();
const studio = await studioContext.newPage();
await signIn(studio, STUDIO, "aneeb@bpulse.example");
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
await axe(studio, "chromium studio overview");
await studio.setViewportSize({ width: 390, height: 844 });
await openNav(studio, "Delivery");
const studioOverflow = await studio.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
note("studio delivery overflow at 390", studioOverflow <= 8, `scrollWidth excess ${studioOverflow}px`);
await browser.close();

for (const [engine, launcher] of [
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const b = await launcher.launch();
  const ctx = await b.newContext();
  const page = await ctx.newPage();
  await signIn(page, CLIENT, "elena@northwind.example");
  await axe(page, `${engine} client today`);
  await page.emulateMedia({ forcedColors: "active" });
  await axe(page, `${engine} client today forced-colors`);
  const staffCtx = await b.newContext();
  const staff = await staffCtx.newPage();
  await signIn(staff, STUDIO, "aneeb@bpulse.example");
  await axe(staff, `${engine} studio overview`);
  await b.close();
}

writeFileSync(join(OUT, "axe.json"), JSON.stringify({ findings, interactions }, null, 2));
const serious = findings.flatMap((f) => f.serious.map((v) => `${f.label}: ${v.id}`));
const failed = interactions.filter((item) => !item.ok).map((item) => item.label);
console.log("AXE", serious.length ? serious.join(" | ") : "no serious or critical violations");
console.log("INTERACTIONS", failed.length ? failed.join(" | ") : "recorded checks passed");
console.log("SHOTS OK");
