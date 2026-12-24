#!/usr/bin/env node
/**
 * IndexNow submission for the public site.
 *
 * It reads the live sitemap, hashes the visible content of each public page,
 * and submits only URLs that are new, changed or deleted since the last run.
 * The state file is committed so repeated runs and CI do not resubmit the
 * same page. Logs append to docs/seo/reports/indexnow.jsonl.
 *
 * No dependencies: Node 18+ built-ins only.
 *
 *   node scripts/indexnow.mjs            submit changes
 *   node scripts/indexnow.mjs --dry-run  print what would change
 *   node scripts/indexnow.mjs --force    submit every public URL
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

const KEY = process.env.INDEXNOW_KEY ?? "85bd477491524d66a083964971548acd";
const HOST = process.env.INDEXNOW_HOST ?? "www.bpulse.dev";
const BASE = process.env.INDEXNOW_BASE ?? `https://${HOST}`;
const KEY_LOCATION = `${BASE}/${KEY}.txt`;
const API = process.env.INDEXNOW_API ?? "https://api.indexnow.org/indexnow";
const STATE_PATH = process.env.INDEXNOW_STATE ?? "docs/seo/indexnow-state.json";
const LOG_PATH = process.env.INDEXNOW_LOG ?? "docs/seo/reports/indexnow.jsonl";

const DRY = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const BATCH_SIZE = 100;
const CONCURRENCY = 6;
const MAX_ATTEMPTS = 4;

/** Never submitted: private, authenticated, preview, token and machine routes. */
const PRIVATE = [
  /^\/(?:report|brief|studio|admin|access|portal|preview|design|api)(?:\/|$)/,
  /^\/read\//,
  /^\/match\//,
  /^\/careers\/(?:diagnostic|status)(?:\/|$)/,
  /^\/search-index\.json$/,
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

function logLine(text) {
  process.stdout.write(`${text}\n`);
}

async function appendLog(entry) {
  await mkdir(dirname(LOG_PATH), { recursive: true });
  await appendFile(LOG_PATH, `${JSON.stringify({ at: now(), ...entry })}\n`);
}

async function fetchText(url, { retries = 2, accept = "text/html" } = {}) {
  let last = "unknown error";
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { accept, "user-agent": "bpulse-indexnow/1.0" },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) return await res.text();
      last = `${res.status} ${url}`;
      if (res.status === 404) return null;
      if (res.status !== 429 && res.status < 500) throw new Error(last);
      await sleep(500 * 2 ** attempt);
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
      if (attempt === retries) throw new Error(last);
      await sleep(500 * 2 ** attempt);
    }
  }
  throw new Error(last);
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const at = next++;
      results[at] = await fn(items[at], at);
    }
  });
  await Promise.all(workers);
  return results;
}

export function isPrivate(pathname) {
  return PRIVATE.some((rule) => rule.test(pathname));
}

/** Visible content only: scripts and build-hashed asset URLs are noise. */
export function contentHash(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
  const clean = main
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\/_next\/static\/[^"'\s<>]+/g, "")
    // Cloudflare re-encodes email links with a new key on every request.
    .replace(/\/cdn-cgi\/l\/email-protection#[0-9a-f]+/gi, "/cdn-cgi/l/email-protection#redacted")
    .replace(/data-cfemail=(["'])[0-9a-f]+\1/gi, 'data-cfemail="redacted"')
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(clean).digest("hex");
}

async function sitemapUrls() {
  const xml = await fetchText(`${BASE}/sitemap.xml`, { accept: "application/xml" });
  if (!xml) throw new Error(`The sitemap is not readable at ${BASE}/sitemap.xml`);
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  const seen = new Set();
  const out = [];
  for (const loc of locs) {
    try {
      const url = new URL(loc);
      if (url.host !== HOST || url.protocol !== "https:") continue;
      if (isPrivate(url.pathname)) continue;
      if (!seen.has(url.pathname)) {
        seen.add(url.pathname);
        out.push({ path: url.pathname, url: url.href });
      }
    } catch {
      // A malformed loc is not a page.
    }
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

async function readState() {
  try {
    const state = JSON.parse(await readFile(STATE_PATH, "utf8"));
    return { version: 1, host: HOST, updated: null, urls: {}, ...state };
  } catch {
    return { version: 1, host: HOST, updated: null, urls: {} };
  }
}

async function writeState(state) {
  await mkdir(dirname(STATE_PATH), { recursive: true });
  await writeFile(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`);
}

function parseRetryAfter(value) {
  if (!value) return 1000;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.min(seconds * 1000, 60_000);
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.min(Math.max(date - Date.now(), 0), 60_000);
  return 1000;
}

async function submitBatch(urls, attempt) {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      "content-type": "application/json; charset=utf-8",
      "user-agent": "bpulse-indexnow/1.0",
    },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  return {
    status: res.status,
    ok: res.ok,
    retryAfter: res.headers.get("retry-after"),
    response: text.slice(0, 400),
    attempt,
  };
}

async function sendBatch(urls, batchNumber) {
  let attempt = 0;
  while (attempt < MAX_ATTEMPTS) {
    let result;
    try {
      result = await submitBatch(urls, attempt + 1);
    } catch (error) {
      result = {
        status: 0,
        ok: false,
        retryAfter: null,
        response: error instanceof Error ? error.message : String(error),
        attempt: attempt + 1,
      };
    }
    await appendLog({
      type: "batch",
      batch: batchNumber,
      count: urls.length,
      urls,
      status: result.status,
      ok: result.ok,
      attempt: result.attempt,
      response: result.response,
    });
    if (result.ok) return { ok: true, urls };
    const retryable = result.status === 0 || result.status === 429 || result.status >= 500;
    if (!retryable || attempt === MAX_ATTEMPTS - 1) {
      return { ok: false, urls, status: result.status, response: result.response };
    }
    const wait = result.retryAfter
      ? parseRetryAfter(result.retryAfter)
      : Math.min(1000 * 2 ** attempt, 30_000);
    logLine(`  batch ${batchNumber}: ${result.status}, retrying in ${wait} ms`);
    await sleep(wait);
    attempt++;
  }
  return { ok: false, urls };
}

async function main() {
  logLine(`IndexNow · ${BASE} · ${DRY ? "dry run" : "live"}`);

  const keyRes = await fetch(KEY_LOCATION, { signal: AbortSignal.timeout(20_000) });
  const keyBody = await keyRes.text();
  if (keyRes.status !== 200 || keyBody.trim() !== KEY) {
    throw new Error(
      `Key file is not readable at ${KEY_LOCATION} (status ${keyRes.status}). Fix the file before submitting.`,
    );
  }
  logLine(`Key file: 200 · ${keyBody.trim().length} chars`);

  const pages = await sitemapUrls();
  if (pages.length === 0) throw new Error("The sitemap returned no public URLs.");
  logLine(`Sitemap: ${pages.length} public URLs`);

  const state = await readState();
  const hashes = await mapLimit(pages, CONCURRENCY, async (page) => {
    const html = await fetchText(page.url);
    if (!html) return { ...page, hash: null };
    return { ...page, hash: contentHash(html) };
  });

  const sitemapPaths = new Set(pages.map((page) => page.path));
  const changed = [];
  const unchanged = [];

  for (const page of hashes) {
    if (!page.hash) {
      logLine(`  skipped (not readable): ${page.path}`);
      continue;
    }
    const previous = state.urls[page.path];
    if (FORCE || !previous || previous.deletedAt || previous.hash !== page.hash) {
      changed.push(page);
    } else {
      unchanged.push(page);
    }
  }

  const deleted = Object.entries(state.urls)
    .filter(([path, entry]) => !sitemapPaths.has(path) && !entry.deletedAt)
    .map(([path, entry]) => ({ path, url: `${BASE}${path}`, previous: entry }));

  logLine(
    `Compared: ${unchanged.length} unchanged · ${changed.length} changed or new · ${deleted.length} deleted`,
  );

  if (changed.length > 0) {
    for (const page of changed.slice(0, 15)) logLine(`  + ${page.path}`);
    if (changed.length > 15) logLine(`  … ${changed.length - 15} more`);
  }
  if (deleted.length > 0) {
    for (const page of deleted) logLine(`  - ${page.path}`);
  }

  if (DRY) {
    await appendLog({
      type: "run",
      dryRun: true,
      base: BASE,
      checked: pages.length,
      unchanged: unchanged.length,
      changed: changed.length,
      deleted: deleted.length,
    });
    logLine("Dry run: nothing submitted, state unchanged.");
    return;
  }

  const work = [
    ...changed.map((page) => ({ kind: "changed", ...page })),
    ...deleted.map((page) => ({ kind: "deleted", ...page })),
  ];

  if (work.length === 0) {
    await appendLog({
      type: "run",
      dryRun: false,
      base: BASE,
      checked: pages.length,
      unchanged: unchanged.length,
      changed: 0,
      deleted: 0,
      submitted: 0,
      failed: 0,
    });
    logLine("No changes to submit.");
    return;
  }

  let submitted = 0;
  let failed = 0;
  const submittedAt = now();

  for (let index = 0; index < work.length; index += BATCH_SIZE) {
    const batch = work.slice(index, index + BATCH_SIZE);
    const batchNumber = index / BATCH_SIZE + 1;
    const result = await sendBatch(
      batch.map((item) => item.url),
      batchNumber,
    );
    if (!result.ok) {
      failed += batch.length;
      logLine(`  batch ${batchNumber} failed: ${result.status} ${result.response}`);
      continue;
    }
    submitted += batch.length;
    for (const item of batch) {
      if (item.kind === "changed") {
        state.urls[item.path] = { hash: item.hash, submittedAt };
      } else {
        state.urls[item.path] = { ...item.previous, deletedAt: submittedAt };
      }
    }
  }

  state.updated = submittedAt;
  await writeState(state);
  await appendLog({
    type: "run",
    dryRun: false,
    base: BASE,
    checked: pages.length,
    unchanged: unchanged.length,
    changed: changed.length,
    deleted: deleted.length,
    submitted,
    failed,
  });

  logLine(`Submitted: ${submitted} · failed: ${failed}`);
  logLine(`State: ${STATE_PATH}`);
  logLine(`Log: ${LOG_PATH}`);
  if (failed > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`IndexNow failed: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
}