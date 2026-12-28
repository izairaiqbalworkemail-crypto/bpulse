/* eslint-disable @typescript-eslint/no-require-imports -- Uses local Playwright installation via NODE_PATH. */
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { Client } = require("pg"),
  { chromium } = require("playwright");
const { createSessionToken } = require("../../src/lib/security/studio-auth.ts");
const launch = process.env.QA_MISSION_007 === "1";
const origin = launch ? "http://localhost:3367" : "http://localhost:3366",
  dir = process.env.D;
assert.equal(
  process.env.DATABASE_URL,
  launch
    ? "postgres://postgres@127.0.0.1:55526/m007_dev"
    : "postgres://postgres@127.0.0.1:55526/m006_dev"
);
const email = "fieldwork-delivery@example.test",
  title = "Fieldwork visit reservations",
  report = [];
const shots = path.resolve(
  launch
    ? "docs/screenshots/mission-007/journey"
    : "docs/screenshots/mission-006/journey"
);
const db = new Client({ connectionString: process.env.DATABASE_URL });
async function first(sql, args) {
  return (await db.query(sql, args)).rows[0];
}
async function until(task) {
  for (let i = 0; i < 40; i++) {
    const r = await task();
    if (r) return r;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw Error("Expected persisted result did not appear.");
}
function verified(name) {
  report.push(name);
  console.log(name);
  fs.writeFileSync(
    path.join(dir, "engagement.json"),
    JSON.stringify(report, null, 2)
  );
}
async function go(page, url) {
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
}
async function submit(page, button, fields = {}) {
  const control = page
    .getByRole("button", { name: button, exact: true })
    .first();
  const form = control.locator("xpath=ancestor::form");
  if (!(await control.isVisible())) {
    await form.evaluate((el) => {
      let p = el.parentElement;
      while (p) {
        if (p.tagName === "DETAILS") p.open = true;
        p = p.parentElement;
      }
    });
  }
  for (const [key, value] of Object.entries(fields)) {
    const input = form.locator('[name="' + key + '"]').first();
    if ((await input.getAttribute("type")) === "checkbox")
      await input.setChecked(value);
    else if ((await input.evaluate((el) => el.tagName)) === "SELECT")
      await input.selectOption(value);
    else await input.fill(value);
  }
  await control.click();
}
async function run() {
  await db.connect();
  const browser = await chromium.launch();
  try {
    const seed = JSON.parse(fs.readFileSync(path.join(dir, "seed.json")));
    const demo = require("node:http").createServer((req, res) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      fs.createReadStream(path.join(__dirname, "fixtures/booking.html")).pipe(
        res
      );
    });
    await new Promise((resolve, reject) =>
      demo.once("error", reject).listen(3368, "127.0.0.1", resolve)
    );
    browser.on("disconnected", () => demo.close());
    const client = await browser.newContext(),
      staff = await browser.newContext(),
      other = await browser.newContext();
    await staff.addCookies([
      {
        url: origin,
        name: "bpulse-studio-dev",
        value: createSessionToken("staff@example.test"),
      },
    ]);
    await other.addCookies([
      {
        url: origin,
        name: "pulse-client-dev",
        value: seed.cookies["pulse-client-dev:grace"],
      },
    ]);
    const a = await staff.newPage(),
      c = await client.newPage(),
      g = await other.newPage();
    a.on("dialog", (d) => d.accept());
    for (const p of [a, c, g]) p.setDefaultTimeout(20000);
    const data = {
      type: "contact",
      requestId: "mission006-fieldwork-journal",
      email,
      name: "Robin Ellis",
      build: "Make it easy to reserve and reschedule a studio visit.",
    };
    const res = await c.request.post(origin + "/api/contact", { data });
    assert(res.ok());
    const id = (await res.json()).id;
    verified("Enquiry persisted through the intake endpoint");
    const mails = () =>
      fs.existsSync(path.join(dir, "mail"))
        ? fs
            .readFileSync(path.join(dir, "mail"), "utf8")
            .trim()
            .split("\n")
            .filter(Boolean)
            .map((x) => JSON.parse(x))
        : [];
    async function login() {
      const offset = mails().length;
      await c.request.post(origin + "/api/workspace/request", {
        headers: { origin },
        data: { email },
      });
      const link = await until(() =>
        mails()
          .slice(offset)
          .filter((m) => [].concat(m.to).includes(email))
          .reverse()
          .map(
            (m) =>
              (m.text ?? "").match(
                /http:\/\/localhost:336[67]\/workspace\/verify#[0-9a-f]{64}/
              )?.[0]
          )
          .find(Boolean)
      );
      await go(c, link);
      await c
        .getByRole("button", { name: "Verify and open workspace" })
        .click();
      await c.waitForURL("**/workspace");
      if (launch) {
        assert.equal(
          (
            await c.request.post(origin + "/api/workspace/verify", {
              headers: { origin },
              data: { token: link.split("#")[1] },
            })
          ).status(),
          400
        );
      }
    }
    await login();
    verified("Captured access email redeemed in Chromium");
    if (launch) {
      await require("./verify-kept.cjs")(db, id, origin);
      verified(
        "Protected sync reconciles the signed Kept project, removes and restores its representative"
      );
    }
    let project = await first(
      "select e.id from engagements e join engagement_requests r on r.engagement_id=e.id where r.submission_id=$1",
      [id]
    );
    if (!project) {
      await go(a, origin + "/admin/clients");
      await submit(a, "Create project", {
        submissionId: id,
        organizationName: "Fieldwork test studio",
        ...(launch
          ? { keptProjectRef: "ad700000-0000-4000-8000-000000000003" }
          : {}),
        name: title,
        stage: "active",
        summary: "Online reservations for studio visits.",
      });
      project = await until(() =>
        first("select id from engagements where name=$1", [title])
      );
    }
    const root = origin + "/admin/projects/" + project.id,
      work = origin + "/workspace/projects/" + project.id;
    if (launch) {
      await go(g, work);
      assert(!(await g.locator("main").innerText()).includes(title));
    }
    verified("Staff created the project and linked its enquiry");
    await go(a, root + "/people");
    await submit(a, "Save engineers", {
      engineer: "Aneeb Iqbal",
      role: "Delivery lead",
      responsibility: "Booking flow and release review",
    });
    await until(() =>
      first(
        "select name from engagement_engineers where engagement_id=$1 and role='Delivery lead'",
        [project.id]
      )
    );
    await go(c, work);
    await c
      .getByText("Booking flow and release review", { exact: true })
      .waitFor();
    verified(
      "Assigned engineer and project responsibility visible to customer"
    );
    async function publish(segment, button, fields, table, match, existing) {
      const query = () =>
        first(
          "select id from " +
            table +
            " where engagement_id=$1 and " +
            match +
            "=$2",
          [project.id, existing]
        );
      if (!(await query())) {
        await go(a, root + "/" + segment);
        await submit(a, button, fields);
        await until(query);
      }
      return (await query()).id;
    }
    await publish(
      "milestones",
      "Add milestone",
      {
        title: "Test the visit calendar",
        status: "active",
        targetAt: "2027-01-15",
      },
      "milestones",
      "title",
      "Test the visit calendar"
    );
    await go(c, work + "/roadmap");
    await c.getByText("Test the visit calendar", { exact: true }).waitFor();
    verified("Published roadmap and calendar commitment read by customer");
    const update = await publish(
      "updates",
      "Save draft",
      {
        title: "Visit calendar is ready",
        engineerName: "Aneeb Iqbal",
        changed: "Visitors can choose an available weekday and reserve a time.",
        clientCanTest: "Book a visit and reschedule it.",
      },
      "project_updates",
      "title",
      "Visit calendar is ready"
    );
    if (
      (await first("select status from project_updates where id=$1", [update]))
        .status === "draft"
    ) {
      await go(a, root + "/updates");
      await a
        .locator("summary")
        .filter({ hasText: "Visit calendar is ready" })
        .click();
      await a.getByRole("button", { name: "Publish", exact: true }).click();
      await until(() =>
        first(
          "select id from project_updates where id=$1 and status='published'",
          [update]
        )
      );
    }
    await go(c, work + "/updates");
    await c
      .getByText("Visit calendar is ready", { exact: true })
      .first()
      .waitFor();
    verified("Draft published and displayed in the project journal");
    await c.getByRole("link", { name: "Ask a question" }).first().click();
    await c
      .locator("#message")
      .fill("Can I reschedule a confirmed studio visit?");
    await c.getByRole("button", { name: "Send message" }).click();
    await until(() =>
      first(
        "select id from conversation_messages where submission_id=$1 and body like 'Can I reschedule%' ",
        [id]
      )
    );
    await go(a, origin + "/admin/conversations/" + id);
    await a.getByRole("button", { name: /^(Reply|Reply again)$/ }).click();
    await a
      .locator("textarea:visible")
      .last()
      .fill(
        "Yes. Open your visit and choose Reschedule to select another slot."
      );
    await a.getByRole("button", { name: "Publish reply" }).click();
    await until(() =>
      first(
        "select id from conversation_messages where submission_id=$1 and sender_type='studio'",
        [id]
      )
    );
    await c.reload();
    await c
      .getByText(/Yes\. Open your visit/)
      .first()
      .waitFor();
    verified(
      "Contextual question and staff reply persisted in the conversation"
    );
    const demoPage = await client.newPage();
    await go(demoPage, "http://127.0.0.1:3368/");
    const screenshot = await demoPage.screenshot();
    await demoPage.getByRole("button", { name: "15:30" }).click();
    await demoPage.locator("#save").click();
    assert.match(
      await demoPage.locator("#choice").textContent(),
      /Visit confirmed/
    );
    await demoPage.close();
    await go(a, root + "/documents");
    const previousVersion = (
      await first(
        "select max(version) as n from project_documents where engagement_id=$1 and name=$2",
        [project.id, "Booking calendar.png"]
      )
    ).n;
    await a.locator("#doc-file").setInputFiles({
      name: "Booking calendar.png",
      mimeType: "image/png",
      buffer: screenshot,
    });
    await a.getByRole("button", { name: "Upload", exact: true }).click();
    const doc = await until(() =>
      first(
        "select id,status,version from project_documents where engagement_id=$1 and name=$2 and version>$3 order by version desc limit 1",
        [project.id, "Booking calendar.png", previousVersion || 0]
      )
    );
    assert.equal(doc.status, "quarantined");
    const file = origin + "/api/workspace/documents/" + doc.id + "?preview=1";
    assert.equal((await c.request.get(file)).status(), 404);
    await go(a, root + "/documents");
    await a
      .locator("article")
      .filter({ hasText: "Version " + doc.version })
      .filter({ hasText: "Booking calendar.png" })
      .getByRole("button", { name: "Clear for client", exact: true })
      .first()
      .click();
    await until(async () => (await c.request.get(file)).status() === 200);
    assert.equal((await g.request.get(file)).status(), 404);
    if (launch) {
      const download = await c.request.get(file.split("?")[0]);
      assert.equal(download.status(), 200);
      assert(screenshot.equals(await download.body()));
      assert.equal((await g.request.get(file.split("?")[0])).status(), 404);
      verified(
        "Private download matches original bytes and rejects other customer"
      );
    }
    verified(
      "Booking demo confirmed a visit; cleared screenshot is private to the project"
    );
    const delivery = await publish(
      "deliverables",
      "Create deliverable",
      {
        title: "Booking calendar",
        summary: "Choose and confirm a studio visit.",
      },
      "deliverables",
      "title",
      "Booking calendar"
    );
    const version = () =>
      first(
        "select * from deliverable_versions where deliverable_id=$1 order by version desc limit 1",
        [delivery]
      );
    async function release(n) {
      await go(a, root + "/deliverables");
      await a
        .getByText("Submit a new version", { exact: true })
        .first()
        .click();
      await submit(a, "Submit for review", {
        notes:
          n === 1
            ? "Choose a weekday and confirm a studio visit."
            : "Rescheduling now retains the selected visit date.",
        reviewGuide: "Confirm a time and then reschedule the visit.",
        demoUrl: "http://127.0.0.1:3368/",
        screenshotId: doc.id,
      });
      await until(async () => (await version())?.version === n);
    }
    if (!(await version())) await release(1);
    if (
      (await version()).status === "submitted" &&
      (await version()).version === 1
    ) {
      await go(c, work + "/deliverables");
      const [preview] = await Promise.all([
        client.waitForEvent("page"),
        c.getByRole("link", { name: "Open latest build" }).click(),
      ]);
      await preview.locator("#save").click();
      assert.match(
        await preview.locator("#choice").textContent(),
        /Visit confirmed/
      );
      await preview.close();
      await c.getByRole("button", { name: "Review delivery" }).click();
      await c
        .getByRole("button", { name: "Request changes", exact: true })
        .click();
      await c
        .locator("dialog[open] textarea")
        .fill("Please retain the selected day when rescheduling a visit.");
      await c.getByRole("button", { name: "Send request" }).click();
      await until(async () => (await version()).status === "changes_requested");
    }
    verified("Customer requested changes on version 1");
    if ((await version()).version === 1) await release(2);
    if ((await version()).status !== "approved") {
      await go(c, work + "/deliverables");
      await c.getByRole("button", { name: "Review delivery" }).click();
      await c
        .getByRole("button", { name: "Approve version 2", exact: true })
        .click();
      await c.getByRole("button", { name: "Confirm approval" }).click();
      await until(async () => (await version()).status === "approved");
    }
    await go(c, work + "/deliverables");
    await c
      .getByText(/Approval recorded/)
      .first()
      .waitFor();
    await c.screenshot({ path: path.join(shots, "approved-version.png") });
    verified("Customer approved version 2 with version 1 feedback retained");
    await publish(
      "decisions",
      "Save decision",
      { decision: "Keep weekday studio visits", publish: "on" },
      "decision_records",
      "decision",
      "Keep weekday studio visits"
    );
    await publish(
      "handbook",
      "Save article",
      {
        title: "Managing visits",
        slug: "managing-visits",
        body: "Choose an available weekday. Confirm a time. Use Reschedule to change your visit.",
        publish: "on",
      },
      "knowledge_articles",
      "title",
      "Managing visits"
    );
    await publish(
      "handover",
      "Add item",
      {
        area: "documentation",
        label: "Booking instructions",
        status: "transferred",
        instructions: "Use the published handbook to manage visits.",
      },
      "handover_items",
      "label",
      "Booking instructions"
    );
    for (const [segment, content] of [
      ["decisions", "Keep weekday studio visits"],
      ["handbook", "Managing visits"],
      ["handover", "Booking instructions"],
    ]) {
      await go(c, work + "/" + segment);
      await c.getByText(content, { exact: true }).first().waitFor();
    }
    verified("Decision, handbook and transferred handover visible");
    await go(g, work);
    assert(!(await g.locator("main").innerText()).includes(title));
    verified("Second customer denied access");
    if (launch) {
      await c.getByRole("button", { name: "Sign out" }).first().click();
      await c.getByRole("heading", { name: "Open your workspace" }).waitFor();
      assert.equal((await c.request.get(file)).status(), 401);
      verified("Signed out and lost access to private file");
    } else await client.clearCookies();
    await login();
    await go(c, work + "/deliverables");
    await c
      .getByText(/Approval recorded/)
      .first()
      .waitFor();
    verified("Returning customer sees the approval after signing in again");
  } finally {
    await browser.close();
    await db.end();
  }
}
fs.mkdirSync(shots, { recursive: true });
run().catch((e) => {
  console.error(
    e.message.replace(/[0-9a-f]{40,}/g, "[redacted]").slice(0, 750)
  );
  process.exitCode = 1;
});
