#!/usr/bin/env node
/**
 * Isolated Gate 4 migration rehearsal.
 *
 * Creates or resets ONLY:
 *   bpulse_legacy_rehearsal
 *   bpulse_platform_rehearsal
 *
 * Never connects as a writer to bpulse_platform or bpulse_platform_test.
 * Uses synthetic fixtures. Does not call Kept or Relay.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PG17 = "/opt/homebrew/opt/postgresql@17/bin";
if (existsSync(PG17)) {
  process.env.PATH = `${PG17}:${process.env.PATH ?? ""}`;
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(ROOT, "..");
const HOST = process.env.PGHOST || "127.0.0.1";
const PORT = process.env.PGPORT || "5432";
const USER = process.env.PGUSER || process.env.USER || "mac";

const LEGACY_DB = "bpulse_legacy_rehearsal";
const PLATFORM_DB = "bpulse_platform_rehearsal";
const ALLOWED = new Set([LEGACY_DB, PLATFORM_DB]);
const FORBIDDEN = new Set([
  "bpulse_platform",
  "bpulse_platform_test",
  "bpulse",
  "bpulse_test",
  "postgres",
]);

const results = [];

function log(line) {
  process.stdout.write(line + "\n");
}

function fail(message) {
  process.stderr.write("REHEARSAL FAIL: " + message + "\n");
  process.exit(1);
}

function assertAllowed(name) {
  if (!ALLOWED.has(name) || FORBIDDEN.has(name)) {
    fail("refusing to operate on database " + name);
  }
}

function psql(database, args, input) {
  if (database !== "postgres") assertAllowed(database);
  const cmd = ["-h", HOST, "-p", String(PORT), "-U", USER, "-d", database, "-v", "ON_ERROR_STOP=1", "-X", ...args];
  const ran = spawnSync("psql", cmd, {
    encoding: "utf8",
    input,
    env: { ...process.env, PGSSLMODE: "disable" },
  });
  if (ran.status !== 0) {
    fail(`psql ${database} failed:\n${ran.stdout}\n${ran.stderr}`);
  }
  return ran.stdout;
}

function scalar(database, sql) {
  const out = psql(database, ["-t", "-A", "-c", sql]).trim();
  return out;
}

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
  if (!ok) fail(name + (detail ? ": " + detail : ""));
}

function recreate(name) {
  assertAllowed(name);
  psql("postgres", [
    "-c",
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${name}' AND pid <> pg_backend_pid();`,
  ]);
  psql("postgres", ["-c", `DROP DATABASE IF EXISTS ${name};`]);
  psql("postgres", ["-c", `CREATE DATABASE ${name};`]);
}

function applyLegacyMigrations() {
  const dir = join(REPO, "drizzle");
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  if (files.length < 21) fail("expected at least 21 legacy drizzle migrations, found " + files.length);

  psql(LEGACY_DB, [
    "-c",
    `CREATE TABLE IF NOT EXISTS rehearsal_legacy_migrations (
       version text PRIMARY KEY,
       applied_at timestamptz NOT NULL DEFAULT now()
     );`,
  ]);

  for (const file of files) {
    const raw = readFileSync(join(dir, file), "utf8").replaceAll("--> statement-breakpoint", "");
    psql(LEGACY_DB, [], raw);
    psql(LEGACY_DB, ["-c", `INSERT INTO rehearsal_legacy_migrations (version) VALUES ('${file}') ON CONFLICT DO NOTHING;`]);
  }
  return files.length;
}

function applyPlatformMigrations() {
  const url = `postgres://${USER}@${HOST}:${PORT}/${PLATFORM_DB}?sslmode=disable`;
  const ran = spawnSync(
    "go",
    ["run", "./services/platform/cmd/migrate", "-dir", "database/migrations", "-url", url],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env } },
  );
  if (ran.status !== 0) {
    fail(`platform migrate failed:\n${ran.stdout}\n${ran.stderr}`);
  }
  log(ran.stdout.trim());
}

function counts(database) {
  if (database === PLATFORM_DB) {
    return {
      users: scalar(database, "SELECT count(*) FROM users"),
      identities: scalar(database, "SELECT count(*) FROM identities"),
      organizations: scalar(database, "SELECT count(*) FROM organizations"),
      memberships: scalar(database, "SELECT count(*) FROM organization_memberships"),
      projects: scalar(database, "SELECT count(*) FROM projects"),
      participants: scalar(database, "SELECT count(*) FROM project_participants"),
      staff: scalar(database, "SELECT count(*) FROM staff_assignments"),
      enquiries: scalar(database, "SELECT count(*) FROM enquiries"),
      conversations: scalar(database, "SELECT count(*) FROM conversations"),
      messages: scalar(database, "SELECT count(*) FROM messages"),
      reviews: scalar(database, "SELECT count(*) FROM deliverable_reviews"),
      articles: scalar(database, "SELECT count(*) FROM knowledge_articles"),
      handover: scalar(database, "SELECT count(*) FROM handover_items"),
      documents: scalar(database, "SELECT count(*) FROM documents"),
      consent: scalar(database, "SELECT count(*) FROM consent_records"),
      sessions: scalar(database, "SELECT count(*) FROM sessions"),
    };
  }
  return {
    clients: scalar(database, "SELECT count(*) FROM workspace_clients"),
    submissions: scalar(database, "SELECT count(*) FROM submissions"),
    messages: scalar(database, "SELECT count(*) FROM conversation_messages"),
    reviews: scalar(database, "SELECT count(*) FROM deliverable_reviews"),
    articles: scalar(database, "SELECT count(*) FROM knowledge_articles"),
    handover: scalar(database, "SELECT count(*) FROM handover_items"),
    documents: scalar(database, "SELECT count(*) FROM project_documents"),
    sessions: scalar(database, "SELECT count(*) FROM workspace_sessions"),
  };
}

function dumpPlatform(path) {
  const ran = spawnSync(
    "pg_dump",
    ["-h", HOST, "-p", String(PORT), "-U", USER, "-d", PLATFORM_DB, "-Fc", "-f", path],
    { encoding: "utf8", env: { ...process.env, PGSSLMODE: "disable" } },
  );
  if (ran.status !== 0) fail("pg_dump failed: " + ran.stderr);
}

function restorePlatform(path) {
  recreate(PLATFORM_DB);
  const ran = spawnSync(
    "pg_restore",
    ["-h", HOST, "-p", String(PORT), "-U", USER, "-d", PLATFORM_DB, "--no-owner", path],
    { encoding: "utf8", env: { ...process.env, PGSSLMODE: "disable" } },
  );
  if (ran.status !== 0) fail('pg_restore failed: ' + ran.stderr);
  const n = scalar(PLATFORM_DB, "SELECT count(*) FROM users");
  if (!n || n === "0") {
    fail(`pg_restore failed (status ${ran.status}):\n${ran.stdout}\n${ran.stderr}`);
  }
}

function fingerprintLivePlatform() {
  const exists = scalar(
    "postgres",
    "SELECT count(*) FROM pg_database WHERE datname IN ('bpulse_platform', 'bpulse_platform_test')",
  );
  return exists;
}

function timed(label, operation) {
  const start = performance.now();
  operation();
  log(label + " elapsed_ms=" + Math.round(performance.now() - start));
}

function main() {
  if (!["127.0.0.1", "localhost"].includes(HOST) || !/^[A-Za-z_][A-Za-z_0-9]*$/.test(USER)) {
    fail("use a local rehearsal cluster with a plain PostgreSQL role name");
  }
  log("Gate 4 isolated migration rehearsal");
  log(`host ${HOST}:${PORT} user ${USER}`);

  const liveBefore = fingerprintLivePlatform();

  recreate(LEGACY_DB);
  recreate(PLATFORM_DB);
  record("reset rehearsal databases", true, `${LEGACY_DB}, ${PLATFORM_DB}`);

  const legacyFiles = applyLegacyMigrations();
  const legacyLedger = scalar(LEGACY_DB, "SELECT count(*) FROM rehearsal_legacy_migrations");
  const platformLedgerOnLegacy = scalar(
    LEGACY_DB,
    "SELECT count(*) FROM information_schema.tables WHERE table_name = 'schema_migrations'",
  );
  record(
    "legacy ledger isolated",
    legacyLedger === String(legacyFiles) && platformLedgerOnLegacy === "0",
    `${legacyLedger} drizzle files, schema_migrations absent`,
  );

  timed("platform migrations", applyPlatformMigrations);
  const platformLedger = scalar(PLATFORM_DB, "SELECT count(*) FROM schema_migrations");
  const drizzleOnPlatform = scalar(
    PLATFORM_DB,
    "SELECT count(*) FROM information_schema.tables WHERE table_name = 'rehearsal_legacy_migrations'",
  );
  const migrationFiles = readdirSync(join(ROOT, "database/migrations")).filter((name) => name.endsWith(".sql")).length;
  record(
    "platform ledger isolated",
    Number(platformLedger) === migrationFiles && drizzleOnPlatform === "0",
    `${platformLedger} platform migrations, ${migrationFiles} files`,
  );

  const overlap = scalar(
    PLATFORM_DB,
    `SELECT count(*) FROM schema_migrations WHERE version LIKE '0001%' OR version LIKE '0008%'`,
  );
  record("overlapping numeric ids stay on separate ledgers", Number(overlap) >= 1, `platform has ${overlap} overlapping-style versions`);

  psql(LEGACY_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/fixtures.sql"), "utf8"));
  const legacyCounts = counts(LEGACY_DB);
  record(
    "synthetic fixtures loaded",
    legacyCounts.clients === "4" && legacyCounts.messages === "3" && legacyCounts.sessions === "1",
    JSON.stringify(legacyCounts),
  );

  timed("map", () => psql(PLATFORM_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/map.sql"), "utf8")));
  psql(PLATFORM_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/verify.sql"), "utf8"));
  const first = counts(PLATFORM_DB);
  record("first mapping verified", true, JSON.stringify(first));

  timed("map", () => psql(PLATFORM_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/map.sql"), "utf8")));
  psql(PLATFORM_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/verify.sql"), "utf8"));
  const second = counts(PLATFORM_DB);
  const same = JSON.stringify(first) === JSON.stringify(second);
  record("idempotent remap", same, JSON.stringify(second));

  const work = mkdtempSync(join(tmpdir(), "bpulse-gate4-"));
  const dumpPath = join(work, "platform-rehearsal.dump");
  timed("base dump", () => dumpPlatform(dumpPath));
  const tailPath = join(work, "platform-with-writes.dump");
  // Simulate writes after cutover, then freeze the fixture before taking a
  // second full backup. The base alone must never be treated as lossless.
  psql(PLATFORM_DB, [], `
    BEGIN;
    INSERT INTO messages (id, conversation_id, organization_id, author_id, author_kind, author_name, body, status, created_at)
    SELECT gen_random_uuid(), conversation_id, organization_id, author_id, author_kind, author_name,
           'rehearsal post-cutover ' || n, 'published', now() + n * interval '1 ms'
    FROM (SELECT * FROM messages WHERE author_kind='client' LIMIT 1) source
    CROSS JOIN generate_series(1,1000) n;
    UPDATE projects SET name = 'rehearsal updated ' || name;
    COMMIT;
  `);
  const fingerprint = () => scalar(PLATFORM_DB, `
    SELECT md5(string_agg(record, '|' ORDER BY record))
    FROM (SELECT row_to_json(m)::text AS record FROM messages m
          UNION ALL SELECT row_to_json(p)::text FROM projects p) records`);
  const written = fingerprint();
  record("writes after base backup", scalar(PLATFORM_DB, "SELECT count(*) FROM messages") === "1003" &&
    scalar(PLATFORM_DB, "SELECT count(*) FROM projects WHERE name LIKE 'rehearsal updated %'") === "3",
    "1000 new messages, 3 updated projects");
  timed("frozen dump with writes", () => dumpPlatform(tailPath));

  psql(PLATFORM_DB, ["-c", "DELETE FROM messages; DELETE FROM conversations; DELETE FROM documents;"]);
  const damaged = scalar(PLATFORM_DB, "SELECT count(*) FROM messages");
  record("destructive attempt damaged rehearsal only", damaged === "0", "messages=" + damaged);

  timed("base restore", () => restorePlatform(dumpPath));
  psql(PLATFORM_DB, [], readFileSync(join(ROOT, "scripts/rehearsal/verify.sql"), "utf8"));
  const restored = counts(PLATFORM_DB);
  record("rollback restored dump", JSON.stringify(restored) === JSON.stringify(first), JSON.stringify(restored));

  record("base omits later writes", fingerprint() !== written, "base alone unsafe");
  timed("restore with writes", () => restorePlatform(tailPath));
  record("recovered post-cutover writes", fingerprint() === written &&
    scalar(PLATFORM_DB, "SELECT count(*) FROM consent_records") === "0",
    "all message and project rows match frozen state, no consent invented");
  const liveAfter = fingerprintLivePlatform();
  record(
    "protected platform database catalog count preserved",
    liveBefore === liveAfter && liveBefore === (process.env.REHEARSAL_ISOLATED === "1" ? "0" : "2"),
    `catalog count ${liveBefore} -> ${liveAfter}`,
  );

  const report = {
    passed: results.every((row) => row.ok),
    results,
    legacyCounts,
    platformCounts: first,
    dumpPath,
  };
  const reportPath = join(work, "rehearsal-result.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  log("RESULT " + reportPath);
  log("REHEARSAL OK");
}

main();
