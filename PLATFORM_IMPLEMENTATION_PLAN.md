# PLATFORM IMPLEMENTATION PLAN

**Objective:** the smallest production-ready first release that satisfies the
stated first experience, then a staged path to Kept-backed delivery.

**Rule for every task:** additive migration only, one deployable unit, tests
written with the change, no secret in source, no production data touched.

---

## 1. The smallest production-ready first release

### 1.1 What "ready" means here

A first-time visitor submits an enquiry, receives a working email, verifies,
lands in a private workspace, sees every enquiry they have ever sent, sees who
owns the work, sees the current status and the next action, and can read the
studio's replies. A second visitor cannot see any of it. No enquiry is ever lost.

That is achievable with **four changes**, three of which already exist in some
form.

### 1.2 Scope

| # | Item | Status | Work |
|---|---|---|---|
| 1 | Verified email + passwordless access | Built, blocked on DNS | Owner: verify `notify.bpulse.dev` |
| 2 | Automatic private workspace provisioning | Built | None |
| 3 | Historical enquiry tracking | Built | None |
| 4 | Assigned engineer visibility | Contract exists, data never bound | **G2** |
| 5 | Request status + expected response | Status works; project status always null | **G2** |
| 6 | Client-visible replies + next actions | Next actions yes; replies no | **G3** |
| 7 | Secure access + spam prevention | Built | None |
| 8 | Integration deployed to production | Branch unmerged | **G1** |

### 1.3 Explicit non-goals for this release

- No daily client updates on the client surface.
- No evidence, demonstrations or activity feeds.
- No decision history or approvals UI.
- No product education content.
- No secure document sharing.
- No handover checklist.
- No multi-organisation UI.
- No Kept client-access model (that is a Kept product line, not this platform).
- No change to Kept's `people` uniqueness or RLS policy shape.

Naming these is what keeps the estimate at days rather than weeks.

---

## 2. Workstreams

### W0 — Unblock the contract

**Gate:** nothing in W1 can be verified end to end without this.

| Task | Detail | Files | Est. |
|---|---|---|---|
| W0.1 | Merge `mission/001-client-integration` (`bd22955`) into Kept `main` | 4 files | 0.25 d |
| W0.2 | Apply `drizzle/023_client_enquiries.sql` to production, recorded in `kept_schema_migrations` | `scripts/apply-migration.ts` | 0.25 d |
| W0.3 | Set `KEPT_INTEGRATIONS` on the Kept deployment to the org id + the same secret as `KEPT_INTEGRATION_SECRET` | Vercel env | 0.1 d |
| W0.4 | Redeploy Kept; redeploy bpulse so `KEPT_ORIGIN` resolves | Vercel | 0.1 d |
| W0.5 | Smoke: signed call returns `200`, unsigned returns `401`, stale timestamp returns `401` | curl | 0.2 d |

**Verification:** `POST /api/integrations/v1/enquiries` with a valid HMAC returns
`{subjectId, enquiries:[…]}`; with a wrong signature `401`; with a timestamp
6 minutes old `401`.

**Risk:** the branch is 37 commits behind. It merges cleanly today
(`git merge-tree` exit 0). Do it early, before more Kept commits land.

### W1 — G2: bind an enquiry to a project

This is the missing capability. Without it, `status` and `representative` are
permanently `null` and the workspace can only ever say "To be assigned".

| Task | Detail | Files | Est. |
|---|---|---|---|
| W1.1 | Migration: `bind_integration_enquiry()` + partial unique index | `kept/drizzle/031_enquiry_binding.sql` | 0.5 d |
| W1.2 | Service: authorise, call the function, emit `activity_events` | `kept/src/infrastructure/integrations/binding.ts` | 0.5 d |
| W1.3 | Route: `POST /api/projects/[projectId]/enquiries` body `{enquiryId}` | `kept/src/app/api/projects/[projectId]/enquiries/route.ts` | 0.5 d |
| W1.4 | UI: attach control on the project page + the enquiry ledger | `kept/src/app/(app)/projects/[projectId]/client/` | 1 d |
| W1.5 | Tests: authorisation, cross-client rejection, double-bind rejection, audit row | `kept/src/tests/` | 0.5 d |

**Authorisation:** `project:edit` on the target project, same org, same client as
the enquiry. The composite FK enforces the relationship; the route enforces the
intent.

**Acceptance:**
- Binding an enquiry from client A to a project of client B → `403` or FK
  violation, nothing written.
- Binding twice → `409`, one row, one audit event.
- After binding, `syncRequests()` returns the project status and the approved
  representative name.
- An unapproved owner yields `representative: null` — not a leak.

### W2 — G3: client-visible replies

| Task | Detail | Files | Est. |
|---|---|---|---|
| W2.1 | Migration: `client_replies` | `bpulse2/drizzle/0009_client_replies.sql` | 0.25 d |
| W2.2 | Drizzle schema entry | `bpulse2/src/lib/db/schema.ts` | 0.1 d |
| W2.3 | Write on send: insert the reply in the same request as the email | `bpulse2/src/app/api/admin/reply/route.ts` | 0.5 d |
| W2.4 | Admin list: show existing replies on the submission | `bpulse2/src/lib/admin/submissions.ts`, `/admin` | 0.5 d |
| W2.5 | Workspace render: thread under each request, newest last | `bpulse2/src/app/workspace/page.tsx` | 0.5 d |
| W2.6 | Tests: auth, ownership, delivery-failure does not lose the reply | `bpulse2/src/lib/**/*.test.ts` | 0.5 d |

**Ordering rule:** insert the `client_replies` row **before** attempting the
email, then update `delivery`/`sent_at` after. That way a Resend outage never
loses the reply — the client still sees it in the workspace. This is the one
behavioural change to the existing reply route, and it is the point of the task.

**Acceptance:**
- A reply appears in `/workspace` for the owning client only.
- A second client cannot see it.
- With Resend failing, the reply is stored and shown with `delivery: failed`;
  the admin sees the failure.

### W3 — Email delivery (owner action, not engineering)

Verify `notify.bpulse.dev` in Resend; add the DKIM and verification records in
Cloudflare without touching the Purelymail MX. Estimated 15 minutes of owner
time, blocked on DNS propagation.

**Acceptance:** `/api/status` reports `emailDelivered:true`, and a real sign-in
link arrives.

### W4 — Release verification

| Check | Method |
|---|---|
| New enquiry stored with `client_id` | SQL count on `submissions` for a test address, then delete the test rows |
| Same address returns, same workspace | second submission, one `workspace_clients` row |
| Other address cannot see it | second session, zero rows |
| Honeypot silent | post `website=x`, `ok:true`, no row |
| Replay idempotent | same `request_id`, `duplicate:true`, one row |
| Expired/random token | `400`, no session cookie |
| Bound enquiry shows status + engineer | after W1, workspace shows them |
| Reply visible | after W2, workspace shows the reply |
| `/workspace` not indexed | `X-Robots-Tag`, `robots.txt`, sitemap |
| Kept down | workspace still renders studio records, with a stale hint |
| `tsc --noEmit`, `eslint`, `vitest`, `pnpm build` | both repos |

---

## 3. The exact first implementation task

> **Merge the Kept integration, then make an enquiry bindable to a project.**

If one task must be named, it is **W1.3 — the binding route** — because it is the
first piece of *new product behaviour* and the one that makes the workspace tell
the truth. It cannot be built before W0, so W0 is the first thing to *do*.

### Task card: W1.3

```
Title:   Bind an integration enquiry to a project
Repo:    kept
Base:    main, after W0
Files:   drizzle/031_enquiry_binding.sql
         src/infrastructure/integrations/binding.ts
         src/app/api/projects/[projectId]/enquiries/route.ts
         src/app/(app)/projects/[projectId]/client/EnquiryBinder.tsx
Tests:   src/tests/integration/enquiry-binding.test.ts
Est:     2.5–3 days including tests and review
Depends: W0
Blocks:  W1.4, W4
```

**Contract:**

```
POST /api/projects/{projectId}/enquiries
Authorization: kept session (project:edit on projectId)
Body: { "enquiryId": "<uuid>" }
200 { "enquiryId": "...", "projectId": "...", "status": "active", "representative": "slug|null" }
403 not a member of the org / lacks project:edit
404 project or enquiry not in this org
409 enquiry already bound
422 enquiry belongs to a different client
```

**Why this task and not another:** it is the only gap that cannot be closed by
deploying existing code. G1 is release engineering; G3 is additive UI. G2 is the
one place where the product requirement and the implementation genuinely diverge
today, and it is small, testable and reversible.

---

## 4. Testing requirements

### 4.1 Unit (both repos)

| Area | Must cover |
|---|---|
| Intake validation | field allow-list, size caps, NUL, unknown type, consent gate |
| Idempotency | same request id + same digest → one row; different digest → `409` |
| Identity | normalisation, case/whitespace, `ON CONFLICT` reuse |
| Token | redeem once, expired, malformed, wrong length |
| HMAC | valid, wrong key, wrong path, stale timestamp, wrong length signature |
| Status mapping | every `submissionStatuses` value has a workspace line |
| Binding | cross-client, cross-org, double-bind, unbound |

### 4.2 Integration (requires a disposable Postgres)

| Test | Asserts |
|---|---|
| `rls-cross-org` (exists) | Kept org A cannot read org B |
| `integration_reconcile` | first contact creates client + binding; replay creates nothing |
| `integration_binding` | FK rejects cross-client; audit row written |
| `client_replies_scope` | bpulse client A sees only own replies |
| `migration_0008_backfill` | careers/anonymous rows get no `client_id` |

Run against a disposable database, never production. bpulse already has
`scripts/db-backup.mjs` / `db-restore.mjs`; Kept has `scripts/dev-db-guard.ts`.

### 4.3 End-to-end (Playwright, both repos)

1. Submit → thank-you shows reference.
2. Email link → workspace shows the request.
3. Second submission → same workspace, two requests.
4. Second visitor → sees only their own.
5. Admin binds → workspace shows status + engineer.
6. Admin replies → workspace shows the reply.
7. Resend simulated failure → reply still stored.

### 4.4 Security tests (non-negotiable)

- Unsigned / badly signed / stale integration call → `401`.
- Privileged app role → integration aborts (`enquiries.ts:20`).
- Client cannot read another client's submission by id.
- `/workspace` emits `noindex`, `no-store`, `no-referrer`.
- `KEPT_INTEGRATIONS` secret is never logged or returned.

### 4.5 Existing suites to keep green

bpulse reports 307 tests and Kept 511 in
`docs/MISSION-001-PHASE-01.md:112`. Any change that lowers either count without
replacing coverage is a regression.

---

## 5. Migration runbook

```bash
# Kept — forward only, never the fresh-db initialiser against production
cd kept
pnpm exec tsx scripts/apply-migration.ts drizzle/023_client_enquiries.sql
pnpm exec tsx scripts/apply-migration.ts drizzle/031_enquiry_binding.sql

# bpulse
cd ../bpulse2
node scripts/db-migrate.mjs          # applies 0009, 0010 from the ledger
```

Before each: confirm the target host, take a backup
(`scripts/db-backup.mjs` in bpulse; Neon branch snapshot in Kept), and confirm
the ledger row is absent. After each: confirm the ledger row exists and the
table is present.

**Never:** run `pnpm db:migrate` or `db:setup:dev` against production. Kept's
guard exists for exactly this and refuses unless `ALLOW_DEV_DB=1` and the host
matches an approved dev host.

---

## 6. Definition of done — first release

- [ ] Kept integration on `main`, `023` applied, `KEPT_INTEGRATIONS` set.
- [ ] Signed call returns `200`; unsigned and stale calls return `401`.
- [ ] An enquiry can be bound to a project; status and representative resolve.
- [ ] Cross-client binding is rejected by the database and by the route.
- [ ] A reply is stored before it is emailed and is visible in the workspace.
- [ ] Resend verified; a real link is delivered.
- [ ] Second visitor cannot see the first visitor's data.
- [ ] Honeypot, replay and expiry behaviours verified.
- [ ] `/workspace` is `noindex`, `no-store`, `no-referrer`, absent from sitemap.
- [ ] `tsc`, `eslint`, `vitest`, `build` green in both repos.
- [ ] No secret, no customer record, no test row left behind.

---

## 7. Roadmap after the first release

### Phase 2 — Make the seam durable (3–5 d)

| Task | Value |
|---|---|
| `client_project_view` projection | Workspace renders without a live Kept call |
| Sync events (Kept → bpulse) | Status changes appear without a poll |
| Stale indicator | Client sees "last updated", staff see sync failures |
| Retry queue for failed syncs | A Kept outage does not lose a projection |

### Phase 3 — Delivery on the client surface (8–12 d)

| Capability | Source in Kept | Client projection |
|---|---|---|
| Daily updates | `task_updates`, `project_overviews` | Curated weekly summary |
| Commitments | `commitments` (confirmed only) | "What we said we'd do" |
| Evidence | `activity_events`, `source_files` | Curated demo links, never raw logs |
| Decisions | `knowledge_proposals` (approved) | Decision log |
| Status | `projects.status` | Already in v1 |

Rule: **publish only what a human approves.** `commitments.confirmed_by_human`
and `knowledge_proposals.status` are the existing gates; the projection must
honour them.

### Phase 4 — Knowledge, documents, handover (6–10 d)

- Client-specific knowledge: publish selected `imported_knowledge` rows.
- Secure document sharing: signed URLs, expiring, per-client.
- Product handover: `project_overviews` + `source_files` manifest → handover page.
- Education: published knowledge as a client-facing guide.

### Phase 5 — Kept independent SaaS (product decision, not a task)

- Kept sells to studios with their own orgs, billing and invites — already built.
- Client access *inside Kept* becomes a Kept feature for Kept's own customers
  (Option B, revisited as a product line).
- bpulse becomes one tenant of Kept, not its owner.

---

## 8. Estimate summary

| Phase | Days | Depends on |
|---|---|---|
| W0 unblock | 0.5–1 | — |
| W1 binding | 2.5–3 | W0 |
| W2 replies | 2–3 | — |
| W3 email (owner) | 0.25 | — |
| W4 verification | 0.5 | W1, W2, W3 |
| **First release** | **5.75–7.75** | |
| Phase 2 durable seam | 3–5 | W4 |
| Phase 3 delivery surface | 8–12 | Phase 2 |
| Phase 4 knowledge/handover | 6–10 | Phase 3 |
| Phase 5 Kept SaaS | product | Phase 3 |

One senior engineer. Ranges include tests, review and a smoke pass. They exclude
design exploration, DNS propagation and any Kept client-access work.

---

## 9. Risks and controls

| Risk | Control |
|---|---|
| Kept branch drifts | Merge in W0, before anything else |
| Binding never used by staff | Put it on the project page, not a hidden admin screen |
| Reply stored but email fails | Store first, email second, show `delivery` |
| Contract returns nulls silently | Assertion test: a bound enquiry must return a status |
| Shared secret leak | Per-integration key, server-only env, rotation runbook |
| Resend stays unverified | `/thank-you` also shows the workspace link |
| Scope creep into Kept client access | Named non-goal; revisit after Kept launch |
| Client sees stale data | `synced_at` on the projection, surfaced in the UI |

---

## 10. Traceability

| Requirement | Delivered by | Status |
|---|---|---|
| Every legitimate enquiry saved | `acceptEnquiry`, `submissions` | Done |
| Verified email returns, no duplicates | `workspace_clients` unique email, `ON CONFLICT` | Done |
| Multiple requests per person | `submissions.client_id` | Done |
| Multiple projects per person | `integration_enquiries.project_id` + W1 | **Missing** |
| Multiple organisations per person | contract yes, storage no | Later |
| Explicit membership + authorization | Kept `people.org_id`, RLS | Done (staff) |
| Email verification / passwordless | `workspace/security.ts` | Done, blocked on DNS |
| Automatic private workspace | intake upsert + session | Done |
| Historical enquiry tracking | `/workspace` | Done |
| Assigned engineer visibility | W1 + `integration_representatives` | **Missing** |
| Request status + expected response | status map + W1 | Partial |
| Client-visible replies | W2 | **Missing** |
| Secure access + spam prevention | honeypot, limits, idempotency | Done |
| Kept-backed delivery | contract | v1 |
| Daily updates / evidence / decisions / education / knowledge / documents / handover | Kept tables exist | Phase 3–4 |
| Independent Kept SaaS | separate orgs, billing, invites | Already true |

The plan's job is to move the four **Missing** rows to Done without touching the
rows that already work.
