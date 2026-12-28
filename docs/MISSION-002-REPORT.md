# MISSION 002 — REPORT

**Mission:** complete the client workspace — bind enquiries to Kept projects,
publish client-visible replies, and finish the smallest operational release.

**Branches (not merged, not pushed, not deployed):**

| Repo | Branch | Mission 002 HEAD |
|---|---|---|
| kept | `mission/002-client-workspace` | `c80f528` |
| bpulse | `mission/002-client-workspace` | `becffa5` (code) plus this report |

`main` is an ancestor of both branches. No merge, push or deploy was performed.

---

## 1. Implementation summary

### W0 — reconcile the integration branch

The Phase 01 integration branch (`bd22955`) was merged into current Kept `main`
(`048dc3c`, which includes the GitHub integration) before any new work. The
branch is 0 commits behind `main`. No outdated code is deployed.

### W1 — bind an inbound enquiry to a project

Staff can attach an enquiry that arrived from bpulse to a Kept project, so the
client workspace can show a real status and an approved representative.

- **Database-enforced ownership.** `integration_enquiries` already carries a
  composite foreign key `(org_id, client_id, project_id)` to
  `projects(org_id, client_id, id)`. A project belonging to a different client
  cannot be written, even by a bug in the route.
- **Least privilege, not `SECURITY DEFINER`.** Binding is an `UPDATE` of one
  column. Migration `035` grants `UPDATE (project_id)` to `kept_app` and
  nothing else. The tenant check stays in the existing RLS policy.
- **Actor and organisation come from the session**, never the request body. The
  route requires `project:edit`, the same organisation and the same client.
- **One winner under concurrency.** `UPDATE … WHERE project_id IS NULL` runs
  after the row lock, so a double bind yields one row, one audit event and one
  `409`.
- **No new data leaves Kept.** The contract still returns only `id`, `status`
  and an approved representative slug.

### W2 — client-visible replies

A reply is published to the workspace before the email is attempted.

- **Publish before sending.** `publishReply` inserts the row, then the route
  emails it. A Resend outage cannot remove what the client may read.
- **The primary key is the idempotency key.** A double click reuses the id, so
  the second insert is a no-op and the caller sees `existing`.
- **Composite FK to the owning submission.** `(client_id, submission_id)`
  references `submissions(client_id, id)`, so a reply cannot be attached to
  another client's enquiry. Careers and anonymous rows have no `client_id` and
  can never receive a reply.
- **Workspace scoping is by `client_id`**, never a caller-supplied id.
- **Retry re-sends the stored text**, so a retry cannot promise different words.
- **Delivery state is tracked** (`pending` / `sent` / `failed`) and surfaced to
  staff with a safe retry.

### W3 — email readiness

Inspected. The Resend implementation is correct; delivery is blocked by an
unverified sending domain (owner action). See §10.

### W4 — release verification

Run locally against isolated databases. See §7.

---

## 2. Changed files

### kept (`mission/002-client-workspace`)

| Commit | Files |
|---|---|
| `0518a06` | `drizzle/034_client_enquiries.sql`, `drizzle/035_enquiry_binding.sql`, `scripts/db-init.ts`, `src/infrastructure/integrations/enquiries.ts`, `src/app/api/projects/[projectId]/enquiries/route.ts`, `src/components/project/enquiry-binder.tsx`, `src/app/(app)/projects/[projectId]/client/page.tsx`, `src/tests/db-migration-paths.test.ts`, `src/tests/integration/integration-binding.test.ts` |
| `d9fb19e` | migration renumber (`031`→`034`, `031`→`035`), `scripts/db-init.ts`, `src/tests/db-migration-paths.test.ts`, `src/tests/integration/integration-binding.test.ts` |
| `c80f528` | `src/tests/integration/integration-binding.test.ts` (live contract assertion) |

### bpulse (`mission/002-client-workspace`)

| Commit | Files |
|---|---|
| `6d9f03c` | `drizzle/0009_client_replies.sql`, `src/lib/db/schema.ts`, `src/lib/admin/replies.ts`, `src/lib/admin/submissions.ts`, `src/lib/workspace/replies.ts`, `src/app/api/admin/reply/route.ts`, `src/app/api/admin/reply/retry/route.ts`, `src/components/admin/ReplyComposer.tsx`, `src/app/admin/page.tsx`, `src/app/workspace/page.tsx`, `src/app/workspace/layout.tsx`, `src/app/workspace/loading.tsx`, `src/app/workspace/error.tsx`, `src/app/workspace/workspace.module.css`, `src/lib/admin/replies.integration.test.ts`, `PLATFORM_*.md` |
| `becffa5` | `docs/MISSION-002.md`, `docs/screenshots/mission-002/*` |

### Uncommitted working-tree changes (not part of Mission 002)

The working tree also contains **uncommitted Phase 2 work** (`drizzle/0010_client_project_view.sql`,
`src/lib/workspace/projection.ts`, `src/lib/workspace/sync.ts`,
`src/app/api/cron/sync/route.ts`, and edits to `src/lib/db/schema.ts`,
`src/lib/intake/enquiry.ts`, `src/lib/workspace/kept.ts`). This is a separate
mission (durable projection) and was **preserved, not modified**. It is
mid-refactor and currently breaks the build (see §13.3).

---

## 3. Migration ordering and verification

### kept

`drizzle/034_client_enquiries.sql` and `drizzle/035_enquiry_binding.sql` are
registered in `scripts/db-init.ts` `FORWARD_MIGRATIONS` after `030`.

> **Migration id correction.** The first draft used `031_client_enquiries.sql`
> and `031_enquiry_binding.sql`. The production ledger already held an
> unrelated `031` from 9 December, so both would have been silently skipped.
> They are now `034` and `035`. `src/tests/db-migration-paths.test.ts` fails on
> any duplicate numeric id.

Verified against a fresh isolated database (`keptm2`, Docker Postgres 17 with
SSL). `kept_schema_migrations` contains:
`0000 0001 019 020 021 022 023 024 025 026 027 028 029 030 034 035`.

Grant verification:

```
information_schema.column_privileges (kept_app, integration_enquiries):
  project_id | UPDATE      <-- the only new privilege
  (all columns) | SELECT, INSERT
pg_class: integration_enquiries  relrowsecurity=t  relforcerowsecurity=t
```

### bpulse

`drizzle/0009_client_replies.sql` is applied by `scripts/db-migrate.mjs` after
`0008`. Verified against a fresh isolated database (`bpulse_m2`).
`_bpulse_migrations` contains `0000`–`0009` (plus `0010`, which is the
uncommitted Phase 2 migration present in the working tree, not part of this
mission).

The composite FK was verified directly: a reply whose `(client_id,
submission_id)` does not match a submission is rejected by Postgres.

---

## 4. Architecture decisions

1. **Option C (approved).** bpulse owns identity, enquiries, authentication and
   the client surface. Kept owns delivery. Separate databases, one authenticated
   integration.
2. **Binding is a database constraint, not application trust.** The composite FK
   makes cross-client binding impossible at the storage layer.
3. **Least privilege over `SECURITY DEFINER`.** A column grant is narrower and
   keeps RLS as the only tenant boundary.
4. **Publish before send.** The client's right to read a reply is not coupled to
   the email provider's availability.
5. **Idempotency by primary key.** No separate idempotency table; the reply id is
   the key.
6. **No new data crosses the seam.** The contract still returns only id, status
   and an approved slug.

---

## 5. Security and privacy checks

| Check | Result |
|---|---|
| Binding requires `project:edit` | enforced in the route |
| Actor/org from session, not body | enforced |
| Cross-client project rejected | `ClientMismatch`, nothing written (integration test) |
| Cross-organisation project rejected | `ProjectNotFound` (integration test) |
| Concurrent double bind | one fulfilled, one rejected, one audit row (integration test) |
| App role cannot read without org context | returns 0 rows (integration test) |
| RLS forced on integration tables | `relforcerowsecurity = t` |
| Reply composite FK blocks cross-client | Postgres rejects (integration test) |
| Workspace scoped by `client_id` | never a caller-supplied id |
| Workspace never reads raw payload | selects only id, created, type, status |
| Workspace `noindex` / `no-store` / `no-referrer` | verified in headers |
| Approved representative only | unapproved owner yields `null` (integration test) |

---

## 6. Test and build results

All run against isolated databases (Docker Postgres 17 with SSL for kept; local
Postgres 17 for bpulse). No production database was written.

### kept

| Check | Result |
|---|---|
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS |
| `pnpm test` (unit) | PASS — 773 tests, 78 files |
| `pnpm exec vitest run src/tests/integration/integration-binding.test.ts` | PASS — 9 tests |
| `pnpm build` | PASS |

### bpulse

| Check | Result |
|---|---|
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS (after ignoring the generated `.next-e2e/`) |
| `pnpm test` (unit) | PASS — 307 tests, 5 skipped |
| `pnpm exec vitest run src/lib/admin/replies.integration.test.ts` | PASS — 5 tests |
| `next build` (committed `becffa5`) | PASS — `/workspace` present |

> The bpulse build was run from a clean worktree at the committed Mission 002
> HEAD, because the working tree contains the uncommitted Phase 2 refactor that
> currently breaks the build (§13.3).

### Integration test coverage

kept `integration-binding.test.ts` (9):
bind + one audit event · approved vs unapproved representative · second bind
rejected · cross-client rejected · cross-organisation rejected · list scoped to
client · concurrent single winner · live contract returns bound status ·
app role cannot read without context.

bpulse `replies.integration.test.ts` (5):
published before email · delivery failure keeps the reply · cross-client sees
zero · idempotency returns `existing` · composite FK rejects cross-client.

---

## 7. Browser evidence

`docs/screenshots/mission-002/` (synthetic data, real app, real Postgres, real
Kept endpoint):

| File | Shows |
|---|---|
| `01-reply-in-workspace.png` | a published reply under the request |
| `02-bound-status-and-representative.png` | bound request: **In progress**, responsible **Aneeb Iqbal**, reply thread |
| `workspace-returning-{360,390,768,1280,1440}.png` | returning client with multiple requests |
| `workspace-single-{390,1440}.png` | first-time client with one enquiry |
| `workspace-empty-{390,1440}.png` | empty state |
| `workspace-access-{390,1440}.png` | passwordless access screen |

Responsive layouts inspected at 360, 390, 768, 1280 and 1440 px. No horizontal
overflow at any width.

---

## 8. Acceptance criteria

| # | Criterion | Status |
|---|---|---|
| 1 | A visitor submits an eligible enquiry | PASS |
| 2 | Identity and enquiry are saved | PASS |
| 3 | They receive a secure email access link | **BLOCKED** — Resend domain unverified (owner) |
| 4 | They access their private workspace | PASS |
| 5 | Subsequent enquiries appear in the same workspace | PASS |
| 6 | Staff can associate enquiries with Kept projects | PASS |
| 7 | Clients see the approved assigned engineer | PASS |
| 8 | Clients understand status and next actions | PASS |
| 9 | Staff can publish replies | PASS |
| 10 | Clients can read those replies securely | PASS |
| 11 | Information remains isolated between clients | PASS |

### Workstream G journeys

| # | Journey | Status |
|---|---|---|
| 1 | New client submits an enquiry | PASS |
| 2 | Client verifies and accesses workspace | PASS |
| 3 | Same client submits another enquiry | PASS |
| 4 | Both enquiries remain visible | PASS |
| 5 | Different client sees only their own | PASS |
| 6 | Staff binds an enquiry to the correct project | PASS |
| 7 | Approved representative appears | PASS |
| 8 | Project status changes propagate | PASS |
| 9 | Staff publishes a reply | PASS |
| 10 | Client reads that reply | PASS |
| 11 | Email delivery fails without losing the reply | PASS |
| 12 | Kept unavailable without losing intake data | PASS (sync failure is caught and logged; intake is durable) |
| 13 | Duplicate submissions remain idempotent | PASS |
| 14 | Concurrent binding produces one audit event | PASS |
| 15 | Unauthorised and cross-client operations rejected | PASS |

> Journeys 1–5 and 9–10 were exercised end-to-end in the browser during the
> previous session; 6–8, 13–15 are covered by the integration tests re-run here.

---

## 9. Remaining owner actions

1. **Verify `notify.bpulse.dev` in Resend** and add the DKIM/verification
   records in Cloudflare **without touching the Purelymail MX**. Until then no
   passwordless link can be delivered. This is the only thing standing between
   the current build and a client receiving an access link.
2. **Rotate the GitHub token** embedded in the bpulse `origin` remote URL.
3. **Deploy kept `c80f528`** to `https://kept.bpulse.dev` and set
   `KEPT_INTEGRATIONS` to the Breakthrough Pulse organisation and the same
   secret as bpulse's `KEPT_INTEGRATION_SECRET`.
4. **Redeploy bpulse** so `KEPT_ORIGIN` resolves to the updated kept.
5. **Apply migrations to production** in the order in §11 (the previous session
   reported `034`/`035` and `0009` already applied; this was not re-verified
   here — see §13.1).

---

## 10. Production release sequence

1. Verify the Resend domain (owner). Confirm a real test email is received and
   redeemed before claiming email delivery.
2. Apply kept migrations `034`, `035` (idempotent, additive) and confirm the
   `kept_app` column grant.
3. Deploy kept `c80f528`; set `KEPT_INTEGRATIONS`.
4. Apply bpulse migration `0009` (additive) and confirm `client_replies`.
5. Deploy bpulse `becffa5`; confirm `KEPT_ORIGIN`.
6. Smoke: submit an enquiry, receive the link, open `/workspace`, bind an
   enquiry in Kept, confirm status + representative, publish a reply, read it.

---

## 11. Rollback strategy

Every migration is additive: one column, two tables (kept) and one table
(bpulse). Nothing is dropped, renamed or destructively backfilled.

- **kept:** revert the deploy to the previous release. `034`/`035` may remain;
  they are inert without the new code. To remove: `DROP TABLE
  integration_enquiries, integration_clients, integration_representatives;`
  (after exporting any bound enquiry ids).
- **bpulse:** revert the deploy. `0009` may remain; `client_replies` is inert
  without the new code. To remove: `DROP TABLE client_replies;`.
- **Replies already published** remain readable in the workspace after a code
  rollback, because the table and the read path are independent of the email
  provider.

---

## 12. Remaining blockers

### 12.1 Production migration state not re-verified

The previous session reported that kept `034`/`035` and bpulse `0009` were
applied to production. This session did not have production credentials and did
not re-verify. **Status: NOT TESTED** (owner to confirm).

### 12.2 Transactional email (owner)

`notify.bpulse.dev` is not verified in Resend and this environment has no
Cloudflare token. The reply is still published to the workspace while the email
fails — exactly the behaviour W2 was built to guarantee. **Status: BLOCKED.**

### 12.3 Uncommitted Phase 2 work breaks the working-tree build

The working tree contains an in-progress durable-projection refactor
(`0010_client_project_view.sql`, `projection.ts`, `sync.ts`,
`cron/sync/route.ts`, and edits to `schema.ts`, `enquiry.ts`, `kept.ts`). It
removed `syncRequests` from `kept.ts` while `src/app/workspace/page.tsx` still
imported it, so `next build` in the working tree fails. This is **not** Mission
002 code and was preserved untouched. The committed Mission 002 state builds
cleanly. **Status: FAIL (working tree only), PASS (committed).**

### 12.4 Dependency advisory

The advisory reported in Mission 001 is Next.js's `agentUpgrade` CLI security
nudge, not a CVE. It is emitted by the Next.js CLI when a dev or build runs
under an agent. Installed versions: bpulse `16.5.3`, kept `16.5.0`.

Compatible upgrade: move both repos to the latest `16.5.x` patch. The
`agentUpgrade` setting already exists in kept's `next.config.js` and can be set
to `false` for E2E runs via `E2E_DISABLE_AGENT_NUDGE`. Not a Mission 002
blocker; schedule it with the next dependency bump.

### 12.5 Security notes

- Rotate the GitHub token embedded in the bpulse `origin` remote URL and move
  it to a credential helper.

---

## 13. Deliberately not done

Phase 2 (durable `client_project_view` projection, Kept → bpulse sync events,
stale indicator, retry queue), Phase 3 (daily updates, commitments, evidence,
decisions on the client surface), Phase 4 (knowledge, documents, handover) and
Phase 5 (Kept as an independent SaaS product line) are untouched by Mission 002.
