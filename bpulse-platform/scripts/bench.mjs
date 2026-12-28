#!/usr/bin/env node
// Measures HTTP latency against a running API with a real seeded dataset.
//
// It reports p50, p95 and p99 with the conditions that produced them, because
// a number without its context is a claim, not a measurement.

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8080";
const token = process.env.BENCH_TOKEN;
const conversationId = process.env.BENCH_CONVERSATION;

if (!token || !conversationId) {
  console.error("set BENCH_TOKEN and BENCH_CONVERSATION (see docs/BENCHMARKS.md)");
  process.exit(1);
}

const WARMUP = 20;
const SAMPLES = Number(process.env.SAMPLES ?? 300);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
}

async function timed(path, options = {}) {
  const start = performance.now();
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Cookie: `bpulse_session=${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const body = await response.text();
  const ms = performance.now() - start;
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}: ${body.slice(0, 200)}`);
  }
  return ms;
}

async function measure(name, fn) {
  for (let i = 0; i < WARMUP; i++) await fn();

  const samples = [];
  for (let i = 0; i < SAMPLES; i++) samples.push(await fn());

  const sorted = samples.slice().sort((a, b) => a - b);
  const total = sorted.reduce((sum, n) => sum + n, 0);

  return {
    name,
    n: samples.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    mean: total / sorted.length,
    max: sorted[sorted.length - 1],
  };
}

const results = [];

results.push(await measure("GET /auth/session", () => timed("/api/v1/auth/session")));
results.push(await measure("GET /workspace/overview", () => timed("/api/v1/workspace/overview")));
results.push(await measure("GET /conversations", () => timed("/api/v1/conversations")));
results.push(
  await measure("GET /conversations/{id}/messages", () =>
    timed(`/api/v1/conversations/${conversationId}/messages?limit=50`),
  ),
);
results.push(await measure("GET /projects", () => timed("/api/v1/projects")));

// A persisted write, with a fresh idempotency key per request so each one is
// real work rather than a cache hit.
results.push(
  await measure("POST /conversations/{id}/messages", () =>
    timed(`/api/v1/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body: `benchmark write ${crypto.randomUUID()}`, operation_id: crypto.randomUUID() }),
    }),
  ),
);

const width = 34;
console.log(`\nBreakthrough Pulse API · ${baseUrl}`);
console.log(`samples=${SAMPLES} warmup=${WARMUP} conversation=${conversationId}\n`);
console.log(
  "operation".padEnd(width) + "p50".padStart(8) + "p95".padStart(8) + "p99".padStart(8) + "mean".padStart(8) + "max".padStart(8),
);
console.log("-".repeat(width + 32));

for (const r of results) {
  console.log(
    r.name.padEnd(width) +
      `${r.p50.toFixed(1)}`.padStart(8) +
      `${r.p95.toFixed(1)}`.padStart(8) +
      `${r.p99.toFixed(1)}`.padStart(8) +
      `${r.mean.toFixed(1)}`.padStart(8) +
      `${r.max.toFixed(1)}`.padStart(8),
  );
}
console.log("\nlatency in milliseconds, single process, local PostgreSQL on loopback\n");
