// Synthetic local fixtures only. Both probes persist records.
const fs = require("node:fs");
if (process.env.P002_DISPOSABLE !== "1" || !process.env.SEED_FILE) {
  throw new Error(
    "Set P002_DISPOSABLE=1 and SEED_FILE for the disposable local stack"
  );
}
const seed = JSON.parse(fs.readFileSync(process.env.SEED_FILE, "utf8"));
const local = (key) => {
  const port = Number(process.env[key]);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Set " + key + " to a loopback port");
  return "http://127.0.0.1:" + port;
};
const { chromium } = require("playwright");
const dir =
  fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "p002-journey-")
  ) + "/";
console.log("Private video directory", dir);
const host = local("CLIENT_PORT"),
  api = local("API_PORT") + "/api/v1/";
const multi = process.env.P003_ROLES === "1";
const studio = local("STUDIO_PORT") + (multi ? "/studio/" : "");
const run = Date.now().toString().slice(-9),
  email = "robin" + run + "@customer.example",
  name = "Wayfinding " + run,
  file = "Roadmap " + run,
  title = "Mobile roadmap",
  decision = "Show a proposed date";
const btn = (p, name) => p.getByRole("button", { name, exact: true }).first(),
  click = async (p, label) => {
    console.log(label);
    await btn(p, label).click();
  },
  fill = (p, label, text) => p.getByLabel(label).first().fill(text),
  pause = (ms) => new Promise((r) => setTimeout(r, ms));
const mail = async () =>
  (
    await (
      await fetch(api + "dev/mail?email=" + encodeURIComponent(email))
    ).json()
  ).messages;
let browser, s, c, d, founder, administrator, engineer;
const issued = new Set();
async function staffLogin(email, role) {
  const p = await make(false),
    base = local("STUDIO_PORT") + "/api/v1/";
  const response = await p.request.post(base + "auth/request-link", {
    data: { email, kind: "staff" },
  });
  if (!response.ok())
    throw Error("staff link unavailable " + response.status());
  const messages = (
    await (
      await p.request.get(base + "dev/mail?email=" + encodeURIComponent(email))
    ).json()
  ).messages;
  const token = messages[0]?.text.match(/token=([\w.~_-]+)/)?.[1];
  if (!token) throw Error("missing staff link");
  await p.goto(local("STUDIO_PORT") + "/verify?kind=staff&token=" + token);
  if (p.url().includes("token")) throw Error("credential not stripped");
  await click(p, "Verify and sign in");
  await p.waitForURL(studio);
  const grants = (
    await (await p.request.get(base + "admin/organizations")).json()
  ).organizations;
  if (!grants?.some((x) => x.id === seed.organization_id && x.role === role))
    throw Error("wrong role " + role);
  const session = await (await p.request.get(base + "auth/session")).json();
  if (!session.email || issued.has(session.email))
    throw Error("duplicate session");
  issued.add(session.email);
  if (role !== "founder" && (await p.request.get(base + "admin/overview")).ok())
    throw Error("unscoped overview");
  await btn(p, "Projects").waitFor();
  return p;
}
function act(page) {
  s = page;
  d = s.getByRole("dialog");
}

async function shot(p, name) {
  await pause(400);
  await p.screenshot({ path: dir + name + ".png" });
}
async function submit(label) {
  if (label) await click(d, label);
  else await d.locator("button[type=submit]").click();
  await d.waitFor({ state: "hidden" });
  await pause(350);
}
async function room(page) {
  await click(page, "Projects");
  await page
    .locator("article", { hasText: name })
    .getByRole("button", { name: /open/i })
    .click();
  await page.getByRole("heading", { name }).waitFor();
}
async function section(label) {
  await click(c.getByRole("navigation", { name: "Product Room" }), label);
  await pause(380);
}
async function make(staff) {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    recordVideo: { dir, size: { width: 1366, height: 900 } },
  });
  if (staff)
    await ctx.addCookies([
      {
        name: "bpulse_session",
        value: seed.staff_token,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => console.log("Page error", e.message.slice(0, 100)));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log("HTTP", r.status());
  });
  return p;
}
(async () => {
  browser = await chromium.launch();
  c = await make(false);
  if (multi) {
    founder = await staffLogin("aneeb@bpulse.example", "founder");
    administrator = await staffLogin("tomas@bpulse.example", "admin");
    engineer = await staffLogin("priya@bpulse.example", "staff");
    act(administrator);
  } else {
    act(await make(true));
    await s.goto(studio);
  }

  await click(s, "Clients");
  await click(s, "Add contact");
  await fill(d, "Name", "Robin Ellis");
  await fill(d, "Email", email);
  await submit();
  await click(s, "Invite");
  await fill(d, "Email", email);
  await submit("Send invitation");
  const token = (await mail())
    .map((m) => m.text)
    .join(" ")
    .match(/token=([\w.~_-]+)/)?.[1];
  if (!token) throw Error("missing local invitation");
  await c.goto(host + "/accept?token=" + token);
  if (c.url().includes("token")) throw Error("credential not stripped");
  await shot(c, "accept");
  await click(c, "Accept invitation and verify email");
  await btn(c, "Projects").waitFor();
  if (multi) act(founder);
  await click(s, "Projects");
  await click(s, "New project");
  await fill(d, "Name", name);
  await fill(
    d,
    "Summary",
    "Help customers distinguish target dates from confirmed commitments."
  );
  await d.getByLabel("Stage").selectOption("active");
  await submit("Create project");
  for (const [person, role] of [
    [email, "stakeholder"],
    [multi ? "priya@bpulse.example" : "marcus@northwind.example", "engineer"],
  ]) {
    await click(s, "Add member");
    await fill(d, "Email", person);
    if (person === email) await fill(d, "Name", "Robin Ellis");
    await d.getByLabel("Role").selectOption(role);
    await submit("Grant access");
  }
  await room(c);
  await shot(c, "empty");
  if (multi) {
    act(engineer);
    await click(s, "Projects");
    await s.reload();
    const projectRow = s.locator("tr", { hasText: name });
    await projectRow.getByRole("button", { name: /open/i }).click();
    if (await btn(s, "Add member").isVisible())
      throw Error("engineer received lead permissions");
  }
  await click(s, "Add milestone");
  await fill(d, "Milestone title", "Mobile schedule");
  await fill(
    d,
    "Business objective",
    "Reduce uncertainty about delivery dates."
  );
  await fill(d, "Acceptance criteria", "Both date labels fit on a phone.");
  await d.getByLabel("Responsible person").selectOption({ index: 1 });
  await fill(d, "Target date", "2027-02-04");
  await submit("Publish milestone");
  await click(s, "Publish update");
  await fill(d, "Title", "Date labels ready to test");
  await fill(
    d,
    "What changed",
    "Proposed dates now have an explicit label on the roadmap."
  );
  await fill(
    d,
    "What the client can test",
    "Open the roadmap and read the date under Mobile schedule."
  );
  await submit("Publish");
  await section("Activity");
  await c
    .getByText("Date labels ready to test", { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor();
  await section("Roadmap");
  await c
    .getByText("Mobile schedule", { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
  await shot(c, "schedule");
  const png = await c.locator(".timeline").screenshot();
  await s
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: file + ".png", mimeType: "image/png", buffer: png });
  const doc = s.locator(".document-row", { hasText: file });
  await btn(doc, "Publish").waitFor({ timeout: 16000 });
  await click(doc, "Publish");
  await btn(doc, "Withdraw").waitFor();
  let notices = [];
  for (let n = 0; n < 30; n++) {
    notices = (await mail()).map((m) => m.template);
    if (notices.some((t) => t === "event_notification")) break;
    await pause(500);
  }
  console.log("Local mail templates", notices);
  if (!notices.some((t) => t === "event_notification"))
    throw Error("Missing local project notice");
  await click(s, "New deliverable");
  await fill(d, "Title", title);
  await fill(
    d,
    "What changed",
    "The proposed delivery date appears under the milestone."
  );
  await fill(
    d,
    "Testing instructions",
    "Check the screenshot and review the date label."
  );
  await d.getByLabel("Screenshot or evidence").selectOption({ index: 1 });
  await shot(s, "delivery");
  await submit("Submit version 1");
  await click(c, "Today");
  await pause(600);
  await click(c, "Review now");
  const work = c.locator(".deliverable", { hasText: title });
  await click(work, "Comment on screenshot");
  await fill(
    work,
    "What should change",
    "Clarify that the target is still an estimate."
  );
  await shot(c, "feedback");
  await click(work, "Send to the studio");
  await work.locator(".review-trail").waitFor();
  const item = s.locator(".deliverable", { hasText: title });
  await item.getByText(/Clarify that/).waitFor();
  await click(item, "Submit new version");
  await fill(
    d,
    "What changed",
    "The review instructions now explain that proposed dates are estimates."
  );
  await fill(
    d,
    "Testing instructions",
    "Read the roadmap and treat proposed dates as estimates."
  );
  await submit("Submit for review");
  await work.getByLabel("Compare with").selectOption({ index: 1 });
  await shot(c, "compare");
  await click(work, "Approve version 2");
  await work
    .getByText("approved this version", { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor();
  await click(s, "Record");
  await fill(d, "Title", decision);
  await d.getByLabel("Decision owner").selectOption({ index: 1 });
  await fill(d, "Proposed solution", "Show estimates beside each target.");
  await fill(
    d,
    "Problem and rationale",
    "Readers need to distinguish estimates from commitments."
  );
  await fill(d, "Trade-offs", "More text on mobile.");
  await d.getByLabel("Deliverable").selectOption({ index: 1 });
  await shot(s, "proposal");
  await submit("Publish proposal");
  await click(s, "Start discussion");
  await section("Decisions");
  await click(c, "Accept proposal");
  await c
    .getByText(/Accepted ·/)
    .first()
    .waitFor();
  await click(s, "Item");
  await d.getByLabel("Area").selectOption("documentation");
  await fill(d, "Title", "Schedule guide delivered");
  await d.getByLabel("Status").selectOption("done");
  await submit("Save item");
  await click(s, "Knowledge");
  await click(s, "Write an article");
  await fill(d, "Title", "Reading the " + name + " schedule");
  await fill(
    d,
    "Body",
    "Open Roadmap to read the date for Mobile schedule. A proposed date is an estimate. Only confirmed milestones are commitments."
  );
  await d.getByLabel(/^Project/).selectOption({ label: name });
  await shot(s, "article");
  await submit("Publish");
  await section("Knowledge");
  await c
    .getByText("Reading the " + name + " schedule")
    .filter({ visible: true })
    .first()
    .waitFor();
  await shot(c, "guide");
  await c
    .getByText("Reading the " + name + " schedule")
    .filter({ visible: true })
    .first()
    .click();
  await shot(c, "article-read");
  const download = c.waitForEvent("download");
  await click(c, "Download guide");
  const txt = fs.readFileSync(await (await download).path(), "utf8");
  if (!txt.includes("Open Roadmap")) throw Error("guide missing");
  await section("Decisions");
  await fill(c, "Search decisions", "proposed date");
  await c.getByText(decision).filter({ visible: true }).first().waitFor();
  await shot(c, "accepted");
  await section("Documents");
  await c
    .getByText(file, { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor();
  await shot(c, "published");
  await section("Overview");
  await click(c, "Confirm receipt");
  await pause(400);
  await click(c, "Confirm receipt");
  await c
    .getByText(/confirmed receipt/)
    .first()
    .waitFor();
  await shot(c, "confirmed");
  const project = (
    await (await c.request.get(api + "projects")).json()
  ).projects.find((p) => p.name === name);
  const path = api + "projects/" + project.id,
    outsider = await fetch(path, {
      headers: { Cookie: "bpulse_session=" + seed.token },
    });
  if (outsider.status !== 404) throw Error("outsider " + outsider.status);
  await click(s, "Projects");
  if (multi) act(founder);
  await click(s, "Remove access for " + email.split("@")[0]);
  await shot(s, "remove-access");
  await click(d, "Remove access");
  await d.waitFor({ state: "hidden" });
  if ((await c.request.get(path)).status() !== 404)
    throw Error("retained project");
  await c
    .getByRole("navigation", { name: "Product Room" })
    .waitFor({ state: "hidden" });
  await pause(700);
  if (await c.getByText(name).filter({ visible: true }).count())
    throw Error("private data remained");
  await shot(c, "revoked");
  console.log("journey passed");
})()
  .catch(async (e) => {
    console.log(
      e.message
        .split("\n")
        .slice(0, 4)
        .join(" ")
        .replace(/token=\S+/g, "[hidden]")
    );
    for (const [p, n] of [
      [s, "staff"],
      [c, "client"],
    ])
      if (p) await shot(p, n);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const [p, n] of multi
      ? [
          [founder, "founder"],
          [administrator, "administrator"],
          [engineer, "engineer"],
          [c, "customer"],
        ]
      : [
          [s, "staff"],
          [c, "client"],
        ])
      if (p) {
        const v = p.video();
        await p.context().close();
        await v.saveAs(dir + n + ".webm");
      }
    await browser?.close();
  });
