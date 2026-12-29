#!/usr/bin/env node
// Concurrent load test against a running API with a seeded session.
//
// Each virtual user loops over the warm read set (overview, projects,
// conversations) for DURATION_MS, as fast as responses return. Reported:
// p50/p95/p99 per level, throughput, error count, and the API process's
// resident memory before and after, read from ps.
//
// Never run against production. BASE_URL must be a local address.

import { execSync } from "node:child_process";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8081";
const token = process.env.BENCH_TOKEN;
if (!token) {
  console.error("set BENCH_TOKEN (a seeded session token)");
  process.exit(1);
}
if (!/127\.0\.0\.1|localhost/.test(baseUrl)) {
  console.error("refusing a non-local BASE_URL");
  process.exit(1);
}

const LEVELS = (process.env.LEVELS ?? "10,100,500").split(",").map(Number);
const DURATION_MS = Number(process.env.DURATION_MS ?? 10_000);
const PATHS = ["/api/v1/workspace/overview", "/api/v1/projects", "/api/v1/conversations"];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

function apiMemoryMB() {
  try {
    const out = execSync(
      `ps -axo rss,command | grep -E 'bpulse-api' | grep -v grep | head -1`,
      { encoding: "utf8" },
    ).trim();
    const rss = Number(out.split(/\s+/)[0]);
    return Number.isFinite(rss) ? Math.round(rss / 1024) : null;
  } catch {
    return null;
  }
}

async function user(stopAt, samples, errors) {
  let i = 0;
  while (performance.now() < stopAt) {
    const path = PATHS[i++ % PATHS.length];
    const start = performance.now();
    try {
      const response = await fetch(baseUrl + path, {
        headers: { Cookie: `bpulse_session=${token}` },
      });
      await response.arrayBuffer();
      if (response.ok) {
        samples.push(performance.now() - start);
      } else {
        errors.push(response.status);
      }
    } catch {
      errors.push(0);
    }
  }
}

console.log(`# Load test · ${baseUrl} · ${DURATION_MS / 1000}s per level · paths: ${PATHS.join(", ")}`);
console.log(`| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | api RSS MB |`);
console.log(`| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`);

for (const vus of LEVELS) {
  // Warm up briefly so a cold pool does not dominate the first level.
  await user(performance.now() + 1000, [], []);

  const samples = [];
  const errors = [];
  const memBefore = apiMemoryMB();
  const stopAt = performance.now() + DURATION_MS;
  const started = performance.now();
  await Promise.all(Array.from({ length: vus }, () => user(stopAt, samples, errors)));
  const elapsed = (performance.now() - started) / 1000;
  const memAfter = apiMemoryMB();

  const sorted = samples.slice().sort((a, b) => a - b);
  console.log(
    `| ${vus} | ${samples.length} | ${(samples.length / elapsed).toFixed(0)} | ` +
      `${percentile(sorted, 50).toFixed(1)} | ${percentile(sorted, 95).toFixed(1)} | ` +
      `${percentile(sorted, 99).toFixed(1)} | ${(sorted.at(-1) ?? 0).toFixed(1)} | ` +
      `${errors.length} | ${memBefore ?? "?"}→${memAfter ?? "?"} |`,
  );
}
