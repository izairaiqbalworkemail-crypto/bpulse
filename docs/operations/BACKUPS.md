# Backups and restoration

**Date:** 26 Dec 2026
**Database:** Supabase `ntglvmqykbbpwfabhkin`, region ap-southeast-1.

---

## 1. What exists

| Layer | What | Who |
|---|---|---|
| Platform backups | Supabase's own backup and point-in-time recovery | verify in the dashboard — **the free plan's retention is not confirmed from this environment** |
| Manual dump | `pnpm db:backup` → `.backups/bpulse-<timestamp>.dump` | whoever is asked |
| Restore | `pnpm db:restore --file=…` | whoever is asked |
| Local data | `.data/` is development only, never production | — |

**The platform backup has not been verified.** That is an owner action: open the
project → Database → Backups, confirm a backup exists, note its timestamp and
retention, and record it below.

```
Platform backup last verified: not verified
Retention on this plan: unknown
```

---

## 2. Taking a backup

```bash
# production: pull DATABASE_URL from Vercel, or export it yourself
pnpm db:backup
# → .backups/bpulse-2026-12-26T01-00-00-000Z.dump

# to a chosen directory
pnpm db:backup --out=/Users/you/Documents/bpulse-backups
```

The dump is custom format, compressed, no owner and no privileges, written 0600.
It contains every brief, name and email. **Treat it like the inbox.** Do not
commit it (`.backups/` is ignored), do not email it, do not leave it in a shared
folder.

---

## 3. Restoring

```bash
# rehearsal, always safe
createdb bpulse_restore
DATABASE_URL="postgres://localhost/bpulse_restore" pnpm db:restore --file=.backups/<dump>

# onto a hosted database: deliberately, twice, and only after a fresh backup
pnpm db:backup
RESTORE_ALLOW_PRODUCTION=1 DATABASE_URL="<pooler url>" \
  pnpm db:restore --file=.backups/<dump>
```

A hosted target is **refused** unless `RESTORE_ALLOW_PRODUCTION=1`. That flag is
the deliberate step, not an accident.

The restore is additive: it creates missing tables and columns and does not drop
anything. To replace a database wholesale, drop it first, on purpose, and say so
in the log.

---

## 4. What was tested

| Check | Result |
|---|---|
| Dump of a migrated database | 14 KiB, custom format, compressed |
| Restore into an empty database | **11 tables** in the public schema |
| A seeded row survived the round trip | **yes** — `test/backup-probe-1` |
| Restore onto a hosted URL without the flag | **refused** before connecting |

The rehearsal ran against a local PostgreSQL 17, not production. A production
restore has **not** been performed and must not be until a backup exists.

---

## 5. What a backup does not cover

- **Resend.** Templates and the sending domain are in the Resend account, not the
  database. Export them separately.
- **Upstash.** Conversion claims and rate-limit counters are in Redis. They are
  not customer data and do not need a backup.
- **Vercel environment variables.** They are the deployment's configuration.
  Keep them in the dashboard and in the owner's password manager.
- **The repository.** It is in GitHub. A restore does not bring back code.

---

## 6. The rule

A backup that has never been restored is a hope, not a procedure. Rehearse the
restore into a local database at least once a quarter, and record the date here.

```
Last restore rehearsal: 26 Dec 2026 — 11 tables, seeded row recovered
```