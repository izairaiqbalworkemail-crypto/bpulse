// Synthetic local fixtures only. Both probes persist records.
const fs = require("node:fs");
if (process.env.P002_DISPOSABLE !== "1" || !process.env.SEED_FILE) {
  throw new Error(
    "Set P002_DISPOSABLE=1 and SEED_FILE for the disposable local stack"
  );
}
const seed = JSON.parse(fs.readFileSync(process.env.SEED_FILE, "utf8"));
const local = (key) => {
  const port = Number(process.env[key]);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Set " + key + " to a loopback port");
  return "http://127.0.0.1:" + port;
};
const base = local("API_PORT") + "/api/v1/",
  cookie = (t) => ({ Cookie: "bpulse_session=" + t }),
  headers = cookie(seed.token);
const stats = (times) => {
  const a = times.slice().sort((a, b) => a - b),
    q = (p) => Number((a[Math.ceil(a.length * p) - 1] || 0).toFixed(2));
  return { samples: a.length, p50: q(0.5), p95: q(0.95), p99: q(0.99) };
};
const path = "conversations/" + seed.conversation_id + "/messages";
(async () => {
  const sizes = {};
  for (const name of [
    "workspace/overview",
    "projects",
    path,
    "workspace/notifications",
  ]) {
    const res = await fetch(base + name, { headers });
    if (!res.ok) throw Error("read " + res.status);
    sizes[name === path ? "history" : name] = (
      await res.arrayBuffer()
    ).byteLength;
  }
  const ctrl = new AbortController();
  const res = await fetch(base + "events?org=" + seed.organization_id, {
    headers: cookie(seed.staff_token),
    signal: ctrl.signal,
  });
  if (!res.ok) throw Error("stream " + res.status);
  const stream = res.body.getReader(),
    events = new Map();
  let buffer = "",
    ready = false;
  const t = new TextDecoder();
  const loop = (async () => {
    try {
      for (;;) {
        const { value, done } = await stream.read();
        if (done) break;
        buffer += t.decode(value, { stream: true });
        const pieces = buffer.split("\n\n");
        buffer = pieces.pop();
        for (const block of pieces) {
          if (block.includes(": connected")) ready = true;
          const raw = block.split("data: ")[1];
          if (!raw) continue;
          const data = JSON.parse(raw);
          if (data.type === "message.created" && !events.has(data.resource))
            events.set(data.resource, performance.now());
        }
      }
    } catch {}
  })();
  for (let i = 0; i < 40 && !ready; i++)
    await new Promise((r) => setTimeout(r, 50));
  if (!ready) throw Error("stream not ready");
  const samples = [],
    ids = [],
    start = performance.now();
  let errors = 0;
  for (let i = 0; i < 16; i++) {
    const at = performance.now(),
      response = await fetch(base + path, {
        headers: { ...headers, "Content-Type": "application/json" },
        method: "POST",
        body: JSON.stringify({
          body: "Timing check " + (i + 1),
          operation_id: crypto.randomUUID(),
        }),
      });
    const row = await response.json();
    if (response.status !== 201) {
      errors++;
      continue;
    }
    ids.push([row.id, at]);
    samples.push(performance.now() - at);
  }
  const rps = Number(
    ((samples.length * 1000) / (performance.now() - start)).toFixed(1)
  );
  await new Promise((r) => setTimeout(r, 700));
  ctrl.abort();
  await loop;
  const sse = ids
    .filter(([id]) => events.has(id))
    .map(([id, at]) => events.get(id) - at);
  const report = {
    bytes: sizes,
    writes: { ...stats(samples), errors, rps },
    sse: { ...stats(sse), missed: ids.length - sse.length },
  };
  console.log(JSON.stringify(report, null, 2));
  if (errors || report.sse.missed) process.exitCode = 1;
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
