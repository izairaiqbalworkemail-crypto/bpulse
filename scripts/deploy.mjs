#!/usr/bin/env node
/**
 * Deploy to production, then tell IndexNow about what changed.
 *
 * The second step only runs when the deployment succeeds. It is a separate
 * process so a failed submission never rolls back a live deploy; the exit code
 * still tells the operator that the submission needs attention.
 *
 *   pnpm deploy:prod
 */

import { spawnSync } from "node:child_process";

const vercel = process.env.VERCEL_BIN ?? "vercel";

const deploy = spawnSync(vercel, ["deploy", "--prod", "--yes"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (deploy.error) {
  console.error(`Deploy failed to start: ${deploy.error.message}`);
  process.exit(1);
}
if (deploy.status !== 0) {
  console.error(`Deploy failed with exit code ${deploy.status}. IndexNow was not run.`);
  process.exit(deploy.status ?? 1);
}

const submit = spawnSync(process.execPath, ["scripts/indexnow.mjs"], {
  stdio: "inherit",
});

if (submit.error) {
  console.error(`IndexNow failed to start: ${submit.error.message}`);
  process.exit(1);
}
process.exit(submit.status ?? 1);