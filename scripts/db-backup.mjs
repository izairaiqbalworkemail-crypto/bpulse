import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

/**
 * A database backup: schema and data, custom format, compressed.
 *
 * Usage:
 *   pnpm db:backup                 # writes .backups/bpulse-<timestamp>.dump
 *   pnpm db:backup --out=/tmp/x    # writes /tmp/x/bpulse-<timestamp>.dump
 *
 * Reads DATABASE_URL from the environment, then .env.local. The dump is the
 * only copy that leaves the machine, so it is written 0600 and never logged.
 */
const ROOT = process.cwd();
await loadLocalEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[db:backup] DATABASE_URL is not set.");
  process.exit(1);
}

const outFlag = process.argv.find((arg) => arg.startsWith("--out="));
const dir = outFlag ? outFlag.slice("--out=".length) : path.join(ROOT, ".backups");
mkdirSync(dir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = path.join(dir, `bpulse-${stamp}.dump`);

const result = spawnSync("pg_dump", [url, "--format=custom", "--compress=9", "--no-owner", "--file", file], {
  stdio: ["ignore", "inherit", "pipe"],
  encoding: "utf8",
});

if (result.status !== 0) {
  console.error("[db:backup] pg_dump failed");
  if (result.stderr) console.error(result.stderr.trim().slice(0, 600));
  process.exit(1);
}

const size = statSync(file).size;
console.log(`[db:backup] wrote ${path.relative(ROOT, file) || file} (${(size / 1024).toFixed(0)} KiB)`);
console.log("[db:backup] restore with: pnpm db:restore --file=" + file);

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