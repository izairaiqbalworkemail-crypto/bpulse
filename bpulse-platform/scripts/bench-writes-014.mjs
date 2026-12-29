#!/usr/bin/env node
/**
 * Isolated write, notification and SSE measurements.
 * Refuses the live API port and prints no tokens or message bodies.
 */
import { readFileSync, writeFileSync } from "node:fs";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:18081";
if (!/127\.0\.0\.1:18081|localhost:18081/.test(baseUrl)) {
  console.error("refusing a non-isolated BASE_URL");
  process.exit(1);
}

const seed = JSON.parse(readFileSync("/tmp/bpulse-m014-seed.json", "utf8"));
const conversation = process.env.CERT_CONVERSATION ?? seed.conversation_id;

async function signIn(email, kind) {
  const requested = await fetch(`${baseUrl}/api/v1/auth/request-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, kind }),
  });
  if (!requested.ok && requested.status !== 202) throw new Error("sign-in request failed");
  let token = "";
  for (let i = 0; i < 20 && !token; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const mail = await (await fetch(`${baseUrl}/api/v1/dev/mail?email=${encodeURIComponent(email)}`)).json();
    const text = mail.messages?.[0]?.text ?? "";
    const match = text.match(/token=([A-Za-z0-9._~-]+)/);
    token = match?.[1] ?? "";
  }
  if (!token) throw new Error("sign-in token missing");
  const verified = await fetch(`${baseUrl}/api/v1/auth/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, kind }),
  });
  const cookie = verified.headers.get("set-cookie") ?? "";
  const match = cookie.match(/bpulse_session=([^;]+)/);
  if (!verified.ok || !match) throw new Error("sign-in verify failed");
  return match[1];
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Number(sorted[Math.max(0, index)].toFixed(1));
}

async function timed(fn) {
  const start = performance.now();
  const result = await fn();
  return { ms: performance.now() - start, ...result };
}

async function sendMessage(token, body) {
  const response = await fetch(`${baseUrl}/api/v1/conversations/${conversation}/messages`, {
    method: "POST",
    headers: {
      Cookie: `bpulse_session=${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body }),
  });
  await response.arrayBuffer();
  return { ok: response.ok, status: response.status };
}

const reader = await signIn("marcus@northwind.example", "client");
const samples = [];
let errors = 0;
for (let i = 0; i < 20; i++) {
  const result = await timed(() => sendMessage(seed.token, `cert write ${i}`));
  if (result.ok) samples.push(result.ms);
  else errors++;
}
samples.sort((a, b) => a - b);

const noteStart = performance.now();
let notices = 0;
for (let i = 0; i < 20; i++) {
  const response = await fetch(`${baseUrl}/api/v1/workspace/notifications`, {
    headers: { Cookie: `bpulse_session=${reader}` },
  });
  const page = await response.json();
  notices = (page.notifications ?? []).length;
  if (response.ok && notices > 0) break;
}
const noticeMs = performance.now() - noteStart;

async function sseOnce() {
  const controller = new AbortController();
  const started = performance.now();
  const response = await fetch(`${baseUrl}/api/v1/events`, {
    headers: { Cookie: `bpulse_session=${reader}`, Accept: "text/event-stream" },
    signal: controller.signal,
  });
  if (!response.ok || !response.body) {
    controller.abort();
    return { ok: false, ms: performance.now() - started, status: response.status };
  }
  const stream = response.body.getReader();
  const send = sendMessage(seed.token, "cert sse probe");
  const deadline = Date.now() + 4000;
  let delivered = false;
  while (Date.now() < deadline) {
    const chunk = await Promise.race([
      stream.read(),
      new Promise((resolve) => setTimeout(() => resolve({ timeout: true }), 500)),
    ]);
    if (chunk.timeout) continue;
    if (chunk.done) break;
    const text = new TextDecoder().decode(chunk.value);
    if (text.includes("message") || text.includes("conversation") || text.includes("event:")) {
      delivered = true;
      break;
    }
  }
  await send;
  controller.abort();
  return { ok: delivered, ms: performance.now() - started, status: response.status };
}

const sse = [];
let sseErrors = 0;
for (let i = 0; i < 5; i++) {
  const result = await sseOnce();
  if (result.ok) sse.push(result.ms);
  else sseErrors++;
}
sse.sort((a, b) => a - b);

const report = {
  message_persistence: {
    samples: samples.length,
    errors,
    p50: percentile(samples, 50),
    p95: percentile(samples, 95),
    p99: percentile(samples, 99),
  },
  notification_processing_ms: Number(noticeMs.toFixed(1)),
  notification_rows_seen: notices,
  sse_reconnect: {
    samples: sse.length,
    errors: sseErrors,
    p50: percentile(sse, 50),
    p95: percentile(sse, 95),
  },
};
writeFileSync("/tmp/bpulse-bench-writes-014.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
