// Loopback-only workload. Use a new, marked disposable database for every run.
import { execFileSync } from "node:child_process";
import { randomUUID, createHmac, createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const env = process.env;
const db = new URL(env.ADMIN_DATABASE_URL);
const duration = Number(env.P003_SECONDS || 60);
if (
  env.ENVIRONMENT !== "development" ||
  env.P003_DISPOSABLE !== "1" ||
  db.hostname !== "127.0.0.1" ||
  db.pathname !== "/bpulse_p003_load_disposable" ||
  !env.SESSION_SECRET ||
  !env.P003_OUT ||
  !(duration >= 5 && duration <= 600)
)
  throw Error(
    "requires an isolated load database, test configuration and output path"
  );
function sql(input) {
  return execFileSync(
    "psql",
    [
      "-XAtq",
      "-h",
      db.hostname,
      "-p",
      db.port,
      "-U",
      db.username,
      "-d",
      db.pathname.slice(1),
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input, encoding: "utf8", env: { ...env, PGPASSWORD: db.password } }
  ).trim();
}
if (
  sql(
    "SELECT shobj_description(oid,'pg_database') FROM pg_database WHERE datname=current_database()"
  ) !== "bpulse:disposable" ||
  sql("select count(*) from users") !== "0"
)
  throw Error("refusing unmarked or nonempty database");
const origins = [8311, 8312].map(
  (port) => "http://127.0.0.1:" + port + "/api/v1/"
);
const tenants = Array.from({ length: 10 }, () => ({
  org: randomUUID(),
  project: randomUUID(),
}));
const clients = Array.from({ length: 500 }, (_, i) => {
  const { org, project } = tenants[i % 10];
  const sid = randomUUID(),
    uid = randomUUID(),
    thread = randomUUID();
  const raw = Buffer.from(
    JSON.stringify({
      sid,
      uid,
      kind: "client",
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString("base64url");
  const token =
    raw +
    "." +
    createHmac("sha256", env.SESSION_SECRET).update(raw).digest("base64url");
  const digest = createHash("sha256").update(token).digest("hex");
  return {
    uid,
    sid,
    thread,
    org,
    project,
    digest,
    headers: {
      Cookie: "bpulse_session=" + token,
      "Content-Type": "application/json",
    },
  };
});
sql(`BEGIN;
CREATE TEMP TABLE actors(i int,org uuid,p uuid,u uuid,s uuid,c uuid,d text);
INSERT INTO actors VALUES ${clients.map((a, i) => "(" + i + ",'" + [a.org, a.project, a.uid, a.sid, a.thread, a.digest].join("','") + "')").join(",")};
INSERT INTO organizations(id,name,slug) SELECT DISTINCT org,'Synthetic',org::text FROM actors;
INSERT INTO users(id,status,display_name) SELECT u,'active','Reader '||i FROM actors;
INSERT INTO identities(user_id,email,email_normalized,verified_at) SELECT u,i||'@p003.invalid',i||'@p003.invalid',now() FROM actors;
INSERT INTO organization_memberships(organization_id,user_id,role) SELECT org,u,'client' FROM actors;
INSERT INTO sessions(id,user_id,token_digest,kind,expires_at) SELECT s,u,d,'client',now()+interval '1 hour' FROM actors;
INSERT INTO projects(id,organization_id,reference,name,stage) SELECT DISTINCT p,org,'P003','Test room','active' FROM actors;
INSERT INTO project_participants(project_id,organization_id,user_id,role) SELECT p,org,u,'stakeholder' FROM actors;
INSERT INTO conversations(id,organization_id,kind,project_id) SELECT c,org,'project',p FROM actors;
INSERT INTO conversation_participants(conversation_id,user_id) SELECT c,u FROM actors UNION ALL SELECT a.c,b.u FROM actors a JOIN actors b ON b.i=(a.i+10)%500;
INSERT INTO messages(conversation_id,organization_id,author_id,author_kind,body,created_at) SELECT c,org,u,'client',repeat('Review the next release. ',8),now()-n*interval '1 minute' FROM actors CROSS JOIN generate_series(1,100)n;
INSERT INTO notifications(organization_id,user_id,kind,title,project_id,created_at) SELECT org,u,'update','Release',p,now()-n*interval '1 minute' FROM actors CROSS JOIN generate_series(1,50)n;
COMMIT; ANALYZE;`);
const report = {
  secondsPerLevel: duration,
  tenants: 10,
  users: 500,
  messages: 50000,
  notifications: 25000,
  levels: [],
};
function summary(times) {
  times.sort((a, b) => a - b);
  const q = (p) =>
    Math.round(100 * times[Math.ceil(p * times.length) - 1]) / 100;
  return { n: times.length, p50: q(0.5), p95: q(0.95), p99: q(0.99) };
}
function jobs() {
  return JSON.parse(
    sql(
      `select json_build_object('outbox', (select count(*) from outbox_events where relayed_at is null),'done',count(*) filter(where state='succeeded'),'queued',count(*) filter(where state in ('ready','retry_wait','running')),'dead',count(*) filter(where state='dead')) from platform_jobs`
    )
  );
}
for (const n of [10, 100, 500]) {
  const ac = new AbortController(),
    active = clients.slice(0, n);
  let streams = 0,
    disconnects = 0,
    misses = 0,
    foreign = 0;
  const expected = new Map(),
    recipients = new Map(),
    recipientLatency = [],
    seen = new Map(),
    latency = [],
    errors = {},
    samples = { dashboard: [], history: [], notifications: [], send: [] };
  const streaming = active.map(async (a, i) => {
    try {
      const r = await fetch(origins[1 - (i % 2)] + "events", {
        headers: a.headers,
        signal: ac.signal,
        redirect: "error",
      });
      if (!r.ok) throw Error("SSE");
      streams++;
      let s = "";
      for await (const text of r.body.pipeThrough(new TextDecoderStream())) {
        s += text;
        const parts = s.split("\n\n");
        s = parts.pop();
        for (const part of parts) {
          if (!part.includes("event: message\n")) continue;
          const e = JSON.parse(part.split("data: ")[1]);
          if (
            e.org !== a.org ||
            ![a.thread, clients[(i + 490) % 500].thread].includes(
              e.conversation
            )
          )
            foreign++;
          if (e.resource) seen.set(i + ":" + e.resource, performance.now());
        }
      }
    } catch {
    } finally {
      if (!ac.signal.aborted) disconnects++;
    }
  });
  for (let i = 0; i < 300 && streams + disconnects < n; i++) await sleep(100);
  const connected = streams;
  const start = performance.now(),
    end = start + duration * 1000;
  await Promise.all(
    active.map(async (a, i) => {
      const root = origins[i % 2];
      let step = i;
      while (performance.now() < end) {
        const k = step++ % 40;
        const op =
          k === 0 ? "send" : ["dashboard", "history", "notifications"][k % 3];
        const path =
          op === "dashboard"
            ? "workspace/overview"
            : op === "notifications"
              ? "workspace/notifications"
              : "conversations/" + a.thread + "/messages";
        const at = performance.now();
        try {
          const r = await fetch(root + path, {
            headers: a.headers,
            redirect: "error",
            signal: AbortSignal.timeout(12000),
            ...(op === "send"
              ? {
                  method: "POST",
                  body: JSON.stringify({
                    body: "Synthetic release review",
                    operation_id: randomUUID(),
                  }),
                }
              : {}),
          });
          if (!r.ok) {
            await r.arrayBuffer();
            throw Error(String(r.status));
          }
          const data = await r.json();
          if (op === "send") {
            expected.set(i + ":" + data.id, at);
            const peer = (i + 10) % clients.length;
            if (peer < n) recipients.set(peer + ":" + data.id, at);
          }
          if (
            op === "history" &&
            !data.messages?.every((m) => m.conversation_id === a.thread)
          )
            foreign++;
          samples[op].push(performance.now() - at);
        } catch (e) {
          const key =
            op + "-" + (/^[0-9]{3}$/.test(e.message) ? e.message : e.name);
          errors[key] = (errors[key] || 0) + 1;
        }
        await sleep(90 + Math.random() * 20);
      }
    })
  );
  const elapsed = (performance.now() - start) / 1000;
  await sleep(2500);
  ac.abort();
  await Promise.allSettled(streaming);
  for (const [id, at] of expected) {
    if (!seen.has(id)) misses++;
    else latency.push(seen.get(id) - at);
  }
  let recipientMisses = 0;
  for (const [id, at] of recipients) {
    if (!seen.has(id)) recipientMisses++;
    else recipientLatency.push(seen.get(id) - at);
  }
  const metrics = Object.fromEntries(
    Object.entries(samples).map(([op, t]) => [
      op,
      { ...summary(t), rps: Math.round((t.length / elapsed) * 10) / 10 },
    ])
  );
  const row = {
    users: n,
    connected,
    disconnects,
    foreign,
    errors,
    metrics,
    sse: summary(latency),
    recipientSse: recipientLatency.length ? summary(recipientLatency) : null,
    recipientMisses,
    misses,
    jobs: jobs(),
  };
  report.levels.push(row);
  console.log(JSON.stringify(row));
  writeFileSync(env.P003_OUT, JSON.stringify(report, null, 2) + "\n");
  if (
    foreign ||
    connected !== n ||
    disconnects ||
    misses ||
    recipientMisses ||
    Object.keys(errors).length
  )
    process.exitCode = 1;
  if (foreign) break;
}

const startedDrain = performance.now();
const sends = report.levels.reduce((sum, row) => sum + row.metrics.send.n, 0);
let remaining = jobs();
while ((remaining.queued || remaining.outbox) && performance.now() - startedDrain < 90000) {
  await sleep(500);
  remaining = jobs();
}
report.drain = { elapsedMs: Math.round(performance.now() - startedDrain), sends, ...remaining };
if (remaining.dead || remaining.queued || remaining.outbox || remaining.done !== sends)
  process.exitCode = 1;
console.log(JSON.stringify(report.drain));
writeFileSync(env.P003_OUT, JSON.stringify(report, null, 2) + "\n");
