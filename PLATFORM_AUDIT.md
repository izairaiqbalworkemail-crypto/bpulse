# PLATFORM AUDIT — bpulse × Kept

**Status:** Discovery complete. No application code was changed. No migration was applied.
**Auditor:** principal architect pass over source, schema, migrations and docs.
**Date:** 2026-12-28

> This document reports only what exists in the two working trees. Every claim
> carries a path. Where a capability is claimed by a document but absent from
> source, that is recorded as a finding, not as fact.

---

## 0. Repositories inspected

| Product | Path | HEAD audited | Code state |
|---|---|---|---|
| bpulse | `/Users/mac/Desktop/products/bpulse2` | `5786f26` | Phase 01 code is `35a9283`; later commits are docs/screenshots only |
| Kept | `/Users/mac/Desktop/products/kept` | `048dc3c` (`main`) | Integration work is **not** on `main`; see §8 |

Two other directories exist (`../bpulse`, `../bpulse2-ops`). They are not the
platform and were not audited. Nothing was read from `.env`, `.env.local`,
`.data/`, or any production database.

**Working-tree note.** `bpulse2` moved from `2789d04` to `5786f26` during the
audit (docs + five JPEG evidence files only). No `src/` or `drizzle/` file
changed, so the code findings below are stable.

### What was read

- bpulse: all 27 API route handlers, the intake library, the workspace auth
  library, all 8 migrations plus `0008`, the Supabase portal migrations, the
  Drizzle schema, `src/proxy.ts`, `src/lib/env.ts`, `src/lib/email.ts`, the
  demo seed, the workspace page, the admin reply path.
- Kept: the 41-table Drizzle schema, the RLS baseline, `docs/architecture.md`,
  `docs/domain-model.md`, `docs/billing.md`, `docs/qa/feature-inventory.md`,
  the auth/session path, the invitation path, the email infrastructure, the
  integration branch diff, `src/proxy.ts`, `vercel.json`, `next.config.js`.

### What was not verified

- Neither production database was queried. Table presence is inferred from
  migrations and from the Mission 001 record, not observed.
- `next build`, test suites and typecheck were **not** run.
- No secret value was opened or reproduced.
- Real enquiries, real customer rows and screenshots of live data were avoided.

---

## 1. System shape today

```
                         ┌──────────────────────────────┐
   visitor  ── HTTP ──▶  │ bpulse.dev (Next.js)         │
                         │  marketing + intake + admin  │
                         │  + /workspace (client)       │
                         └───────┬──────────────┬───────┘
                                 │              │
                     Postgres    │              │  HMAC POST
                     (Drizzle)   │              │  /api/integrations/v1/enquiries
                                 ▼              ▼
                         ┌──────────────┐  ┌──────────────────────────┐
                         │ submissions  │  │ kept.bpulse.dev          │
                         │ workspace_*  │  │ clients/projects/tasks   │
                         │ reads/match  │  │ commitments/knowledge    │
                         └──────────────┘  └──────────────────────────┘
                                 ▲                      ▲
                                 │                      │
                        Resend (blocked)        Neon Auth / Stripe / GitHub
```

Two products, two databases, one authenticated HTTP call. That boundary is the
single most important fact in this audit, and it is **already the implemented
decision** — not a proposal.

---

## 2. bpulse — forms, submission handlers, API routes

### 2.1 Intake: one path, three doors

All three public enquiry routes are 7-line delegates:

| Route | File | Channel |
|---|---|---|
| `POST /api/contact` | `src/app/api/contact/route.ts` | `contact` |
| `POST /api/read` | `src/app/api/read/route.ts` | `read` |
| `POST /api/match/email` | `src/app/api/match/email/route.ts` | `match-email` |

Each calls `acceptEnquiry(request, channel)` in
`src/lib/intake/enquiry.ts:100`. That single function performs:

| Step | Location | What it does |
|---|---|---|
| Rate limit (IP) | `enquiry.ts:101` | `limited(request,"intake")` |
| Body read + cap | `enquiry.ts:103` | `jsonBody()` — content-type, 32 KB cap |
| Honeypot | `enquiry.ts:105` | `body.website` → silent fake `ok` |
| Field allow-list | `enquiry.ts:28` | key shape, 12 000-char cap, NUL ban, per-type required prompt |
| Consent gate | `enquiry.ts:53` | only `mission-builder` and `project-enquiry` require `consent === true` |
| Per-email limit | `enquiry.ts:109` | `enquiry-email:<sha256(email)>` |
| Identity upsert | `enquiry.ts:73` | `workspace_clients` by normalised email, `ON CONFLICT DO UPDATE` |
| Durable row | `enquiry.ts:77` | `submissions` with `request_id` unique + payload digest |
| Replay | `enquiry.ts:83` | same `request_id` + same digest → returns original id, writes nothing |
| Read / match artifacts | `enquiry.ts:89` | `reads` row for `/read` channel |
| Email | `enquiry.ts:133` | `sendSubmissionEmail` / `sendReadEmails` / `sendMatchEmails` |
| Delivery flags | `enquiry.ts:147` | `jsonb_set(payload,'{__delivery}',…)` |

This is a genuinely good trust boundary: one validator, one writer, one
idempotency key, one identity upsert. **No other route writes `submissions`.**

### 2.2 The rest of the API surface (27 handlers)

| Route | Auth | Notes |
|---|---|---|
| `/api/workspace/request` | same-origin + limit | Always `202`, identical body for known/unknown email; mail sent in `after()` |
| `/api/workspace/verify` | same-origin + limit | Redeems single-use token, sets cookie |
| `/api/workspace/logout` | session | Deletes session row |
| `/api/studio/auth/request` | allow-list only | HMAC magic link, 10 min, silent for non-allow-listed |
| `/api/studio/auth/verify` | signed token | Sets `__Host-bpulse-studio` |
| `/api/studio/auth/session` | session | Read-only |
| `/api/studio/auth/logout` | — | Clears cookie |
| `/api/admin/reply` | studio session + audit | Emails client, marks replied, audit-fails-closed |
| `/api/admin/submissions/status` | studio session + audit | Writes `submissions.status` |
| `/api/admin/submissions/outcome` | studio session + audit | Writes pipeline outcome |
| `/api/admin/submissions/triage` | studio session + audit | Triage action |
| `/api/admin/careers/jobs` | studio session | Roles |
| `/api/careers/apply`, `/diagnostic/*` | token + limit | Candidate flow |
| `/api/match/*`, `/api/read` | limit | Match engine + read generator |
| `/api/conversion/claim` | limit | Analytics claim |
| `/api/status` | public, cached 30 s | Boolean readiness, no counts, no hostnames |
| `/api/webhooks/resend` | Resend signature | Records delivery outcome |

**Gap:** no route exists for a client to *see a reply*. The admin reply is
outbound email only (`src/app/api/admin/reply/route.ts:64`). See F4.

### 2.3 Authentication and sessions — two realms, no bridge

| Realm | Where | Mechanism | Lifetime | Storage |
|---|---|---|---|---|
| Studio staff | `src/lib/security/studio-auth.ts` | HMAC-SHA256 signed token, allow-list from `STUDIO_ADMIN_ALLOWLIST` | 30 min session, 10 min link | Stateless cookie `__Host-bpulse-studio` |
| Client | `src/lib/workspace/security.ts` | 256-bit opaque token, SHA-256 digest stored, delete-on-redeem | 15 min link, 7-day session | `workspace_links`, `workspace_sessions` |
| Kept staff | `kept/src/lib/auth/session.ts` | Neon Auth JWT or signed mock cookie | provider-defined | `kept_session` |

There is **no account management** in bpulse: no password, no profile, no
recovery, no deletion. The client identity is an email address plus a session.
That is sufficient for the stated first experience, and it is the correct
primitive — but it means "account" means "email ownership", nothing more.

---

## 3. bpulse — database

### 3.1 Live schema (Drizzle)

`src/lib/db/schema.ts` — 13 tables. Migrations `drizzle/0000`–`0008`, applied by
`scripts/db-migrate.mjs` into a `_bpulse_migrations` ledger with SHA-1 checksums.

| Table | Migration | Purpose |
|---|---|---|
| `submissions` | `0000`, `0005`, `0007`, `0008` | Every enquiry. `request_id` unique; `client_id`, `request_digest` added in `0008` |
| `ops_audit_log` | `0001` | Append-only staff actions |
| `ops_report_meta` | `0001` | Report view metadata |
| `match_events`, `match_outcomes` | `0002`, `0004` | Match engine |
| `reads` | `0003` | Preliminary reads by token |
| `roles`, `applications`, `diagnostics`, `gate_events` | `0006` | Careers |
| `workspace_clients`, `workspace_links`, `workspace_sessions` | `0008` | Client identity and sessions |
| `transactional_mail` | `0008` | Resend provider ids + webhook outcome |

`0008` is the important one. It:
- creates the three workspace tables;
- backfills identities **only** for the 13 enquiry types, never careers or
  anonymous matches;
- links 30 of 35 existing rows (recorded in `docs/MISSION-001-PHASE-01.md:67`);
- enables RLS and revokes `PUBLIC`/`anon`/`authenticated` on 8 tables.

### 3.2 The dead schema you must not build on

`supabase/migrations/20260906120000_portal_schema.sql` defines
`organisations`, `memberships`, `engagements`, `documents`, `findings`,
`scope_versions`, `change_orders`, `progress`, `updates`, `assignments`,
`handover`, `audit_log`, with RLS keyed on `auth.uid()`
(`20260906120100_portal_rls.sql`). It is **not referenced by any code**:

```
$ grep -rln "supabase" src --include=*.ts --include=*.tsx
(only content files matching the word in prose)
```

There is no Supabase client, no `SUPABASE_*` read in `src/lib/env.ts`, and
`src/lib/portal/seed.ts` is 11 lines returning `src/content/demo.ts` sample
data. This schema is a previous design that was abandoned. **It is not a head
start and must not be treated as one** (F6).

### 3.3 Drift

`legal_docs` is declared in `src/lib/db/schema.ts` but has no migration in
`drizzle/`. Either it was created by hand or it is unused. Low impact (F7).

---

## 4. bpulse — email, bot prevention, rate limiting

### 4.1 Email

Provider: **Resend** (`src/lib/email.ts:8`). Templates are hand-built HTML with
escaping (`escapeHtml`), a retry classifier that does not retry permanent
failures (`sendWithRetry`, `email.ts:102`), an idempotency key per send, and a
`transactional_mail` row keyed by provider id. Inbound events are recorded by
`/api/webhooks/resend`.

**Blocked:** `notify.bpulse.dev` is unverified, so every send fails. Production
`/api/status` reports `emailDelivered:false`, `emailReason:domain_unverified`
(`docs/MISSION-001-PHASE-01.md:132`). This is an owner DNS/Resend action, not a
code defect. Until it is fixed, passwordless sign-in **cannot deliver a link**
and a client can never reach `/workspace` unaided (F2).

### 4.2 Bot prevention

| Control | Where |
|---|---|
| Honeypot `website` | `enquiry.ts:105`, `api/workspace/request/route.ts:19` |
| Per-IP sliding window 5/min | `src/lib/rate-limit.ts:11` (Upstash) |
| Per-email window | `enquiry.ts:109` |
| Idempotency on `request_id` + payload digest | `enquiry.ts:67`, `:83` |
| Same-origin check on auth | `src/lib/workspace/security.ts:34` |
| Route-class budgets on every `/api/*` | `src/proxy.ts` |

There is **no CAPTCHA and no proof-of-work**. That is a defensible choice given
the honeypot + dual limits + idempotency, but it means a distributed botnet is
only stopped by the per-email limit.

### 4.3 Rate-limit key collision (minor)

`limited(request, scope)` builds `scope + ":" + ip`, and every scope shares the
same Upstash limiter with a 5/min budget (`src/lib/workspace/security.ts:39`,
`rate-limit.ts:29`). A client who requests a link, then verifies, then requests
again within a minute can exhaust the shared window. Correct-by-accident, but
the budget is one global pool per IP, not per action.

---

## 5. bpulse — demo workspace and reusable UI

Reusable, and directly on the path to a real portal:

| Asset | Path | Reuse |
|---|---|---|
| Demo seed | `src/content/demo.ts` | 241 lines: stages, documents, scope, findings, updates, crew, handover, `getDemoOverview()` |
| Demo routes | `src/app/demo/{overview,documents,scope,progress,findings,updates,crew,handover}` | Eight finished views |
| App shell CSS | `src/app/globals.css` (`.em-app-*`, from ~line 6900) | `em-app-bar`, `em-app-grid`, `em-app-card`, `em-app-nav` |
| Stage rail | `src/components/StageRail.tsx` | Reusable stage progress |
| Primitives | `src/components/primitives/` | `Mark`, `Masthead`, `Lot`, `DataLine`, `Grade`, `Credit`, `Notice` |
| Workspace shell | `src/app/workspace/workspace.module.css` | Client-side shell already built |

The demo is **sample data with a banner**, not a template for real data: it
shows a fictional engagement, fictional findings and fictional deploys. It is a
design reference, not a data source.

`/portal` (`src/app/portal/page.tsx`) is the demo overview behind the studio
session and is explicitly labelled "seeded sample data". It is not a client
surface.

---

## 6. bpulse — the client workspace as built

`src/app/workspace/page.tsx` is the current first experience:

- `currentClient()` resolves the session to one `workspace_clients` row
  (`src/lib/workspace/security.ts:93`).
- Selects **only** `id`, `created_at`, `type`, `status` for that client
  (`page.tsx:34`) — never payload, notes, read tokens, budget or staff outcome.
- Calls `syncRequests()` (`src/lib/workspace/kept.ts:8`) to enrich with Kept
  project status and an approved representative slug.
- Maps status to a human line and a next step (`page.tsx:16`), renders
  representative (or "To be assigned") and next step.

This satisfies, today: historical enquiry tracking, request status, expected
next action, and the *shape* of assigned-engineer visibility.

It does **not** satisfy: actual client-visible replies (F4), and it cannot show
a real representative until an enquiry is bound to a Kept project (F3).

---

## 7. Kept — organisations, permissions, project isolation

### 7.1 Identity model (the constraint that shapes everything)

`people` is a **staff member inside one organisation**:

- `people.org_id` → `organizations` (`schema/index.ts:95`)
- `people.auth_user_id` → provider identity (`:96`)
- `people_email_idx` is **unique on email globally** (`:110`)
- `get_auth_user()` matches `auth_user_id` and returns `LIMIT 1`
  (`db/dev/0001_local_security.sql:45`)

There is **no client principal**. `clients` is a CRM record
(`schema/index.ts:116`) with `name`, `contact_name`, `email` and communication
preferences — no login, no session, no role. The `person_role` enum has no
`client` value (`:31`).

Consequence: a Kept user belongs to exactly one organisation. A person cannot be
staff in two orgs, and a client cannot sign in at all. This is the single
biggest architectural constraint on the platform (F5).

### 7.2 Permissions

Canonical matrix: `src/application/authorization.ts` (`rolePermissions`).
Roles: `owner, ceo, admin, manager, team_lead, developer, qa, bd`.
`docs/qa/feature-inventory.md:36` reproduces the matrix and notes three known
deviations (BUG-001/009/010).

### 7.3 Tenant isolation — genuinely strong

| Layer | Mechanism | Path |
|---|---|---|
| Database | `FORCE ROW LEVEL SECURITY` on 39 tenant tables | `db/dev/0001_local_security.sql:87` |
| Policy | `org_id = auth_get_current_org_id()` | `:141` |
| Context | `set_config('app.current_org_id', …, true)` per transaction | `src/infrastructure/db/index.ts:10` |
| Role | `kept_app` is not superuser, not `BYPASSRLS`; integration asserts this | `src/infrastructure/integrations/enquiries.ts:20` (branch) |
| Project scope | Developer sees only assigned projects, enforced at UI/API/app/repo | `docs/architecture.md`, `README.md:148` |

This is the strongest asset Kept has. Any design that routes client data through
Kept inherits it; any design that bypasses it throws it away.

---

## 8. Kept — the integration is built, and it is not on `main`

This is the most important finding in the audit.

| Fact | Evidence |
|---|---|
| Integration commit exists | `bd22955` on local branch `mission/001-client-integration` |
| Branch is 37 commits behind `main` | `git rev-list --left-right --count main...mission/001-client-integration` → `37  1` |
| Not on `main` | `git ls-tree -r HEAD \| grep integrations` → only `docs/user/integrations.md` |
| No migration on `main` | `drizzle/023_client_enquiries.sql` does not exist on `main` |
| Merges cleanly | `git merge-tree --write-tree main mission/001-client-integration` → tree, exit 0, no conflict |
| bpulse already calls it | `src/lib/workspace/kept.ts:4` posts to `/api/integrations/v1/enquiries` |

The branch adds exactly four files:

```
drizzle/023_client_enquiries.sql                    53 lines
src/app/api/integrations/v1/enquiries/route.ts      96 lines
src/infrastructure/integrations/enquiries.ts        67 lines
src/proxy.ts                                        +2 lines
```

`src/proxy.ts` is the only modified file — it exempts the integration path from
session auth, because the request is authenticated by HMAC instead.

So the production state is: **bpulse calls an endpoint that does not exist on
the deployed Kept.** The workspace degrades gracefully (it catches the failure
and shows studio records only), which is why this is invisible to a casual
check. It is still a blocker (F1).

### 8.1 What the contract actually does

`reconcileEnquiries()` (branch, `src/infrastructure/integrations/enquiries.ts`):

1. Opens a transaction on the app role and sets `app.current_org_id`.
2. Asserts the role is not privileged.
3. Takes `pg_advisory_xact_lock(hashtextextended(org:email))` to serialise first
   contact per address.
4. Looks up `integration_clients` by `(org, integration, subject_id)`.
5. On first contact: matches `clients` by lowercased email (0 or 1, else 409),
   or inserts a new `clients` row.
6. Inserts `integration_enquiries` rows, idempotent on `(org,integration,event_id)`.
7. Returns `{id, status, representative}` for each enquiry id.

Security properties that are correct and should not be regressed:

- HMAC-SHA256 over `method\npath\nkey\ntimestamp\nbody`, 5-minute window,
  constant-time compare (`route.ts:71`).
- Body capped at 4 KB, strict Zod envelope, UUID-only ids.
- Only three fields leave Kept: id, project status, approved public slug.
- Representative requires an explicit `integration_representatives` row — a
  tenant admin must approve publication.

### 8.2 The hole in the contract

`integration_enquiries.project_id` is **never written by any code path**. The
insert (`enquiries.ts:56`) omits it, and there is no route, service or UI that
sets it afterwards. The response query left-joins `projects` on that column, so
`status` and `representative` are **always null** even after the branch is
deployed.

The contract has the fields; nothing fills them. "Assigned engineer visibility"
therefore does not work end to end today, and cannot until a staff action binds
an enquiry to a project (F3). This is the missing piece between "integration
shipped" and "client sees their engineer".

---

## 9. Kept — daily updates, commitments, evidence, knowledge

All present, all org-scoped, all staff-only.

| Capability | Tables | Notes |
|---|---|---|
| Daily updates | `task_updates` (`choice` enum, one per task per work date), `task_state` | Day close requires updates on eligible tasks |
| Commitments | `commitments` (`confirmed_by_human` default false) | AI cannot create canonical commitments |
| Blockers | `blockers` (`active`/`resolved`, `waiting_on_*`) | Created by blocked checkpoints |
| Evidence | `activity_events` (append-only), `external_events` (GitHub), `source_files` (hash + commit provenance), `task_attachments` | Evidence is real, but internal |
| Knowledge | `imported_knowledge`, `imported_knowledge_sources`, `project_facts`, `project_fact_sources`, `knowledge_proposals` | ZIP/GitHub import; AI proposals need human approval |
| Client communication | `client_messages`, `reply_drafts` (claim classification) | Internal CRM + AI draft; **no outbound channel** |
| Oversight | `work_sessions`, `break_sessions`, `qa_tasks`, `weekly_plans`, `notifications` | Staff only |

`project_overviews` gives one continuously maintained summary per project —
directly reusable as the client-facing "what happened" artifact later.

**No outbound email.** `src/infrastructure/email/index.ts` exports only
`buildInviteUrl`. Real email is Neon Auth's invitation delivery
(`src/infrastructure/invitations/neon-client.ts`). Kept cannot email a client
today (F8).

---

## 10. Deployment and infrastructure

| Concern | bpulse | Kept |
|---|---|---|
| Host | Vercel (`www.bpulse.dev`) | Vercel (`kept.bpulse.dev`) |
| Database | Neon Postgres via Drizzle, owner connection | Neon Postgres, split `DATABASE_URL_APP` / `_OWNER` |
| Migrations | `scripts/db-migrate.mjs`, `_bpulse_migrations` ledger | `scripts/apply-migration.ts` + `db-init.ts`, `kept_schema_migrations` |
| Auth | Own HMAC magic link + DB sessions | Neon Auth (email/password, Google) |
| Email | Resend (blocked) | Neon Auth invitations only |
| Queue/cron | none | `vercel.json` crons: escalation 09:00, github-sync every 10 min |
| Cache/limits | Upstash Redis | none (DB-backed) |
| Billing | none | Stripe, 14-day trial, 10/30/50–200 seats |
| Integrations | outbound Kept client | GitHub App, Stripe webhooks |

Kept's `scripts/dev-db-guard.ts` refuses destructive scripts unless
`ALLOW_DEV_DB=1`, an approved host matches, and `NODE_ENV`/`VERCEL_ENV` are not
production. That is a good safety property to preserve in any new migration
tooling.

---

## 11. Findings register

| # | Severity | Finding | Evidence |
|---|---|---|---|
| **F1** | **Blocker** | Kept integration branch is unmerged and undeployed; production workspace cannot resolve project status or representative | `git log main..mission/001-client-integration`; `kept.ts:4` |
| **F2** | **Blocker** | Resend domain unverified — no passwordless link can be delivered; client cannot self-serve into `/workspace` | `MISSION-001-PHASE-01.md:132`, §5.1 |
| **F3** | **High** | `integration_enquiries.project_id` is never written; contract can never return a project or engineer | branch `enquiries.ts:56` |
| **F4** | **High** | No client-visible reply surface; admin replies are email-only and leave no trace in the workspace | `api/admin/reply/route.ts:64`; `workspace/page.tsx` |
| **F5** | **High** | No multi-organisation identity: bpulse client has no org dimension; Kept `people` is single-org with a globally unique email | `schema/index.ts:95,110`; `workspace/security.ts:96` |
| **F6** | **Medium** | Supabase portal schema (12 tables, RLS) is unreferenced dead design; high risk of being mistaken for a start | `supabase/migrations/*`; no client in `src` |
| **F7** | **Medium** | `legal_docs` in Drizzle schema has no migration | `src/lib/db/schema.ts`; `drizzle/` |
| **F8** | **Medium** | Kept has no outbound client email; it cannot notify or reply to a client | `infrastructure/email/index.ts` (1 line) |
| **F9** | **Medium** | Integration credentials are one JSON env blob with one shared secret per integration; no rotation or per-tenant key path | branch `route.ts:38` |
| **F10** | **Low** | `docs/PULSE_CURRENT_STATE.md` predates `/workspace` and still describes `/portal` as the client surface | `PULSE_CURRENT_STATE.md:169` |
| **F11** | **Low** | No consent record or retention/erasure path for `workspace_clients`; consent is required for only 2 of 13 enquiry types | `enquiry.ts:53`; `workspace/security.ts:103` |
| **F12** | **Low** | Next.js security advisory on installed versions (16.5.3 bpulse, 16.4.3 Kept) | `MISSION-001-PHASE-01.md:182` |
| **F13** | **Low** | GitHub PAT in the `origin` remote URL | `MISSION-001-PHASE-01.md:180` |

### Not findings — things that are already right

- Single intake path with field allow-listing, size caps, honeypot, dual limits,
  idempotency and digest-based replay detection.
- Client workspace selects a four-column projection, never the payload.
- HMAC contract with clock window, constant-time compare and strict Zod envelope.
- Representative publication requires explicit tenant approval.
- Kept `FORCE RLS` plus a runtime assertion that the app role is not privileged.
- Audit-fails-closed on admin writes (`api/admin/reply/route.ts:96`).
- Migration ledgers with checksums on both sides; Kept refuses destructive
  scripts against production hosts.

---

## 12. What requires the other repository

The bpulse audit cannot be completed without Kept, and vice versa:

| Question | Needs |
|---|---|
| Does an enquiry reach a project? | Kept `integration_enquiries.project_id` writer (absent) |
| Can a client see their engineer? | Kept `integration_representatives` + project binding |
| Can a client see delivery evidence? | Kept `activity_events`, `project_overviews`, `source_files` |
| Can Kept email a client? | A channel that does not exist in either repo today |
| Is multi-org possible? | A new bpulse org dimension **and** a Kept membership model change |

---

## 13. Safety statement

No production data was read, written or migrated. No secret was printed. The
only values referenced are environment **variable names** and table/column
names. The two test rows described in `MISSION-001-PHASE-01.md` were deleted by
that mission; this audit did not touch them.
