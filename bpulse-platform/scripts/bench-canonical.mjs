#!/usr/bin/env node
/**
 * Canonical Mission 014 load harness.
 *
 * Refuses a non-local BASE_URL. Reads the session cookie from BENCH_COOKIE_FILE
 * so the token is not required on the command line. Prints no cookie, query
 * text, or customer content.
 *
 * LEVELS defaults to 10,50,100,250,500. Each level records cold then warm.
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8081";
const target = new URL(baseUrl);
if (!["127.0.0.1", "localhost", "[::1]"].includes(target.hostname) ||
    !["http:", "https:"].includes(target.protocol) || target.username || target.password ||
    target.pathname !== "/" || target.search || target.hash) {
  console.error("refusing a non-local BASE_URL");
  process.exit(1);
}

const cookieFile = process.env.BENCH_COOKIE_FILE ?? "/tmp/bpulse-bench.cookie";
const token = readFileSync(cookieFile, "utf8").trim();
if (!token) {
  console.error("BENCH_COOKIE_FILE is empty");
  process.exit(1);
}

const ids = JSON.parse(readFileSync(process.env.BENCH_IDS_FILE ?? "/tmp/bpulse-bench.ids.json", "utf8"));
const LEVELS = (process.env.LEVELS ?? "10,50,100,250,500").split(",").map(Number);
const WARM_MS = Number(process.env.DURATION_MS ?? 5000);
const COLD_MS = Number(process.env.COLD_MS ?? 1500);
const OUT = process.env.BENCH_OUT ?? "";

const endpoints = [
  { name: "dashboard", method: "GET", path: "/api/v1/workspace/overview" },
  { name: "projects", method: "GET", path: "/api/v1/projects" },
  { name: "project_detail", method: "GET", path: `/api/v1/projects/${ids.projectId}` },
  { name: "inbox", method: "GET", path: "/api/v1/conversations" },
  { name: "message_history", method: "GET", path: `/api/v1/conversations/${ids.conversationId}/messages` },
  { name: "search", method: "GET", path: "/api/v1/knowledge?q=pulse" },
  { name: "notifications", method: "GET", path: "/api/v1/workspace/notifications" },
];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

function rssMB(pattern) {
  try {
    const out = execSync(`ps -axo rss,command | grep -E '${pattern}' | grep -v grep | head -1`, { encoding: "utf8" }).trim();
    const rss = Number(out.split(/\s+/)[0]);
    return Number.isFinite(rss) ? Math.round(rss / 1024) : null;
  } catch {
    return null;
  }
}

async function poolSnapshot() {
  try {
    const response = await fetch(baseUrl + "/opsz");
    if (!response.ok) return null;
    const body = await response.json();
    return {
      pool_max: body.pool_max ?? null,
      pool_total: body.pool_total ?? null,
      pool_acquired: body.pool_acquired ?? null,
      pool_idle: body.pool_idle ?? null,
      pool_empty_acquire: body.pool_empty_acquire ?? null,
      pool_acquire_count: body.pool_acquire_count ?? null,
      pool_acquire_ms: body.pool_acquire_ms ?? null,
    };
  } catch {
    return null;
  }
}

function cpuPct(pattern) {
  try {
    const out = execSync(`ps -axo pcpu,command | grep -E '${pattern}' | grep -v grep | head -1`, { encoding: "utf8" }).trim();
    const cpu = Number(out.split(/\s+/)[0]);
    return Number.isFinite(cpu) ? cpu : null;
  } catch {
    return null;
  }
}

async function hit(endpoint) {
  const start = performance.now();
  const response = await fetch(baseUrl + endpoint.path, {
    redirect: 'error',
    method: endpoint.method,
    headers: { Cookie: `bpulse_session=${token}` },
  });
  await response.arrayBuffer();
  return { ms: performance.now() - start, ok: response.ok, status: response.status };
}

async function runLevel(endpoint, users, durationMs) {
  const samples = [];
  const errors = [];
  const errorKinds = {};
  const stopAt = performance.now() + durationMs;
  async function user() {
    while (performance.now() < stopAt) {
      try {
        const result = await hit(endpoint);
        if (result.ok) samples.push(result.ms);
        else {
          errors.push(result.status);
          errorKinds[result.status] = (errorKinds[result.status] ?? 0) + 1;
        }
      } catch (err) {
        errors.push(0);
        const kind = err && err.cause && err.cause.code ? err.cause.code : "fetch";
        errorKinds[kind] = (errorKinds[kind] ?? 0) + 1;
      }
    }
  }
  const started = performance.now();
  await Promise.all(Array.from({ length: users }, () => user()));
  const elapsed = (performance.now() - started) / 1000;
  samples.sort((a, b) => a - b);
  const total = samples.length + errors.length;
  return {
    endpoint: endpoint.name,
    users,
    requests: total,
    ok: samples.length,
    errors: errors.length,
    error_kinds: errorKinds,
    error_rate: total ? Number((errors.length / total).toFixed(4)) : 0,
    rps: Number((samples.length / elapsed).toFixed(1)),
    p50: Number(percentile(samples, 50).toFixed(1)),
    p95: Number(percentile(samples, 95).toFixed(1)),
    p99: Number(percentile(samples, 99).toFixed(1)),
    max: Number((samples.at(-1) ?? 0).toFixed(1)),
  };
}

const report = {
  started_at: new Date().toISOString(),
  base_url: baseUrl,
  levels: LEVELS,
  warm_ms: WARM_MS,
  cold_ms: COLD_MS,
  results: [],
};

for (const endpoint of endpoints) {
  if (endpoint.path.includes("undefined") || endpoint.path.includes("null")) {
    console.error("missing project or conversation id for", endpoint.name);
    process.exit(1);
  }
  for (const users of LEVELS) {
    const cold = await runLevel(endpoint, users, COLD_MS);
    cold.phase = "cold";
    cold.api_rss_mb = rssMB("bpulse-api");
    cold.api_cpu = cpuPct("bpulse-api");
    report.results.push(cold);
    const warm = await runLevel(endpoint, users, WARM_MS);
    warm.phase = "warm";
    warm.api_rss_mb = rssMB("bpulse-api");
    warm.api_cpu = cpuPct("bpulse-api");
    warm.pool = await poolSnapshot();
    report.results.push(warm);
    console.log(
      `${endpoint.name} ${users} ${warm.phase} p50=${warm.p50} p95=${warm.p95} p99=${warm.p99} rps=${warm.rps} err=${warm.errors} ${JSON.stringify(warm.error_kinds)}`,
    );
  }
}

report.finished_at = new Date().toISOString();
const text = JSON.stringify(report, null, 2);
if (OUT) writeFileSync(OUT, text);
console.log("BENCH DONE", report.results.length);
