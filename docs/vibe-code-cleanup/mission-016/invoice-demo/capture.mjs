// Run from the site root. Only a disposable local repository receives commits.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(resolve("bpulse-platform/package.json"))("playwright");
const source = fileURLToPath(new URL(".", import.meta.url));
const output = resolve("public/cleanup-lab");
const work = mkdtempSync(join(tmpdir(), "invoice-demo-"));
const repo = join(work, "review");
const bundle = join(work, "invoice-demo");
mkdirSync(repo);
mkdirSync(bundle);
const git = (...args) =>
  execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      HOME: work,
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_DATE: "2026-12-30T11:00:00Z",
      GIT_COMMITTER_DATE: "2026-12-30T11:00:00Z",
    },
  });
git("init", "--quiet", "-b", "main");
git("config", "user.name", "Invoice Demo");
git("config", "user.email", "demo@example.invalid");

const files = ["index.html", "totals.mjs", "invoice.mjs", "totals.test.mjs"];
function revision(side, message) {
  const folder = join(bundle, side);
  mkdirSync(folder);
  for (const file of files) {
    const original = side === "before" && file === "invoice.mjs" ? "invoice.before.mjs" : file;
    copyFileSync(join(source, original), join(repo, file));
    copyFileSync(join(repo, file), join(folder, file));
  }
  git("add", ...files);
  git("commit", "--quiet", "-m", message);
  const run = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "totals.test.mjs"], {
    cwd: folder,
    encoding: "utf8",
  });
  const tests = Array.from(run.stdout.matchAll(/^(not ok|ok) \d+ - (.+)$/gm), ([, status, name]) => ({
    name,
    pass: status === "ok",
  }));
  console.log(side, tests);
  assert.equal(run.status, side === "before" ? 1 : 0, run.stdout);
  assert.equal(tests.length, 4);
  assert.equal(tests.filter((t) => !t.pass).length, side === "before" ? 2 : 0);
  return {
    commit: git("rev-parse", "HEAD").trim(),
    lines: git("show", "HEAD:invoice.mjs").trimEnd().split("\n"),
    tests,
  };
}

const before = revision("before", "Reproduce the invoice discrepancy on discounted sessions");
const after = revision("after", "Remove the duplicate tax calculation and reuse the checkout total");
assert.equal(git("diff", "--name-only", "HEAD^", "HEAD").trim(), "invoice.mjs");
const patch = git("diff", "HEAD^", "HEAD");
console.log(patch);
assert.equal(patch.split("\n").filter((l) => /^-[^-]/.test(l)).length, before.lines.length);
assert.equal(patch.split("\n").filter((l) => /^\+[^+]/.test(l)).length, after.lines.length);
git("bundle", "create", join(bundle, "invoice-demo.bundle"), "HEAD", "main");
writeFileSync(join(bundle, "invoice.patch"), patch);
copyFileSync(join(source, "README.md"), join(bundle, "README.md"));

const server = createServer((req, res) => {
  const [, side, file] = req.url.split("/");
  if (!["before", "after"].includes(side) || !files.includes(file)) {
    return res.writeHead(404).end();
  }
  res.setHeader("Content-Type", file.endsWith(".mjs") ? "text/javascript" : "text/html; charset=utf-8");
  res.end(readFileSync(join(bundle, side, file)));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 364, height: 520 }, deviceScaleFactor: 2 });
  for (const [side, record] of Object.entries({ before, after })) {
    await page.goto(`http://127.0.0.1:${server.address().port}/${side}/index.html`);
    for (const id of ["invoice", "checkout", "balance", "tax"]) {
      record[id] = await page.locator("#" + id).textContent();
    }
    assert.equal(record.checkout, "$110.00");
    assert.equal(record.balance, side === "before" ? "$2.00" : "$0.00");
    const receipt = page.locator("main");
    const { width, height } = await receipt.boundingBox();
    record.width = width;
    record.height = Math.ceil(height);
    await receipt.screenshot({ path: join(work, side + ".png") });
    console.log(side, record.commit, record.invoice, record.checkout, record.balance);
  }
} finally {
  await browser.close();
  server.close();
}
execFileSync("zip", ["-q", "-X", "-r", "invoice-demo.zip", "invoice-demo"], { cwd: work });
mkdirSync(output, { recursive: true });
for (const file of ["before.png", "after.png", "invoice-demo.zip"]) {
  copyFileSync(join(work, file), join(output, file));
}
copyFileSync(join(bundle, "invoice.patch"), join(output, "invoice.patch"));
writeFileSync(
  "src/app/vibe-code-cleanup/invoice-review.json",
  JSON.stringify({ before, after }, null, 2) + "\n"
);
