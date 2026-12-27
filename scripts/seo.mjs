#!/usr/bin/env node
/**
 * The technical SEO checks. One script, five commands, one report.
 *
 *   node scripts/seo.mjs audit     # every sitemap URL: status, metadata, schema, links
 *   node scripts/seo.mjs links     # internal link graph: broken links, orphans, depth
 *   node scripts/seo.mjs metadata  # titles, descriptions, canonicals, robots
 *   node scripts/seo.mjs schema    # every JSON-LD block: parse, type, required fields
 *   node scripts/seo.mjs sitemap   # the sitemap: duplicates, private paths, lastmod
 *   node scripts/seo.mjs report    # all of the above, one markdown report
 *
 * It starts `next start` itself unless `--base` is given. It reads the
 * production build, never the dev server. Exit code is non-zero when a check
 * fails, so CI can gate on it.
 *
 * These are technical checks. They say nothing about rankings, traffic or
 * conversion, and the report does not claim to.
 */
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, createWriteStream, readFileSync } from "node:fs";
import { join } from "node:path";

const PORT = Number(process.env.SEO_PORT ?? 3211);
const ROOT = process.cwd();
const OUT = join(ROOT, "docs/seo/reports");

const args = process.argv.slice(2);
const command = args.find((a) => !a.startsWith("--")) ?? "audit";
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const base = flag("base", `http://localhost:${PORT}`);
const write = flag("write", "true") !== "false";

/* ── Server ─────────────────────────────────────────────────────────────── */

let server = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchLocal(url, init = {}) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
}

async function ensureServer() {
  if (base.includes("://") && !base.includes("localhost")) return;
  try {
    const r = await fetchLocal(`${base}/`);
    if (r.ok) return;
  } catch {}
  const logPath = join(ROOT, ".seo-server.log");
  const log = createWriteStream(logPath, { flags: "w" });
  // New process group so SIGTERM reaches `next start`, not only the pnpm wrapper.
  server = spawn("pnpm", ["start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
    env: process.env,
  });
  server.stdout?.pipe(log);
  server.stderr?.pipe(log);
  server.stdout?.pipe(process.stdout);
  server.stderr?.pipe(process.stderr);
  for (let i = 0; i < 45; i++) {
    try {
      const r = await fetch(`${base}/`, { signal: AbortSignal.timeout(3000) });
      if (r.ok) return;
      console.error(`seo server responded ${r.status} for /`);
    } catch (error) {
      if (i === 0 || i === 44) {
        console.error(
          `seo server not ready: ${error instanceof Error ? error.message : "unknown"}`,
        );
      }
    }
    await sleep(1000);
  }
  let detail = "";
  try {
    detail = readFileSync(logPath, "utf8").trim().slice(-2000);
  } catch {}
  throw new Error(
    detail
      ? `the production server did not start\n${detail}`
      : "the production server did not start",
  );
}

/* ── Fetch ──────────────────────────────────────────────────────────────── */

const one = (html, re) => html.match(re)?.[1] ?? "";
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);

/**
 * A search engine reads the decoded text, but the raw attribute carries HTML
 * entities: one apostrophe is `&#x27;`, six characters. Measuring the raw value
 * reported a 157-character description as 167 and failed a page that was fine.
 */
function decode(value) {
  return value
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function parse(html) {
  return {
    title: decode(one(html, /<title>([^<]*)<\/title>/)),
    description: decode(one(html, /<meta name="description" content="([^"]*)"/)),
    canonical: one(html, /<link rel="canonical" href="([^"]*)"/),
    h1: (html.match(/<h1[\s>]/g) ?? []).length,
    h2: (html.match(/<h2[\s>]/g) ?? []).length,
    robots: one(html, /<meta name="robots" content="([^"]*)"/),
    breadcrumbs: /"@type"\s*:\s*"BreadcrumbList"/.test(html),
    jsonLd: all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
    images: (html.match(/<img\b[^>]*>/g) ?? []).length,
    imagesNoAlt: (html.match(/<img\b(?![^>]*\balt=)[^>]*>/g) ?? []).length,
    assets: new Set(
      [
        ...all(html, /<img\b[^>]*\bsrc="(\/[^"]+)"/g),
        ...all(html, /<link\b[^>]*\bhref="(\/[^"]+)"/g),
        ...all(html, /<script\b[^>]*\bsrc="(\/[^"]+)"/g),
      ].map((url) => url.split(/[?#]/)[0]),
    ),
    internal: new Set(
      all(html, /<a\b[^>]*href="(\/[^"#?]*)/g).map((href) =>
        href.replace(/\/+$/, "") || "/",
      ),
    ),
    words: html
      .replace(/<script[\s\S]*?<\/script>/g, " ")
      .replace(/<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z]+;/g, " ")
      .split(/\s+/)
      .filter((w) => /[A-Za-z]{2}/.test(w)).length,
  };
}

async function fetchPage(path, abs) {
  const res = await fetchLocal(base + path, { redirect: "manual" });
  const html = res.status >= 400 ? "" : await res.text();
  return { path, abs, status: res.status, location: res.headers.get("location") ?? "", ...parse(html) };
}

async function sitemapPaths() {
  const xml = await (await fetchLocal(`${base}/sitemap.xml`)).text();
  return all(xml, /<loc>([^<]*)<\/loc>/g).map((url) => ({
    abs: url,
    path: url.replace(/^https:\/\/(www\.)?bpulse\.dev/, "") || "/",
  }));
}

/* ── Checks ─────────────────────────────────────────────────────────────── */

const TITLE_MAX = 60;
const DESC_MIN = 120;
const DESC_MAX = 158;

async function audit() {
  const entries = await sitemapPaths();
  const rows = [];
  for (const { path, abs } of entries) {
    console.error(`seo audit ${path}`);
    rows.push(await fetchPage(path, abs));
  }

  const titles = rows.map((r) => r.title);
  const dupTitles = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))];

  const failures = [];
  const add = (ok, message) => {
    if (!ok) failures.push(message);
  };

  for (const r of rows) {
    add(r.status === 200, `${r.path}: status ${r.status}`);
    add(r.h1 === 1, `${r.path}: ${r.h1} <h1>`);
    add(r.canonical === r.abs, `${r.path}: canonical ${r.canonical} != ${r.abs}`);
    add(r.title.length > 0 && r.title.length <= TITLE_MAX, `${r.path}: title ${r.title.length}`);
    add(
      r.description.length >= DESC_MIN && r.description.length <= DESC_MAX,
      `${r.path}: description ${r.description.length}`,
    );
    add(!/noindex/i.test(r.robots), `${r.path}: robots ${r.robots}`);
    add(r.breadcrumbs || r.path === "/", `${r.path}: no BreadcrumbList`);
    add(r.imagesNoAlt === 0, `${r.path}: ${r.imagesNoAlt} images without alt`);
    add(r.words >= 120, `${r.path}: only ${r.words} words`);
  }
  add(dupTitles.length === 0, `duplicate titles: ${dupTitles.join(" | ")}`);

  return { kind: "audit", total: rows.length, failures, rows, dupTitles };
}

async function links() {
  const entries = await sitemapPaths();
  const seen = new Map();
  const queue = entries.map((e) => e.path);
  if (!queue.includes("/")) queue.push("/");
  const broken = [];
  const edges = new Map();

  while (queue.length) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    const row = await fetchPage(path);
    seen.set(path, row);
    edges.set(path, [...row.internal]);
    if (row.status >= 400) broken.push(`${row.status} ${path}`);
    for (const href of row.internal) {
      if (href.startsWith("/api/") || href.startsWith("/_next")) continue;
      // Cloudflare rewrites every email address to this exact endpoint. It only
      // resolves with Cloudflare's own script, so it is not a link on our pages.
      // Keep this to the known path: a broader prefix would hide a real failure.
      if (href.startsWith("/cdn-cgi/l/email-protection")) continue;
      if (!seen.has(href) && !queue.includes(href)) queue.push(href);
    }
  }

  const inDegree = new Map([...seen.keys()].map((p) => [p, 0]));
  for (const targets of edges.values())
    for (const target of targets) {
      if (!inDegree.has(target)) inDegree.set(target, 0);
      inDegree.set(target, inDegree.get(target) + 1);
    }

  const orphans = [...seen.keys()].filter((p) => p !== "/" && (inDegree.get(p) ?? 0) === 0);
  const thin = [...seen.entries()]
    .filter(([, r]) => r.words < 150 && r.status === 200)
    .map(([p, r]) => `${p} (${r.words})`);

  // Every public asset the pages reference, checked once.
  const assets = new Set([...seen.values()].flatMap((r) => [...r.assets]));
  const brokenAssets = [];
  for (const asset of assets) {
    if (asset.startsWith("/_next")) continue;
    const res = await fetchLocal(base + asset, { method: "GET" });
    if (res.status >= 400) brokenAssets.push(`${res.status} ${asset}`);
  }

  return {
    kind: "links",
    pages: seen.size,
    failures: [...broken, ...orphans.map((p) => `orphan: ${p}`), ...brokenAssets],
    broken,
    brokenAssets,
    orphans,
    thin,
    inDegree: [...inDegree.entries()].sort((a, b) => a[1] - b[1]),
  };
}

function metadata(result) {
  const failures = result.rows
    .filter(
      (r) =>
        r.status !== 200 ||
        r.h1 !== 1 ||
        r.canonical !== r.abs ||
        r.title.length === 0 ||
        r.description.length < DESC_MIN ||
        r.description.length > DESC_MAX,
    )
    .map((r) => r.path);
  return { kind: "metadata", total: result.rows.length, failures, rows: result.rows };
}

function schema(result) {
  const failures = [];
  const types = new Map();
  for (const row of result.rows) {
    if (row.jsonLd.length === 0) failures.push(`${row.path}: no JSON-LD`);
    for (const block of row.jsonLd) {
      let data;
      try {
        data = JSON.parse(block);
      } catch {
        failures.push(`${row.path}: JSON-LD does not parse`);
        continue;
      }
      const list = Array.isArray(data) ? data : [data];
      for (const item of list) {
        if (item["@context"] !== "https://schema.org")
          failures.push(`${row.path}: @context is ${item["@context"]}`);
        const type = item["@type"];
        types.set(type, (types.get(type) ?? 0) + 1);
        if (type === "Organization") {
          for (const key of ["name", "url", "logo"])
            if (!item[key]) failures.push(`${row.path}: Organization missing ${key}`);
        }
        if (type === "BreadcrumbList") {
          const items = item.itemListElement ?? [];
          if (items.length < 2) failures.push(`${row.path}: BreadcrumbList has one item`);
          items.forEach((entry, i) => {
            if (entry.position !== i + 1) failures.push(`${row.path}: breadcrumb position ${entry.position}`);
          });
        }
        if (type === "FAQPage") {
          for (const q of item.mainEntity ?? []) {
            if (!q.name || !q.acceptedAnswer?.text)
              failures.push(`${row.path}: FAQ item incomplete`);
          }
        }
        if (type === "ProfilePage") {
          const person = item.mainEntity;
          if (!person?.["@id"] || !person?.name)
            failures.push(`${row.path}: ProfilePage missing Person @id or name`);
        }
        if (type === "SoftwareApplication" || type === "WebApplication") {
          for (const key of ["name", "url", "@id"])
            if (!item[key]) failures.push(`${row.path}: ${type} missing ${key}`);
        }
        if (type === "Article") {
          if (!item.author || !item.publisher)
            failures.push(`${row.path}: Article missing author or publisher`);
        }
      }
    }
  }
  return { kind: "schema", total: result.rows.length, failures, types: [...types.entries()] };
}

async function sitemapCheck() {
  const xml = await (await fetchLocal(`${base}/sitemap.xml`)).text();
  const urls = all(xml, /<loc>([^<]*)<\/loc>/g);
  const lastmods = all(xml, /<lastmod>([^<]*)<\/lastmod>/g);
  const paths = urls.map((u) => u.replace(/^https:\/\/(www\.)?bpulse\.dev/, "") || "/");
  const dupes = [...new Set(paths.filter((p, i) => paths.indexOf(p) !== i))];
  const failures = [];
  if (dupes.length) failures.push(`duplicate sitemap URLs: ${dupes.join(", ")}`);
  for (const path of paths) {
    if (/^\/(admin|studio|portal|api|access|brief|report|preview|design)(\/|$)/.test(path))
      failures.push(`private path in sitemap: ${path}`);
    if (path.endsWith("/") && path !== "/") failures.push(`trailing slash: ${path}`);
  }
  const uniqueDates = new Set(lastmods);
  if (uniqueDates.size === 1 && paths.length > 1)
    failures.push("every URL shares one lastmod; it does not describe per-page change");
  return {
    kind: "sitemap",
    total: urls.length,
    uniqueDates: uniqueDates.size,
    failures,
    paths,
  };
}

/* ── Report ─────────────────────────────────────────────────────────────── */

function markdown(results) {
  const lines = [
    "# Technical SEO report",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)} against \`${base}\`.`,
    "These are technical checks. They are not ranking, traffic or conversion data.",
    "",
  ];
  let failed = 0;
  for (const r of results) {
    lines.push(`## ${r.kind}`);
    lines.push("");
    lines.push(`- URLs checked: **${r.total ?? r.pages ?? "—"}**`);
    lines.push(`- Failures: **${r.failures.length}**`);
    if (r.kind === "sitemap") lines.push(`- Distinct lastmod dates: **${r.uniqueDates}**`);
    if (r.kind === "links") {
      lines.push(`- Broken links: **${r.broken.length}**`);
      lines.push(`- Broken assets: **${r.brokenAssets?.length ?? 0}**`);
      lines.push(`- Orphans: **${r.orphans.length}**`);
      lines.push(`- Pages under 150 words: **${r.thin.length}**`);
    }
    if (r.kind === "schema") lines.push(`- Types: ${r.types.map(([t, n]) => `${t} ×${n}`).join(", ")}`);
    if (r.failures.length) {
      lines.push("");
      for (const f of r.failures.slice(0, 40)) lines.push(`- ${f}`);
      if (r.failures.length > 40) lines.push(`- …and ${r.failures.length - 40} more`);
    }
    lines.push("");
    failed += r.failures.length;
  }
  lines.push(`## Result`);
  lines.push("");
  lines.push(failed === 0 ? "**All checks passed.**" : `**${failed} failure(s).**`);
  lines.push("");
  return { text: lines.join("\n"), failed };
}

/* ── Run ────────────────────────────────────────────────────────────────── */

try {
  await ensureServer();

  const results = [];
  if (command === "audit" || command === "report") results.push(await audit());
  if (command === "metadata" || command === "report")
    results.push(metadata(results[0] ?? (await audit())));
  if (command === "schema" || command === "report")
    results.push(schema(results[0] ?? (await audit())));
  if (command === "links" || command === "report") results.push(await links());
  if (command === "sitemap" || command === "report") results.push(await sitemapCheck());

  const { text, failed } = markdown(results);
  if (write) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, `${command}.md`), text);
    writeFileSync(
      join(OUT, `${command}.json`),
      JSON.stringify({ generated: new Date().toISOString(), base, results }, null, 2),
    );
  }
  process.stdout.write(text);
  process.exitCode = failed === 0 ? 0 : 1;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await stopServer();
}

async function stopServer() {
  if (!server?.pid) return;
  const pid = server.pid;
  const killGroup = (signal) => {
    try {
      process.kill(-pid, signal);
    } catch {
      try {
        server.kill(signal);
      } catch {}
    }
  };
  const exited = new Promise((resolve) => server.once("exit", resolve));
  killGroup("SIGTERM");
  const timedOut = await Promise.race([exited.then(() => false), sleep(2500).then(() => true)]);
  if (timedOut) {
    killGroup("SIGKILL");
    await Promise.race([exited, sleep(1000)]);
  }
  server.stdout?.destroy();
  server.stderr?.destroy();
}