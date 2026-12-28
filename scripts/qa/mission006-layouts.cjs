// Run against a disposable database after scripts/seed-platform.mjs. See MISSION-006.md.
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS harness uses NODE_PATH for browser tools outside application dependencies. */
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { Client } = require("pg");
const pw = require("playwright");
const { createSessionToken } = require("../../src/lib/security/studio-auth.ts");
const dir = process.env.D;
const launch = process.env.QA_MISSION_007 === "1";
const db = new URL(process.env.DATABASE_URL);
if (
  db.hostname !== "127.0.0.1" ||
  db.pathname !== (launch ? "/m007_dev" : "/m006_dev") ||
  process.env.STUDIO_ADMIN_ALLOWLIST !== "staff@example.test"
)
  throw Error("Use the isolated test environment.");
const seed = JSON.parse(fs.readFileSync(path.join(dir, "seed.json")));
const productionBuild = process.argv.includes("--https");
const origin = productionBuild
  ? launch
    ? "https://127.0.0.1:3393"
    : "https://127.0.0.1:3387"
  : launch
    ? "http://127.0.0.1:3367"
    : "http://127.0.0.1:3366";
const mode = process.argv[2] || "smoke";
const out = path.join(dir, mode);
const keep = path.resolve(
  launch ? "docs/screenshots/mission-007" : "docs/screenshots/mission-006"
);
fs.mkdirSync(keep, { recursive: true });
const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
const routes = {};
for (const [role, root, paths, sections] of [
  [
    "client",
    "/workspace",
    [
      "",
      "projects",
      "requests",
      "notifications",
      "account",
      "requests/" + seed.submissionId,
    ],
    [
      "",
      "updates",
      "roadmap",
      "deliverables",
      "documents",
      "decisions",
      "handbook",
      "handover",
    ],
  ],
  [
    "admin",
    "/admin",
    [
      "",
      "inbox",
      "pipeline",
      "follow-ups",
      "reports",
      "candidates",
      "jobs",
      "sync",
      "analytics",
      "conversations",
      "clients",
      "projects",
      "updates",
      "deliverables",
      "conversations/" + seed.submissionId,
    ],
    [
      "",
      "updates",
      "milestones",
      "deliverables",
      "documents",
      "decisions",
      "handbook",
      "handover",
      "people",
    ],
  ],
]) {
  for (const segment of paths)
    routes[
      role + "-" + (segment.includes("/") ? "thread" : segment || "home")
    ] = root + (segment ? "/" + segment : "");
  for (const segment of sections)
    routes[role + "-project-" + (segment || "overview")] =
      root + "/projects/" + seed.engagementA + (segment ? "/" + segment : "");
}
async function fixture(browser) {
  const page = await browser.newPage({
    viewport: { width: 1180, height: 700 },
  });
  await page.goto(
    pathToFileURL(path.join(__dirname, "fixtures/booking.html")).href
  );
  const bytes = await page.screenshot();
  await page.close();
  const file =
    "engagements/" + seed.engagementA + "/" + seed.submissionId + ".png";
  const target = path.join(process.env.DOCUMENT_STORAGE_DIR, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
  const pg = new Client({ connectionString: db.href });
  await pg.connect();
  try {
    await pg.query(
      "update project_documents set storage_key=$2 where engagement_id=$1 and storage_key=$3",
      [
        seed.engagementA,
        file,
        "engagements/" + seed.engagementA + "/studio-visit.png",
      ]
    );
    const result = await pg.query(
      "insert into project_documents(engagement_id,name,storage_key,byte_size,mime_type,checksum,status) values ($1,'Studio visit.png',$2,$3,'image/png',$4,'available') on conflict(storage_key) do update set checksum=excluded.checksum,byte_size=excluded.byte_size returning id",
      [
        seed.engagementA,
        file,
        bytes.length,
        createHash("sha256").update(bytes).digest("hex"),
      ]
    );
    const id = result.rows[0].id;
    if (launch)
      await pg.query(
        "update milestones set delay_reason=$1,recovery_plan=$2 where engagement_id=$3 and status='active'",
        [
          "The payment provider postponed access to its test environment.",
          "We’ll check each booking against the payment receipt before reopening reservations.",
          seed.engagementA,
        ]
      );
    await pg.query("update engagements set cover_id=$1 where id=$2", [
      id,
      seed.engagementA,
    ]);
    await pg.query(
      "update engagement_engineers set name='Madiha Irfan' where engagement_id=$1 and slug='madiha'",
      [seed.engagementA]
    );
    await pg.query(
      "update project_updates set engineer_name='Madiha Irfan' where engagement_id=$1 and engineer_slug='madiha'",
      [seed.engagementA]
    );
    await pg.query(
      "update project_updates set screenshot_id=$1,title='Studio visits can be rescheduled',changed='Guests can pick another time after they confirm a visit.',client_can_test='Confirm a visit and select Reschedule to choose a new time.',why_it_matters='Guests can change a time without calling the studio.',next_step=null,technical_note=null where id=(select id from project_updates where engagement_id=$2 and status='published' order by published_at desc limit 1)",
      [id, seed.engagementA]
    );
    await pg.query(
      "update deliverables set title='Studio visit booking',summary='Guests can choose a date and confirm a time for their studio visit.' where status='ready' and engagement_id=$1",
      [seed.engagementA]
    );
    await pg.query(
      "update deliverable_versions set screenshot_id=$1,notes='The calendar now shows available weekdays and local time slots in one view.',review_guide='Confirm a visit, then try rescheduling it.',demo_url='http://127.0.0.1:3368/' where deliverable_id in (select id from deliverables where status='ready' and engagement_id=$2)",
      [id, seed.engagementA]
    );
  } finally {
    await pg.end();
  }
}
const failures = [],
  findings = {},
  reviews = [];
async function session(browser, admin) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    ignoreHTTPSErrors: productionBuild,
  });
  await context.addCookies([
    {
      url: origin,
      secure: productionBuild,
      name: productionBuild
        ? admin
          ? "__Host-bpulse-studio"
          : "__Host-pulse-client"
        : admin
          ? "bpulse-studio-dev"
          : "pulse-client-dev",
      value: admin
        ? createSessionToken("staff@example.test")
        : seed.cookies["pulse-client-dev"],
    },
  ]);
  await context.route(
    (url) => !["localhost", "127.0.0.1"].includes(url.hostname),
    (route) => route.abort()
  );
  return context;
}
async function check(context, key, engine, attempt = 0) {
  const page = await context.newPage();
  page.on("pageerror", (e) =>
    failures.push([engine, key, "exception", e.message.slice(0, 115)])
  );
  const sizes =
    mode === "final" || mode === "sync" || mode === "matrix"
      ? widths
      : ["compat", "browsers", "webkit"].includes(mode)
        ? [390, 1440]
        : [390, 1440, 320];
  try {
    await page.setViewportSize({ width: 1440, height: 940 });
    const resp = await page.goto(origin + routes[key], {
      waitUntil: "load",
      timeout: 60000,
    });
    if (!resp.ok()) failures.push([engine, key, resp.status()]);
    await page.locator("main h1").first().waitFor({ timeout: 8000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, (i) => {
          return i.loading === "lazy" && !i.complete
            ? null
            : i.decode().catch(() => {});
        })
      );
    });
    for (const width of sizes) {
      await page.setViewportSize({ width, height: width > 800 ? 960 : 844 });
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r()))
          )
      );
      const result = await page.evaluate(() => {
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth + 1)
          errors.push(["overflow", document.documentElement.scrollWidth]);
        if (
          document.querySelectorAll("main").length !== 1 ||
          document.querySelectorAll("h1").length !== 1
        )
          errors.push("headings");
        if (
          Array.from(document.images).some(
            (i) =>
              i.getBoundingClientRect().height && i.complete && !i.naturalWidth
          )
        )
          errors.push("image");
        return { errors, height: document.documentElement.scrollHeight };
      });
      if (result.errors.length)
        failures.push([engine, key, width, ...result.errors]);
      reviews.push({ engine, key, width, height: result.height });
      if ([390, 1440].includes(width) && engine === "chromium") {
        const name = key + "-" + width + ".png";
        await page.screenshot({
          path: path.join(out, name),
          fullPage: true,
          animations: "disabled",
          caret: "initial",
        });
        if (
          mode === "final" &&
          /^(client-(home|project-(overview|deliverables|updates|roadmap|documents)|account|thread)|admin-project-(overview|deliverables|milestones|updates|people|documents))$/.test(
            key
          )
        )
          fs.copyFileSync(path.join(out, name), path.join(keep, name));
      }
    }
    if (engine === "chromium" && mode !== "smoke") {
      await page.evaluate(
        fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
      );
      const issues = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ])
      );
      if (issues.length) findings[key] = issues;
    }
    if (key === "client-home") {
      await page.setViewportSize({ width: 390, height: 700 });
      await page.getByRole("button", { name: /Menu/ }).click({ timeout: 6000 });
      await page.locator("dialog[open]").waitFor({ timeout: 3000 });
      await page.keyboard.press("Escape");
      await page
        .locator("dialog[open]")
        .waitFor({ state: "hidden", timeout: 3000 });
    }
    console.log(engine, key, reviews.length);
  } catch (e) {
    if (attempt < 1 && e.message.includes("Execution context was destroyed"))
      return check(context, key, engine, attempt + 1);
    failures.push([engine, key, e.message.slice(0, 160)]);
    console.log("error", key, e.message.slice(0, 110));
  } finally {
    await page.close();
  }
}
async function interaction(engine) {
  const browser = await pw[engine].launch();
  try {
    const context = await session(browser, false);
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    page.on("pageerror", (error) =>
      console.log(engine, error.message.slice(0, 100))
    );
    page.on("console", (msg) => {
      if (msg.type() === "error") console.log(engine, msg.text().slice(0, 110));
    });
    await page.setViewportSize({ width: 390, height: 750 });
    await page.goto(origin + "/workspace", { waitUntil: "load" });
    await page.waitForLoadState("load", { timeout: 4000 }).catch(() => {});
    await page.getByRole("button", { name: /Menu/ }).click();
    await page.locator("dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.goto(origin + routes["client-project-deliverables"], {
      waitUntil: "load",
    });
    if (launch) {
      const trigger = page
        .getByRole("button", { name: /View full size/ })
        .first();
      await trigger.click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("img").evaluate((img) => img.decode());
      await dialog.getByRole("button", { name: "Zoom in" }).click();
      await dialog.getByRole("button", { name: "Fit image" }).click();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      if (!(await trigger.evaluate((el) => el === document.activeElement)))
        throw Error("Lost viewer focus");
    }
    await page.getByRole("button", { name: "Review delivery" }).click();
    await page.getByRole("button", { name: "Request changes" }).click();
    const input = page.locator("dialog[open] textarea");
    await input.fill("Keep the selected date when I reschedule.");
    await page.setViewportSize({ width: 320, height: 480 });
    await page
      .getByRole("button", { name: "Send request" })
      .scrollIntoViewIfNeeded();
    if (engine === "chromium")
      await page.screenshot({ path: path.join(keep, "feedback-320.png") });
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.getByRole("button", { name: "Request changes" }).click();
    if (!(await input.inputValue()).startsWith("Keep"))
      throw Error("Lost feedback");
    await page.getByRole("button", { name: "Close review" }).click();
    await page.goto(origin + routes["client-project-documents"], {
      waitUntil: "load",
    });
    await page.getByText("Preview image", { exact: true }).first().click();
    const preview = page.locator("main details[open] img").first();
    await preview.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector("main details[open] img")?.naturalWidth > 0
    );
    await preview.evaluate((img) => img.decode());
    console.log(
      engine,
      "Menu, review, short viewport draft retention, document preview PASS"
    );
  } finally {
    await browser.close();
  }
}
async function run() {
  if (mode === "interact") {
    for (const engine of ["chromium", "firefox", "webkit"])
      await interaction(engine);
    return;
  }
  fs.mkdirSync(out, { recursive: true });
  for (const engine of mode === "webkit"
    ? ["webkit"]
    : ["compat", "browsers", "webkit"].includes(mode)
      ? ["firefox", "webkit"]
      : ["chromium"]) {
    const browser = await pw[engine].launch();
    try {
      if (mode === "smoke") await fixture(browser);
      const contexts = await Promise.all([
        session(browser, false),
        session(browser, true),
      ]);
      const keys = Object.keys(routes)
        .filter((k) => mode !== "sync" || k === "admin-sync")
        .filter(
          (k) =>
            !["smoke", "pass2"].includes(mode) ||
            /client-home|client-project-(overview|deliverables|roadmap|updates)|admin-project-(overview|updates|deliverables)|client-thread/.test(
              k
            )
        );
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (keys.length) {
            const key = keys.shift();
            await check(contexts[Number(key.startsWith("admin"))], key, engine);
          }
        })
      );
    } finally {
      await browser.close();
    }
  }
  fs.writeFileSync(
    path.join(out, "results.json"),
    JSON.stringify({ failures, findings, reviews }, null, 2)
  );
  console.log(
    reviews.length,
    "layouts;",
    failures.length,
    "failures",
    Object.keys(findings).length,
    "pages with axe findings",
    JSON.stringify(failures.slice(0, 4))
  );
  if (failures.length || Object.keys(findings).length) process.exitCode = 1;
}
run().catch((e) => {
  console.error(e.message.slice(0, 260));
  process.exitCode = 1;
});
