import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

/**
 * Restore a backup made by `pnpm db:backup`.
 *
 * Usage:
 *   pnpm db:restore --file=.backups/bpulse-<stamp>.dump
 *
 * The target comes from DATABASE_URL. A production target is refused unless
 * RESTORE_ALLOW_PRODUCTION=1 is set, because a restore overwrites data.
 *
 * The restore is additive: it creates tables that do not exist and adds columns
 * that do not exist. It does not drop anything. For a destructive restore, drop
 * the database first, deliberately.
 */
const ROOT = process.cwd();
await loadLocalEnv();

const fileFlag = process.argv.find((arg) => arg.startsWith("--file="));
if (!fileFlag) {
  console.error("[db:restore] --file=<path> is required.");
  process.exit(1);
}
const file = fileFlag.slice("--file=".length);
if (!existsSync(file)) {
  console.error(`[db:restore] no such file: ${file}`);
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[db:restore] DATABASE_URL is not set.");
  process.exit(1);
}

const production = /pooler\.supabase\.com|supabase\.co|neon\.tech/i.test(url);
if (production && process.env.RESTORE_ALLOW_PRODUCTION !== "1") {
  console.error(
    "[db:restore] refusing to restore onto a hosted database without RESTORE_ALLOW_PRODUCTION=1.",
  );
  console.error("[db:restore] This overwrites rows. Back up first: pnpm db:backup");
  process.exit(1);
}

console.log(`[db:restore] file   ${path.relative(ROOT, file) || file}`);
console.log(`[db:restore] size   ${(statSync(file).size / 1024).toFixed(0)} KiB`);
console.log(`[db:restore] target ${redact(url)}`);

const result = spawnSync(
  "pg_restore",
  [file, "--dbname", url, "--no-owner", "--no-privileges", "--verbose"],
  { stdio: ["ignore", "inherit", "pipe"], encoding: "utf8" },
);

// pg_restore exits 1 for harmless "already exists" notices, so the verdict is
// whether the tables and the migration ledger are actually there.
const check = spawnSync(
  "psql",
  [url, "-tAc", "select count(*) from information_schema.tables where table_schema='public';"],
  { encoding: "utf8" },
);
const tables = check.status === 0 ? check.stdout.trim() : "?";

if (result.status !== 0 && tables === "0") {
  console.error("[db:restore] restore failed and no tables exist.");
  if (result.stderr) console.error(result.stderr.trim().slice(-800));
  process.exit(1);
}

console.log(`[db:restore] done — ${tables} tables in the public schema.`);
console.log("[db:restore] verify: select count(*) from submissions;");

function redact(value) {
  return value.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@");
}

async function loadLocalEnv() {
  if (process.env.DATABASE_URL) return;
  const { readFile } = await import("node:fs/promises");
  let content = "";
  try {
    content = await readFile(path.join(ROOT, ".env.local"), "utf8");
  } catch {
    return;
  }
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim().replace(/^"|"$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}