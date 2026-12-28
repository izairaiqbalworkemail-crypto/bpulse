# PLATFORM RELEASE

**Mission:** 005 — the client platform
**State:** release candidate, not deployed

---

## 1. Release contents

| Layer | Contents |
|---|---|
| Database | Migrations `0014`–`0017`, additive only |
| Client portal | `/workspace/projects/**`, `/workspace/notifications`, the redesigned overview |
| Operations desk | `/admin/clients`, `/admin/projects/**`, `/admin/updates`, `/admin/deliverables`, grouped navigation |
| API | `POST /api/admin/documents`, `POST /api/admin/documents/[id]`, `GET /api/workspace/documents/[id]` |
| Library | `src/lib/platform/**` |
| Design | The portal and desk now share the landing page's tokens and type |

Excluded from this release: the public marketing pages, the SEO routes, the
Kept integration, and the existing request and conversation surfaces, none of
which were modified.

---

## 2. Migration ordering

Apply in this order. Each is additive and safe to run while the application is
live; none drops, renames or rewrites an existing column or table.

| Order | Migration | Adds |
|---|---|---|
| 1 | `0014_client_engagements.sql` | Organizations, memberships, engagements, participants, request links |
| 2 | `0015_client_delivery.sql` | Milestones, updates, deliverables, versions, reviews |
| 3 | `0016_client_knowledge.sql` | Documents, decisions, knowledge, handover, notifications, preferences |
| 4 | `0017_engagement_engineers.sql` | Engineers, `workspace_clients.last_seen_at` |

`0000`–`0013` are unchanged. The runner refuses to re-apply a migration whose
checksum changed, so an edited migration cannot be applied silently over a live
database.

### 2.1 Verify after applying

```sql
select count(*) from _bpulse_migrations;            -- 17
select to_regclass('public.engagements') is not null;          -- t
select to_regclass('public.deliverable_versions') is not null; -- t
select to_regclass('public.project_documents') is not null;    -- t
select to_regclass('public.client_notifications') is not null; -- t
```

### 2.2 Fresh install

```bash
DATABASE_URL=… pnpm db:migrate
```

Rehearsed on an isolated PostgreSQL 17 cluster from an empty database: all 17
migrations apply in order.

---

## 3. Environment

New variables, all optional except the storage one in production:

| Variable | Purpose | Required |
|---|---|---|
| `DOCUMENT_STORAGE_DIR` | Private local storage root | Development and test |
| `DOCUMENT_S3_BUCKET` | Production object storage | Production, when documents are enabled |

No new secret is required for the platform itself. Email continues to use the
existing `RESEND_API_KEY` and `RESEND_FROM`.

### 3.1 Object storage, not yet wired

`src/lib/platform/storage.ts` writes to a private local directory. In production
without `DOCUMENT_STORAGE_DIR` it refuses to write rather than falling back to a
public path.

To enable S3-compatible storage, implement the adapter behind the same four
functions (`putObject`, `getObject`, `removeObject`, `documentKey`) and set the
bucket credentials. The rest of the platform does not change.

---

## 4. Pre-deploy checklist

| Check | State |
|---|---|
| Typecheck, lint, build | PASS |
| Unit tests | PASS, 350 passed / 63 skipped |
| Integration tests | PASS, 413 passed |
| Browser, 9 widths | PASS, 17 tests |
| Migrations reviewed | PASS, additive only |
| Backup and restore rehearsed | PASS, previous mission |
| Email genuinely operational | **BLOCKED**, Resend domain unverified |
| Rollback path | Defined below |

---

## 5. Deploy

1. Back up production: `pnpm db:backup`.
2. Merge to `main`. The `seo` workflow runs typecheck, lint, unit tests and the
   IndexNow checks.
3. Apply migrations against the **session** pooler (port 5432) or the direct
   host. Do not use the transaction pooler for DDL:
   ```bash
   DATABASE_URL="postgres://postgres.<project>:<pw>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require" \
     pnpm db:migrate
   ```
4. Vercel deploys `main` automatically. Confirm the new deployment is `Ready`.
5. Verify health: `/`, `/workspace`, `/check`, `/api/status` return 200, and
   `/admin` without a session returns 404.
6. Confirm the ledger is at 17 and the new tables exist.
7. Check the deployment log for errors for five minutes.

Do not deploy the client portal before the migrations. The pages query tables
that would not exist.

---

## 6. Rollback

The migrations are additive, so the application can roll back independently of
the schema.

| Scenario | Action |
|---|---|
| Application regression | Roll back the Vercel deployment to the previous release. The new tables are unused by the old code. |
| A migration must be undone | Drop the new tables in reverse order. Nothing existing references them. |
| Data must be restored | `RESTORE_ALLOW_PRODUCTION=1 pnpm db:restore <dump>` |

Rollback SQL, if the schema must go:

```sql
drop table if exists notification_preferences, client_notifications,
  handover_items, knowledge_articles, decision_records, project_documents,
  deliverable_reviews, deliverable_versions, deliverables, project_updates,
  milestones, engagement_requests, engagement_participants, engagement_engineers,
  engagements, client_memberships, client_organizations cascade;
alter table workspace_clients drop column if exists last_seen_at;
```

---

## 7. Remaining owner actions

| # | Action | Why |
|---|---|---|
| 1 | Verify `notify.bpulse.dev` in Resend and add the records in Cloudflare | No email leaves the system until this is done |
| 2 | Configure production object storage | Documents cannot be uploaded in production without it |
| 3 | Decide whether uploads need malware scanning | The default is quarantine; scanning would allow automatic clearing |
| 4 | Deploy, then run the journey in production with a labelled test enquiry | The journey has only been run against an isolated database |

---

## 8. How to run the journey locally

```bash
# isolated database
createdb mg5_int
DATABASE_URL=postgres://postgres@127.0.0.1:5432/mg5_int pnpm db:migrate
DATABASE_URL=postgres://postgres@127.0.0.1:5432/mg5_int node scripts/seed-platform.mjs

# application
DATABASE_URL=postgres://postgres@127.0.0.1:5432/mg5_int PORT=3280 pnpm dev
```

The seed refuses to run against any host other than `127.0.0.1`, `localhost` or
`::1`. It prints the two session cookies and the project URLs.
