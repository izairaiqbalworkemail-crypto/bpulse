import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

test.skip(process.env.P003_DISPOSABLE !== "1", "writes to disposable fixtures only");

async function signIn(page: Page, staff = false) {
  const url = new URL((staff ? process.env.STUDIO_URL : process.env.CLIENT_URL)!);
  if (url.hostname !== "127.0.0.1" || url.protocol !== "http:") throw Error("loopback only");
  const seed = JSON.parse(readFileSync(process.env.SEED_FILE!, "utf8"));
  await page.context().addCookies([{
    name: "bpulse_session", value: staff ? seed.staff_token : seed.token,
    domain: url.hostname, path: "/",
  }]);
  await page.goto(url.href);
}

async function checkDialog(page: Page, engine: string) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // Check the settled dialog, including its backdrop, after the opening fade.
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations()
      .filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime))
      .map(a => a.finished));
  });
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 820 });
    await expect.poll(() => dialog.evaluate(el =>
      Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - innerWidth)
    )).toBeLessThanOrEqual(1);
    if (engine === "chromium" && (width === 390 || width === 1440)) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter(v => ["critical","serious"].includes(v.impact!))
        .map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
    }
  }
}

test("cancel pending invitation from Studio", async ({ page, browserName }) => {
  await signIn(page, true);
  const email = randomUUID() + "@example.invalid";
  await page.getByRole("button", { name: "Clients", exact: true }).first().click();
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByText("Send invitation", { exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.locator("summary", { hasText: "Pending invitations" }).click();
  const item = page.locator("li", { hasText: email });
  await item.getByText("Cancel invitation").click();
  await checkDialog(page, browserName);
  await dialog.getByRole("button", { name: "Cancel invitation" }).click();
  await expect(dialog).toBeHidden();
  await expect(item).toHaveCount(0);
});

test("create a structured request in a conversation", async ({ page, browserName }) => {
  await signIn(page);
  await page.getByRole("button", { name: /^Inbox/ }).first().click();
  await page.getByRole("button", { name: "Create request" }).first().click();
  const dialog = page.getByRole("dialog");
  const outcome = "Review navigation " + randomUUID();
  await dialog.getByLabel("Requested outcome").fill(outcome);
  await dialog.getByLabel("Acceptance criteria").fill("Tab through all sections.");
  await checkDialog(page, browserName);
  await dialog.getByRole("button", { name: "Send request" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator(".msg__body", { hasText: outcome })).toBeVisible();
});
