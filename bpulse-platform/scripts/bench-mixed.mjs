#!/usr/bin/env node
// Mixed authenticated workload. Local only. Does not truncate the database.
import { execSync } from "node:child_process";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8081";
const token = process.env.BENCH_TOKEN;
const staffToken = process.env.BENCH_STAFF_TOKEN ?? "";
if (!token) {
  console.error("set BENCH_TOKEN");
  process.exit(1);
}
if (!/127\.0\.0\.1|localhost/.test(baseUrl)) {
  console.error("refusing a non-local BASE_URL");
  process.exit(1);
}

const LEVELS = (process.env.LEVELS ?? "10,100,500").split(",").map(Number);
const DURATION_MS = Number(process.env.DURATION_MS ?? 10_000);
const WARMUP_MS = Number(process.env.WARMUP_MS ?? 2_000);

const CLIENT_PATHS = [
  "/api/v1/workspace/overview",
  "/api/v1/projects",
  "/api/v1/conversations",
  "/api/v1/workspace/notifications",
  "/api/v1/knowledge",
];

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

function apiMemoryMB() {
  try {
    const out = execSync(`ps -axo rss,command | grep -E 'bpulse-api' | grep -v grep | head -1`, { encoding: "utf8" }).trim();
    const rss = Number(out.split(/\s+/)[0]);
    return Number.isFinite(rss) ? Math.round(rss / 1024) : null;
  } catch {
    return null;
  }
}

async function hit(path, cookie, samples, errors) {
  const start = performance.now();
  try {
    const response = await fetch(baseUrl + path, { headers: { Cookie: `bpulse_session=${cookie}` } });
    await response.arrayBuffer();
    if (response.ok) samples.push(performance.now() - start);
    else errors.push(response.status);
  } catch {
    errors.push(0);
  }
}

async function user(stopAt, samples, errors, sse) {
  let i = 0;
  while (performance.now() < stopAt) {
    const path = CLIENT_PATHS[i++ % CLIENT_PATHS.length];
    await hit(path, token, samples, errors);
    if (staffToken && i % 7 === 0) {
      await hit("/api/v1/admin/reviews", staffToken, samples, errors);
    }
  }
  void sse;
}

async function holdSSE(stopAt, errors) {
  try {
    const response = await fetch(baseUrl + "/api/v1/events", {
      headers: { Cookie: `bpulse_session=${token}`, Accept: "text/event-stream" },
    });
    if (!response.ok || !response.body) {
      errors.push(response.status);
      return;
    }
    const reader = response.body.getReader();
    while (performance.now() < stopAt) {
      const { done } = await reader.read();
      if (done) break;
    }
    await reader.cancel().catch(() => undefined);
  } catch {
    errors.push(0);
  }
}

console.log(`# Mixed load · ${baseUrl} · ${DURATION_MS / 1000}s · warmup ${WARMUP_MS / 1000}s`);
console.log(`| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | api RSS MB |`);
console.log(`| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`);

for (const vus of LEVELS) {
  await Promise.all(Array.from({ length: Math.min(vus, 10) }, () => user(performance.now() + WARMUP_MS, [], [], false)));
  const samples = [];
  const errors = [];
  const memBefore = apiMemoryMB();
  const stopAt = performance.now() + DURATION_MS;
  const started = performance.now();
  const workers = Array.from({ length: vus }, () => user(stopAt, samples, errors, false));
  const streams = Math.min(vus, 25);
  for (let i = 0; i < streams; i++) workers.push(holdSSE(stopAt, errors));
  await Promise.all(workers);
  const elapsed = (performance.now() - started) / 1000;
  samples.sort((a, b) => a - b);
  const memAfter = apiMemoryMB();
  console.log(
    `| ${vus} | ${samples.length} | ${Math.round(samples.length / elapsed)} | ${percentile(samples, 50).toFixed(1)} | ${percentile(samples, 95).toFixed(1)} | ${percentile(samples, 99).toFixed(1)} | ${(samples.at(-1) ?? 0).toFixed(1)} | ${errors.length} | ${memBefore ?? "-"}→${memAfter ?? "-"} |`,
  );
}
