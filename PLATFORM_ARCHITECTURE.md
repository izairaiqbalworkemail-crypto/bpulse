# PLATFORM ARCHITECTURE

**Decision:** Option C — bpulse and Kept connected by a versioned, authenticated
integration API, with bpulse owning client identity and the client surface, and
Kept owning delivery.

**Basis:** source audit (`PLATFORM_AUDIT.md`), not preference. Option C is the
only option already implemented in both repositories, and the only one that
preserves Kept's path to independent SaaS.

---

## 1. Goals and constraints

### Goals, in priority order

1. Every legitimate enquiry is stored, once, with its identity attached.
2. A verified email returns to the same identity; no duplicate accounts.
3. Multiple organisations, projects and requests per person, with explicit
   membership and authorization.
4. A first experience that works: verify, land in a private workspace, see
   history, see who owns the work, see status and next action, see replies.
5. Kept remains independently sellable and does not become a bpulse module.

### Constraints that are not negotiable

| Constraint | Source |
|---|---|
| Two products, two databases, one authenticated endpoint | `docs/MISSION-001-PHASE-01.md:15` |
| Client identity belongs to bpulse | `MISSION-001-PHASE-01.md:19` |
| Delivery state belongs to Kept | `MISSION-001-PHASE-01.md:16` |
| Kept tenant isolation is database-enforced, not app-enforced | `kept/db/dev/0001_local_security.sql` |
| No client may read another client's data, ever | `supabase/.../portal_rls_adversarial.sql` intent; `workspace/page.tsx:34` |
| AI never owns canonical state | `kept/README.md:39` |

---

## 2. The three options, assessed against source

### Option A — Extend bpulse with an independent backend

bpulse would grow `projects`, `tasks`, `updates`, `commitments`, `knowledge`,
`evidence`, `handover` and its own delivery UI.

| | |
|---|---|
| Development cost | **Highest.** Rebuilds ~41 Kept tables, 87 routes, billing, imports, GitHub sync |
| Security | New RLS surface, written from scratch, with no adversarial test history |
| Maintainability | Two delivery systems to keep in sync by hand |
| Kept independence | **Preserved but pointless** — the platform no longer uses Kept |
| Reuse | Low. `demo.ts` is sample data, not a schema |
| Verdict | **Reject.** Pays twice for one capability and strands Kept |

### Option B — Extend Kept with an external client access model

Kept gains a client principal: a client row that can authenticate, a session
cookie, and RLS policies that let that principal read one client's projects.

| | |
|---|---|
| Development cost | High, and concentrated in the most sensitive layer |
| Security | **Negative.** Requires a second principal type inside an org-scoped model |
| Maintainability | Every future Kept change must now reason about public users |
| Kept independence | **Damaged.** The client portal becomes part of Kept's attack surface and roadmap |
| Reuse | High for delivery data; zero for identity and enquiry history |
| Verdict | **Reject for now**, with a named exception (§2.2) |

#### 2.1 Why B fails on the actual schema

It is not a matter of taste; the model forbids it cheaply.

| Obstacle | Evidence |
|---|---|
| `people` is a staff member in exactly one org | `kept/src/infrastructure/db/schema/index.ts:95` |
| Email is unique **globally**, so one person cannot be a client in two orgs | `:110` (`people_email_idx`) |
| `get_auth_user()` returns `LIMIT 1` and joins `organizations` | `db/dev/0001_local_security.sql:45` |
| Every RLS policy is `org_id = current_org_id()`, i.e. org-wide read | `:141` |
| `person_role` has no `client` value | `schema/index.ts:31` |
| The permission matrix is staff-role based | `src/application/authorization.ts` |

To make B work you must introduce a client principal, rewrite the RLS policy set
to be client-scoped rather than org-scoped, change the email uniqueness rule,
and re-authorize `get_auth_user()`. That is a rewrite of Kept's authorization
core — the one thing the product's documentation calls out as its foundation
(`kept/README.md:37`).

It also inverts the product: today a Kept tenant is a studio; under B a Kept
tenant is a studio *plus* its customers, and every seat-count, billing and
invitation rule (`docs/billing.md:7`) has to distinguish them.

#### 2.2 The one place B is right

When a **Kept customer** (a studio buying Kept) wants their own clients to see
delivery, that client access belongs *inside Kept*, as a feature of Kept. That
is a future Kept product line, not the bpulse platform. Keep it out of this
architecture until Kept is independently selling, and treat it as an input to
Kept's roadmap, not to bpulse's.

### Option C — Connect bpulse and Kept through a secure integration API

bpulse keeps identity, enquiry history and the client surface. Kept keeps
clients, projects, assignments, status, commitments, evidence and knowledge.
They talk over one HMAC-authenticated, versioned HTTP contract.

| | |
|---|---|
| Development cost | **Lowest.** ~80% already written: bpulse client + Kept endpoint |
| Security | Inherits Kept RLS; client sees a 3-field projection; no shared database |
| Maintainability | One contract to version; each product deploys independently |
| Kept independence | **Preserved.** Kept's integration is just another tenant binding |
| Reuse | Highest. Reuses both codebases as they stand |
| Verdict | **Adopt** |

---

## 3. Why C wins on the four stated criteria

**Source code.** C is the only option with code in both trees. bpulse's outbound
client is `src/lib/workspace/kept.ts`; Kept's inbound route is
`src/app/api/integrations/v1/enquiries/route.ts` on
`mission/001-client-integration`. The branch merges into `main` cleanly
(`git merge-tree` exit 0, no conflicts). A and B start from nothing.

**Security.** C keeps the strongest boundary in either system intact: Kept's
`FORCE RLS` plus `kept_app` role assertion
(`src/infrastructure/integrations/enquiries.ts:20`). A new backend (A) or a
second principal (B) both require writing new authorization code. C requires
only that the contract stay narrow — and it already is: three output fields,
UUID-only ids, 4 KB body cap, 5-minute clock window.

**Maintainability.** C has one seam. bpulse can redeploy without Kept and vice
versa; the workspace already degrades when Kept is unreachable
(`src/lib/workspace/kept.ts:34`). A creates two delivery codebases. B makes
Kept's core authorization a public-facing surface.

**Development cost.** C's remaining work is three bounded tasks (§6). A is a
rewrite. B is a rewrite of Kept's identity and RLS core plus a new UI.

---

## 4. Target architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│ bpulse.dev  (owns: identity, enquiry, client surface)               │
│                                                                     │
│  marketing ──▶ intake (acceptEnquiry) ──▶ submissions               │
│                     │                       │                       │
│                     └──── workspace_clients ◀┘                      │
│                                         │                           │
│                            /workspace ──┤                           │
│                                         ▼                           │
│                            client_project_view (projection)         │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ POST /api/integrations/v1/enquiries
                                │ HMAC-SHA256, 5 min window, 4 KB cap
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ kept.bpulse.dev  (owns: client record, project, delivery, evidence) │
│                                                                     │
│  integration_clients   (subject ↔ client, one per org)              │
│  integration_enquiries (idempotent event ledger, project_id)        │
│  integration_representatives (approved public slug only)            │
│                                                                     │
│  clients → projects → tasks/commitments/evidence/knowledge          │
│  RLS: app.current_org_id, FORCE, kept_app not privileged            │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.1 The seam, stated precisely

| Direction | Operation | Auth | Payload |
|---|---|---|---|
| bpulse → Kept | `POST /api/integrations/v1/enquiries` | HMAC + key + timestamp | `{subjectId, email, enquiryIds[]}` |
| Kept → bpulse | *(v2, later)* `POST /api/integrations/v1/events` | HMAC + key + timestamp | status / representative / reply events |

v1 is pull-only: bpulse asks, Kept answers. That is deliberate. A push webhook
adds retry queues, signature replay storage and ordering guarantees for no
first-release benefit.

---

## 5. Identity boundaries

Three principals exist. They must never be conflated.

| Principal | Home | Key | Lifetime | Can see |
|---|---|---|---|---|
| **Studio staff** | bpulse | `STUDIO_ADMIN_ALLOWLIST` email | 30 min cookie | All submissions, admin tools |
| **Client subject** | bpulse | `workspace_clients.id` (UUID) | 7-day cookie | Own submissions + projection |
| **Kept person** | Kept | `people.id` + `auth_user_id` | provider session | Own org, assigned projects |

### 5.1 The bridge

```
bpulse workspace_clients.id  ──(subjectId)──▶  Kept integration_clients.subject_id
                                                  │
                                                  ▼
                                          Kept clients.id  ──▶  projects.client_id
```

- `integration_clients` PK is `(org_id, integration, subject_id)`, so **one
  bpulse subject may bind to many Kept organisations**. Multi-org is already
  expressible in the contract.
- `UNIQUE (org_id, integration, client_id)` prevents two subjects claiming one
  Kept client.
- A binding conflict (same subject, different email; or two clients with one
  email) returns `409` and creates nothing.

### 5.2 What each side may know

| bpulse may know | Kept may know |
|---|---|
| Email, enquiry payload, status, client id | Email, client record, project, owner |
| Submission ids it created | Which enquiry ids arrived |
| Project **status** (a string) | Everything else |
| Approved **representative name** | — |

bpulse never receives project names, task titles, message bodies, owner ids,
evidence, or knowledge. Kept never receives a bpulse session or a payload.

---

## 6. The three missing pieces of C

C is not complete. Three bounded gaps must close before the first release is
"production-ready" against the stated requirements.

### G1 — Deploy the contract (no new design)

Merge `mission/001-client-integration` into Kept `main`, apply
`drizzle/023_client_enquiries.sql`, set `KEPT_INTEGRATIONS`, redeploy. The
branch is 37 commits behind but merges without conflict.

### G2 — Bind an enquiry to a project (the real missing feature)

`integration_enquiries.project_id` is never written. Until a staff action sets
it, `status` and `representative` are permanently null. This needs:

- a Kept route, e.g. `POST /api/projects/[projectId]/enquiries` with body
  `{enquiryId}`, authorised by `project:edit` and scoped to the org;
- an idempotency rule: one enquiry → at most one project;
- a UI affordance on the project page (or the enquiry ledger) to attach;
- a write to `activity_events` so the binding is auditable.

This is the single highest-value new capability in the platform, because it is
what makes "assigned engineer visibility" and "project status" true.

### G3 — A client-visible reply surface

Today a reply is an email (`bpulse/src/app/api/admin/reply/route.ts:64`) and
leaves no trace the client can read later. The smallest correct model is a
bpulse-owned table `client_replies` (submission_id, author, body, created_at,
delivery state), written by the admin reply route and rendered in
`/workspace`. bpulse owns the client conversation; Kept keeps the internal CRM
thread. No Kept change is required.

> Kept's `client_messages` + `reply_drafts` are the *internal* thread with claim
> classification. They are the right source for a future "what we told you"
> digest, but they are not a client channel (F8).

---

## 7. Data ownership

| Data | Owner | Writer | Client may read |
|---|---|---|---|
| Email identity | bpulse | `acceptEnquiry` | own email |
| Enquiry payload | bpulse | `acceptEnquiry` | **no** |
| Enquiry status (studio pipeline) | bpulse | admin routes | derived label only |
| Client record | Kept | integration reconcile | no |
| Project | Kept | staff | status only |
| Assignment / owner | Kept | staff | approved name only |
| Commitments | Kept | staff (+AI draft, human confirm) | future: confirmed only |
| Evidence / activity | Kept | events | future: curated only |
| Knowledge | Kept | imports + human approval | future: published only |
| Client reply | bpulse | admin reply route | **yes** |
| Documents | bpulse (signed) / Kept (working) | each side | future: published only |

The rule: **a projection is owned by the reader, the record is owned by the
writer.** bpulse stores what the client sees; Kept stores what happened.

---

## 8. Multi-organisation design

The requirement is "multiple organizations, projects and requests per person
with explicit membership and authorization". Today:

| Level | State |
|---|---|
| Multiple requests per person | **Yes.** `submissions.client_id` → many rows |
| Multiple projects per person | **Contract yes, data no.** `project_id` unbound (G2) |
| Multiple organisations per person | **Contract yes, storage no.** bpulse has no org column |
| Explicit membership | **Kept yes** (`organization_invites`, `people.org_id`); bpulse no |

Two changes make multi-org real, and they should wait until a second studio
actually uses Kept:

1. **bpulse:** add `workspace_client_orgs (client_id, org_key, role)` and an
   `org_key` on `submissions`, so a subject can hold memberships in more than
   one Kept org. `subjectId` stays global; the pair `(subjectId, org_key)` is
   the binding.
2. **Kept:** either accept one-person-one-org (recommended — it matches the
   billing and invitation model) or add `memberships` as a first-class table.
   Changing `people_email_idx` is a breaking change to a production index and
   should not be done for a hypothetical second tenant.

**Recommendation:** keep Kept one-person-one-org. Model multi-org on the bpulse
side only, where it is a join table and costs nothing.

---

## 9. Failure modes

| Failure | Behaviour today | Target |
|---|---|---|
| Kept unreachable | `syncRequests` catches, logs, returns empty map; workspace shows studio records | Keep. Add a "last synced" hint |
| Kept returns 401/409 | Same catch; silent | Surface a staff-visible sync failure, never a client error |
| Resend down | `stored:"database"`, `emailed:false`; client still has the workspace link only if email sent | Retry queue; link also shown on `/thank-you` |
| Redis down | Intake returns `503` in production (fail closed) | Correct. Do not weaken |
| Duplicate submit | Same `request_id` + digest → original id | Correct |
| Token replay | Row deleted on redeem → `400` | Correct |
| Binding conflict | `409`, nothing created | Correct |

---

## 10. Security model

| Control | Where | Status |
|---|---|---|
| HMAC-SHA256 over method+path+key+timestamp+body | Kept branch `route.ts:71` | Keep |
| 5-minute clock window | `:35` | Keep |
| Constant-time compare | `:76` | Keep |
| Strict Zod envelope, UUID ids, 4 KB cap | `:20`, `:44` | Keep |
| Privileged-role assertion | `enquiries.ts:20` | Keep, and add a test |
| `FORCE RLS` on integration tables | `023_client_enquiries.sql` | Keep |
| Client sees 4-column projection | `workspace/page.tsx:34` | Keep |
| `noindex` / `no-store` / `no-referrer` on `/workspace` | `workspace/layout.tsx`, `robots.ts` | Keep |
| Representative requires approval row | `integration_representatives` | Keep |

**Do not add:** a shared database, a client JWT accepted by Kept, or a
browser-supplied org id. All three are explicitly forbidden by the existing
design (`kept/README.md:37`, `MISSION-001-PHASE-01.md:43`).

---

## 11. Migration strategy

Ordered, each step independently shippable:

| Step | Change | Reversible |
|---|---|---|
| 1 | Merge Kept branch, apply `023` (additive, new tables + indexes) | Yes — tables unused until called |
| 2 | Set `KEPT_INTEGRATIONS`, redeploy Kept | Yes — env only |
| 3 | Add project binding route + migration `031` (index/trigger only) | Yes — additive |
| 4 | Add bpulse `client_replies` migration `0009` | Yes — additive |
| 5 | Add `client_project_view` projection (later) | Yes — additive |

No destructive migration is required at any point. `023` already creates only
new tables and two unique indexes. The `integration_enquiries.project_id`
foreign key uses `ON DELETE SET NULL`, so unbinding never deletes an enquiry.

**Backfill:** none needed. Existing submissions already have `client_id` from
`0008`; the projection is built on read.

---

## 12. Estimates

One senior engineer, including tests and review. Ranges are honest.

| Work | Days |
|---|---|
| G1 merge + migrate + deploy + smoke | 0.5–1 |
| G2 project binding (route, service, UI, tests, migration) | 2–3 |
| G3 client replies (table, route change, workspace UI, tests) | 1.5–2.5 |
| Resend domain verification (owner) | 0.25 owner time |
| **First release total** | **4.5–7 engineer-days + owner DNS** |
| Projection + sync events (v2) | 3–5 |
| Multi-org membership (bpulse side) | 3–4 |
| Kept client access model (B, future product line) | 15–25 |

---

## 13. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Kept branch drifts further before merge | Medium | Low (clean merge today) | Merge in step 1 of the plan |
| Shared secret leaked | Low | High | Per-integration key, rotation runbook, `KEPT_INTEGRATIONS` is server-only |
| Contract silently returns nulls | **High** | Medium | G2 + an assertion test that a bound enquiry returns a status |
| Client sees stale status | Medium | Low | Projection timestamp + "last synced" |
| Resend stays unverified | Medium | High | `/thank-you` also shows the link; owner blocker tracked |
| Scope creep into Kept client access | Medium | High | Explicit non-goal; revisit after Kept SaaS launch |

---

## 14. Decision record

```
Status: accepted for planning
Deciders: owner (bpulse), engineering
Supersedes: the unreferenced Supabase portal schema (F6)
```

**C is chosen because it is the only option that is already real, keeps the
strongest security boundary in the system untouched, and leaves Kept sellable.**
The cost of C is not the integration; it is the discipline to keep the contract
narrow and to add the two missing operations rather than reaching for a shared
database.
