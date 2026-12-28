/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS browser test. */
const cp = require("node:child_process"),
  assert = require("node:assert/strict");
module.exports = async function verify(db, id, origin) {
  const command = (cmd) =>
    cp.execFileSync("./node_modules/.bin/tsx", ["scripts/qa/booking.ts", cmd, id], {
      cwd: process.env.D + "/kept",
      env: {
        ...process.env,
        DATABASE_URL_APP: "postgres://kept_app@127.0.0.1:55526/m007_kept",
      },
    });
  command("init");
  const endpoint = origin + "/api/cron/sync";
  assert.equal((await fetch(endpoint)).status, 401);
  const reconcile = async () => {
    await db.query(
      "insert into client_sync_queue(submission_id,client_id) select id,client_id from submissions where id=$1 on conflict(submission_id) do update set next_attempt_at=now(), attempts=0",
      [id]
    );
    const response = await fetch(endpoint, {
      headers: { authorization: "Bearer " + process.env.CRON_SECRET },
    });
    assert.equal(response.status, 200);
    const r = await response.json();
    assert(r.synced >= 1);
    return (
      await db.query(
        "select status,representative from client_project_view where submission_id=$1",
        [id]
      )
    ).rows[0];
  };
  await reconcile();
  command("bind");
  assert.deepEqual(await reconcile(), {
    status: "active",
    representative: "aneeb",
  });
  command("revoke");
  assert.deepEqual(await reconcile(), {
    status: "active",
    representative: null,
  });
  command("init");
  assert.equal((await reconcile()).representative, "aneeb");
};
