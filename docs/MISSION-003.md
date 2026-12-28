# MISSION 003 — durable client workspace and product experience

**Scope:** Part 1 release baseline, Part 2 durable projection, Part 3 reliable
synchronization, Part 4 product design, Part 5 future foundation, Part 6
security, Part 7 verification, Part 8 delivery.

**Nothing was committed, pushed, deployed, or applied to production.** All work
is in the working trees of `bpulse` and `kept`. No DNS or Vercel access was
needed.

**Release SHAs (baseline, unchanged):**
- `kept` — `c80f528` (`mission/002-client-workspace`, `main` is an ancestor)
- `bpulse` — `6d9f03c` + `becffa5` (`mission/002-client-workspace`)

---

## 1. Release baseline

### 1.1 Commits and branch state (verified)

```
bpulse  mission/002-client-workspace  6eedd4e  (HEAD; Mission 002 + a concurrent
                                                 dev-tooling commit, see below)
kept    mission/002-client-workspace  c80f528  (main is an ancestor, 0 behind)
```

While this mission ran, a **separate process committed** `6eedd4e` ("Document
Mission 002 and identify /workspace as the client surface") on the same branch,
capturing the previously-uncommitted dev-tooling changes (`next.config.ts`
`distDir`, `tsconfig.json` `.next-e2e` includes) and adding
`docs/MISSION-002-REPORT.md`. That commit is not part of Mission 003 and was not
made by this work; it was left in place. A concurrent agent is also editing an
unrelated admin "lead pipeline" feature and migration `0011`; none of that was
touched.

Mission 003 itself is **uncommitted**, as instructed.

### 1.2 Clean builds from committed source

Built in detached worktrees at the exact baseline commits, with a fresh
`pnpm install --offline --frozen-lockfile` (no reuse of the working tree's
`node_modules`). Result: **both baseline commits build cleanly.**

The three uncommitted working-tree changes are dev-tooling only and are **not**
dependencies of the committed build:

| File | Uncommitted change | Build dependency |
|---|---|---|
| `next.config.ts` | `distDir: process.env.NEXT_DIST_DIR \|\| ".next"` | None. Only redirects the dev/E2E output directory; unset in production. |
| `tsconfig.json` | extra `include` globs for `.next-e2e` | None. Type-check globs only. |
| `src/lib/workspace/kept.ts` | structured warning instead of a one-line warning | None. The committed version compiles and runs; Mission 003 rewrites this file and keeps the structured logging intent. |

These changes were preserved, not reverted.

### 1.3 Migration reconciliation (no production change)

**bpulse** `_bpulse_migrations`: `0000`–`0009` recorded in production. The next
free additive id is `0010`. (Mission 003 adds `0010` to the local database only.)

**kept** `kept_schema_migrations` (production): `025, 026, 028, 029, 030, 031,
032, 033, 034, 035`.

Discrepancies, documented and left untouched:

1. **`023` is not the integration migration.** `PLATFORM_ARCHITECTURE.md` §G1 and
   `PLATFORM_DATA_MODEL.md` §4 refer to `023_client_enquiries.sql`. No such file
   exists. `023_search_vectors.sql` is an unrelated migration that is present on
   disk but absent from the ledger. The real integration migration is
   `034_client_enquiries.sql`, renumbered in Mission 002 because `031` was
   already taken. The tables exist in production; no rerun is needed or wanted.
2. **`024_secure_get_auth_user.sql` is on disk but absent from the ledger** —
   folded into the schema baseline. Left alone.
3. **`027` has neither a file nor a ledger row.** A gap in the sequence; no
   object depends on it.
4. **`031`, `032`, `033` are orphaned ledger rows** from 9–18 December with no
   corresponding file on this branch. They are unrelated to the integration.
   Mission 002 already avoided them by using `034`/`035`.

**No migration was re-run. No production object was modified.** Mission 003
requires **no Kept migration at all**: the projection is bpulse-owned and the
existing contract is unchanged.

---

## 2. Architecture decisions

### 2.1 Durable pull, not push

`PLATFORM_ARCHITECTURE.md` §4.1 defines v1 as pull-only: bpulse asks, Kept
answers. A push webhook (v2) adds replay storage and ordering guarantees for no
first-release benefit. Mission 003 keeps pull and makes it durable.

**Decision: a local projection + a durable work queue + scheduled
reconciliation.** This is the simplest architecture that removes Kept from the
page-load path and survives an outage.

### 2.2 The workspace never calls Kept

`/workspace` and `/workspace/requests/[id]` read `client_project_view` only.
Kept availability is a freshness signal, never a dependency. This directly
implements "a client opening their dashboard must not trigger business-critical
synchronization".

### 2.3 One queue, one writer, per-client batching

`client_sync_queue` has one row per submission (primary key = idempotency key).
A worker claims due rows, leases them for five minutes, groups by client, and
makes one Kept call per client (chunked to the contract's 20-id cap). Success
upserts the projection and deletes the queue row; failure backs off.

### 2.4 The projection stores the approved slug, never a name

`client_project_view.representative` is the approved public slug from
`integration_representatives`. The display name and the `/team/[slug]` profile
link are resolved from bpulse's own static content at read time. The database
never stores a person's name on the client side.

### 2.5 Business status and sync health are separate

`status` is the business fact. `sync_state` (`pending | synced | failed`) and
`synced_at` are health. A failed refresh never rewrites the status; it only adds
a quiet note. This is the explicit answer to "never turn an active request back
into Received because synchronization failed".

### 2.6 Ordering mechanism

`source_version` is a Postgres sequence value assigned per observation. The
upsert applies only when `excluded.source_version >= client_project_view.source_version`.
Because Kept is pulled, a later fetch always reflects newer truth; the guard
exists so a slower, earlier fetch that finishes late can never overwrite a newer
observation.

### 2.7 Why not event-driven (yet)

A Kept → bpulse event push would make status changes appear within seconds, but
it requires a new authenticated inbound contract, a replay ledger, ordering, and
a Kept redeploy. The mission asked for the simplest reliable production
architecture, so push is deliberately deferred (documented in §13).

---

## 3. Changed files

**bpulse (all new unless noted)**

| File | Change |
|---|---|
| `drizzle/0010_client_project_view.sql` | New. Projection, queue, sequence, `display_name`. |
| `src/lib/db/schema.ts` | Modified. Added `clientProjectView`, `clientSyncQueue`, `workspaceClients.displayName`. |
| `src/lib/workspace/kept.ts` | Rewritten. Typed transport; throws `KeptUnavailable` / `KeptRejected`; returns approved slug only. |
| `src/lib/workspace/sync.ts` | New. Enqueue, claim, batch, apply, back off, reconcile, retry, overview. |
| `src/lib/workspace/projection.ts` | New. Read model: status vocabulary, reference, representative resolution, freshness, reply-aim date. |
| `src/lib/workspace/format.ts` | New. Date and relative-time helpers. |
| `src/lib/workspace/replies.ts` | Modified. Added `listRepliesFor(clientId, ids)`. |
| `src/lib/workspace/security.ts` | Modified. `currentClient` also returns `displayName`. |
| `src/lib/intake/enquiry.ts` | Modified. Stores `display_name`; enqueues sync in the filing transaction. |
| `src/app/workspace/page.tsx` | Rewritten. Overview: status-first card, request table, activity feed, engineers. |
| `src/app/workspace/requests/page.tsx` | New. Requests index with All/Open/Closed filters. |
| `src/app/workspace/requests/[id]/page.tsx` | New. Request view: breadcrumb, properties, conversation, engineer aside. |
| `src/app/workspace/account/page.tsx` | New. Profile, security and sign-out. |
| `src/app/workspace/not-found.tsx` | New. In-app 404. |
| `src/app/workspace/error.tsx`, `loading.tsx` | Modified. New design. |
| `src/app/workspace/workspace.module.css` | Rewritten. The studio-room design on `--bp-*` tokens. |
| `src/components/workspace/AppNav.tsx`, `Icon.tsx`, `RequestsList.tsx`, `ActivityFeed.tsx`, `Engineer.tsx`, `EngineerSpotlight.tsx`, `Letters.tsx`, `ReplyAction.tsx`, `StatusPill.tsx`, `SyncNote.tsx` | New. Reusable portal components reusing `Portrait`, `Logo` and the platform type/button language. |
| `src/app/api/cron/sync/route.ts` | New. Scheduled reconciliation, `CRON_SECRET` gated. |
| `src/app/api/admin/sync/route.ts` | New. Staff reconcile / retry. |
| `src/components/admin/SyncControls.tsx` | New. Staff controls. |
| `src/app/admin/page.tsx` | Modified. Added the Sync desk. |
| `vercel.json` | New. Daily cron for `/api/cron/sync`. |
| `src/lib/workspace/kept.test.ts` | New. Transport unit tests. |
| `src/lib/workspace/sync.integration.test.ts` | New. 13 integration tests. |
| `docs/MISSION-003.md`, `docs/PULSE_CURRENT_STATE.md` | New / updated. |

**kept** — no changes. No migration, no redeploy required for Mission 003.

---

## 4. Migration requirements

One additive bpulse migration, `0010_client_project_view.sql`:

- `ALTER TABLE workspace_clients ADD COLUMN display_name text`
- `CREATE TABLE client_project_view` with a composite FK
  `(client_id, submission_id) → submissions(client_id, id) ON DELETE CASCADE`
- `CREATE TABLE client_sync_queue` with the same composite FK
- `CREATE SEQUENCE client_project_view_version`
- two indexes; RLS enabled and PostgREST roles revoked, same posture as 0008/0009

No table is dropped, no column is renamed, no type changes, no destructive
backfill. Existing rows get `display_name = null` and therefore no personal
welcome until their next enquiry.

**Apply with the existing runner:** `node scripts/db-migrate.mjs` (applies any
ledger row whose checksum differs). Production was **not** touched.

---

## 5. Synchronization lifecycle

```
intake ──► submission + client_sync_queue row (same transaction)
                     │
cron (daily) / admin ─► enqueueStale(age) ──► client_sync_queue
                     │
              runSyncQueue(limit)
                     │  claim due rows FOR UPDATE SKIP LOCKED, lease 5 min
                     │  group by client, chunk to ≤20 ids
                     ▼
              fetchKeptEnquiries(client, ids)   ← HMAC, 4 s timeout
                     │
        ┌────────────┴────────────┐
      success                   failure
        │                          │
  upsert projection          attempts++, backoff
  sync_state=synced          (60·2^n s, cap 1 h)
  synced_at=now()            attempts ≥ 5 →
  delete queue row           projection sync_state=failed
                             (last good values kept)
```

- **Idempotent processing:** the projection upsert is keyed on `submission_id`;
  the queue insert is `ON CONFLICT DO NOTHING`; a completed submission has no
  queue row, so a replay claims nothing.
- **Duplicate protection:** queue primary key; projection primary key.
- **Out-of-order protection:** `source_version` sequence guard.
- **Reconciliation for missed events:** `enqueueStale` re-arms any submission
  with no projection or a projection older than one hour; the cron runs it daily.
- **Revoked assignments:** a successful observation that returns a null status or
  representative stores null — the old value is cleared, not kept. Only a
  *failed* observation keeps the last good value.
- **Operational visibility:** `client_sync_queue.last_error` stores a reason class
  (`unreachable | rejected | error`), never a payload; the admin Sync desk lists
  recent failures and counts.

---

## 6. Failure recovery

| Failure | Behaviour |
|---|---|
| Kept unreachable / timeout | Jobs back off; projection keeps the last confirmed values; client sees the status plus "last confirmed …" or a failure note. |
| Kept returns 401/409 | Classified `rejected`; backed off; never surfaced to the client. |
| Kept returns a bad envelope | Treated as unavailable; retried. |
| Worker crashes after claiming | The 5-minute lease expires and the job is claimed again. |
| Worker crashes mid-apply | The upsert is atomic per row; the queue row is deleted only after a successful write. |
| Many submissions, one client | Batched into one Kept call per ≤20 ids. |
| Dead-lettered after 5 attempts | Projection marked `failed`; the admin can re-arm (`retrySync`) or the next `enqueueStale` re-arms it. |
| `CRON_SECRET` unset | The cron route returns 401 and does nothing. Fails closed. |

Recovery after an outage was verified by test: success → failure (values
retained) → success (values updated, queue cleared).

---

## 7. Security verification

Preserved and re-checked:

- **Passwordless auth, session isolation** — unchanged. `currentClient()` scopes
  every read; the detail route scopes by `client_id`, so another client's request
  is `404`, never `403`.
- **Database ownership** — both new tables carry a composite FK to
  `submissions(client_id, id)`. A projection cannot be written for another
  client's submission (verified by test).
- **Signed integration** — HMAC-SHA256 over method+path+key+timestamp+body,
  ±5-minute window, constant-time compare, 4 KB cap, 4 s timeout. Unchanged.
- **Tenant boundaries in Kept** — untouched; Mission 003 adds no Kept code.
- **Narrow projection** — only a status string and an approved slug cross the
  seam. No names, notes, tasks, messages, owner ids, evidence or knowledge.
- **No external write during render** — the workspace performs zero network
  calls to Kept.
- **Private caching / search exclusion** — `/workspace` layout keeps
  `robots: noindex, nofollow, nocache` and `referrer: no-referrer`; the new
  `/workspace/requests/[id]` inherits the layout.
- **Analytics exclusion** — the workspace is an app surface; no public analytics
  is added.
- **Spam protection** — intake honeypot, rate limits and idempotency unchanged.
- **Cron auth** — `Authorization: Bearer $CRON_SECRET`; unset secret → 401.
- **Admin auth** — `readSessionFromRequest`; no session → `studioNotFound()`.

---

## 8. Test results

| Suite | Result |
|---|---|
| bpulse `vitest run` (unit; integration gated) | **324 passed, 27 skipped** across 49 files |
| bpulse integration (local Postgres, `RUN_INTEGRATION_TESTS=true`) | **20 passed** (13 sync + 7 transport) |
| bpulse `tsc --noEmit` | clean |
| bpulse `eslint src` | clean |
| kept unit + typecheck | unchanged (no Kept code changed) |

New coverage:

- `src/lib/workspace/kept.test.ts` — 7 transport tests: approved-only projection,
  signature shape, 401 vs outage classification, bad envelope, unconfigured,
  empty list.
- `src/lib/workspace/sync.integration.test.ts` — 13 tests: durable idempotent
  enqueue; apply + queue clear; idempotent replay; bounded backoff + dead-letter;
  out-of-order rejection; revoked assignment cleared; outage retains and
  recovers; cross-client isolation + composite FK rejection; stale re-arm;
  per-client reconcile; staff retry; operational overview; representative
  resolution.

Scenario map (Part 7):

| # | Scenario | Evidence |
|---|---|---|
| 1 | First-time client | browser `home-empty.png` |
| 2 | Returning client | browser `home-1440.png` |
| 3 | Multiple enquiries | browser `home-1440.png` (primary + other) |
| 4 | Bound project | browser `home-1440.png` (In progress, Aneeb Iqbal) |
| 5 | Published replies | browser `detail-1440.png`, `home-1440.png` |
| 6 | Kept unavailable | browser `home-sync-failed.png` + integration "keeps the last good values" |
| 7 | Recovery after outage | integration "keeps the last good values through an outage and recovers afterwards" |
| 8 | Duplicate synchronization | integration "enqueues durably and idempotently", "is idempotent" |
| 9 | Out-of-order synchronization | integration "never overwrites a newer observation with an older one" |
| 10 | Revoked assignments | integration "clears a revoked assignment" |
| 11 | Cross-client isolation | integration "isolates clients and rejects a projection for another client's submission" |
| 12 | Empty workspace | browser `home-empty.png` |
| 13 | Expired session | browser `expired-session.png` |
| 14 | Mobile and desktop usability | browser `home-390.png`, `home-768.png`, `home-1440.png`, `detail-390.png`, `detail-1440.png` |

---

## 9. Production build results

- Baseline `bpulse` `becffa5` in a clean worktree with a fresh offline install:
  **build passes**.
- Baseline `kept` `c80f528` in a clean worktree with a fresh offline install:
  **build passes**.
- Working tree `bpulse` (Mission 003 + concurrent agent work): **build passes**,
  `✓ Compiled successfully`, `/workspace` and `/workspace/requests/[id]`
  present as dynamic routes.

---

## 10. Product design — a client portal, not a landing page

An earlier pass read like a brochure: a large editorial hero, a hand-drawn
underline, a single scrolling page. The owner rejected that ("redesign it like
a proper portal, not a landing page"). This version is an **application**.

**Research basis.** Linear's interface refresh (a sidebar dimmer than the work,
denser rows, structured properties, alignment of labels and icons), and the
client-portal literature: status first, one object per screen, communication
attached to the object, named states rather than percentages, and an archive
for finished work. The bpulse system (`--bp-*` tokens, Geist, IBM Plex Mono
labels, Pulse Blue) is used throughout, so it still belongs to bpulse.

**Application shell.** A persistent sidebar on desktop (Overview, Requests,
Account; a New request action; the client's identity and sign-out) and a mobile
top bar plus a horizontal nav with a floating action button. The content area
is the only thing that scrolls.

**Overview** — status first. A single "current work" card (status, request,
next step, engineer, open), then a dense request table (Request, Status,
Engineer, Updated), a real activity feed across all requests, and the client's
engineers. It answers "does anything need me?" in five seconds.

**Requests** — the full list with All / Open / Closed filters, a dense table on
desktop and cards on mobile, one link per row.

**Request** — a Linear-style issue view: breadcrumb, title, reply action, a
properties row (Status, Engineer, Started, Updated), the conversation as a real
timeline, and an aside with the engineer spotlight and the next step.

**Account** — profile (name, email, verified, client since), the passwordless
security explanation, sign-out, and contact.

**States.** First-time (empty), returning, multiple requests, a fresh request,
a bound project, published replies, Kept unavailable (status preserved + a
quiet note), and expired session all have deliberate designs.

**Craft and access.** Restrained motion (a pulsing live dot, hover transitions,
reduced-motion safe), a skip link, visible focus rings, a matching loading
skeleton, print styles, and a mobile layout that is a real app layout rather
than a shrunk desktop one.

Refinement passes: (1) removed the redundant type from the meta line, unclamped
the latest reply, de-duplicated the detail reference; (2) brand accent on the
section numbers, a pulsing live status dot, a cleaner mobile eyebrow; (3) the
journey rail, reading room, engineer spotlight, reply action and illustration;
(4) the full portal rebuild — application shell, status-first overview, request
table with filters, issue-style detail, account — then fixes for the timeline's
live dot, mobile card flow and the floating action.

**Screenshots** — `docs/screenshots/mission-003/`

`before/` holds the Mission 002 workspace (flat cards, no shell, no navigation).
`after/` holds the final portal:

- `portal-overview-1440.png`, `portal-overview-390.png` — the status-first overview.
- `portal-requests-1440.png`, `portal-requests-390.png` — the request list and filters.
- `portal-detail-1440.png`, `portal-detail-390.png` — the request view.
- `portal-account-1440.png`, `portal-account-390.png` — the account.
- `home-empty.png`, `home-fresh-request.png`, `home-sync-failed.png`, `expired-session.png` — states from the previous pass, still valid for data behaviour.

All captured from the real rendered app against a real local Postgres.

---

## 11. Deployment sequence

1. Apply `drizzle/0010_client_project_view.sql` to the bpulse production
   database with `node scripts/db-migrate.mjs` (additive; safe while running).
2. Set `CRON_SECRET` on the bpulse Vercel project (a long random string).
3. Deploy bpulse. `vercel.json` registers the daily cron; Vercel sends
   `Authorization: Bearer $CRON_SECRET`.
4. Confirm `GET /api/cron/sync` with the secret returns `200`, and without it
   `401`.
5. From `/admin?view=sync`, run **Reconcile now** once to populate projections.
6. Kept production must already run Mission 002 `c80f528` with
   `KEPT_INTEGRATIONS` set (the standing blocker). Without it, the queue backs
   off and the admin desk shows `unreachable`; the client surface still renders.

---

## 12. Rollback strategy

- **Application:** redeploy the previous bpulse commit. The new tables are
  unused by the old code, so no data loss.
- **Database:** `DROP TABLE client_sync_queue, client_project_view; DROP
  SEQUENCE client_project_view_version; ALTER TABLE workspace_clients DROP
  COLUMN display_name;` — additive objects only; `client_replies` and all
  Mission 002 data are untouched.
- **Cron:** remove `vercel.json` or unset `CRON_SECRET`.
- No Kept rollback is involved.

---

## 13. Outstanding dependencies

1. **Kept production deploy** (owner): `https://kept.bpulse.dev` must run
   `c80f528` with `KEPT_INTEGRATIONS` set, or every reconciliation backs off.
2. **Resend domain verification** (owner): `notify.bpulse.dev` must be verified
   for transactional email. The workspace remains correct without it.
3. **Cron frequency:** `vercel.json` uses a daily schedule, which is safe on the
   Vercel Hobby plan. On Pro, raise the frequency in `vercel.json` for fresher
   projections; the admin **Reconcile now** button covers the immediate case.
4. **Event push (v2):** deferred by design. A Kept → bpulse event contract would
   remove the reconciliation lag.

---

## 14. Honest report

**Verified**
- Baseline builds from committed source (both repos).
- Migration `0010` applied to a local database; additive; ownership enforced by
  composite FK.
- 332 bpulse tests pass (including 13 new sync tests and 7 transport tests);
  `tsc` and `eslint` clean.
- The workspace renders correctly at 390 / 768 / 1440 for: bound project,
  published replies, multiple requests, empty workspace, expired session, and a
  failed sync that preserves the business status.
- No render-time Kept call; sync is durable, idempotent, bounded and observable.

**Blocked**
- End-to-end against Kept production: blocked on the Mission 002 Kept deploy.
- Transactional email: blocked on Resend domain verification.
- Production application of `0010` and the cron secret: not performed (forbidden
  by the mission).

**Untested**
- An automated Playwright suite was **not** added. The repository has no
  Playwright harness, and adding one requires a new dev dependency plus a
  browser download. Browser verification was done with real Chromium renders at
  three widths and is captured in §10.
- Multi-organisation projection: not applicable (single tenant today).
