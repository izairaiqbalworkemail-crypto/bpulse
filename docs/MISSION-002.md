# MISSION 002 — binding, replies, and the reconciled Kept branch

**Scope:** W0 (reconcile), W1 (bind an enquiry to a project), W2 (client-visible
replies). W3 (email delivery) stays an owner action; W4 release verification is
done locally. Phase 2 and later are deliberately untouched.

**Release SHAs**
- `kept` — `c80f528` (`mission/002-client-workspace`, `main` is an ancestor)
- `bpulse` — `6d9f03c` (`mission/002-client-workspace`, Phase 01 is an ancestor)

---

## 1. What was already in place

The Phase 01 integration branch was reconciled with current Kept `main`
(`048dc3c`, including the GitHub integration) before any Mission 002 work. The
branch is 0 commits behind `main`. No outdated code is being deployed.

The prior session had started W1 and W2 uncommitted. This mission reviewed,
corrected, tested and committed that work.

---

## 2. W1 — bind an enquiry to a project

### Decisions

- **Database-enforced ownership.** `integration_enquiries` already has a
  composite foreign key `(org_id, client_id, project_id)` to
  `projects(org_id, client_id, id)`. A project of a different client cannot be
  written, even by a bug in the route.
- **Least privilege, not a SECURITY DEFINER function.** Binding is an `UPDATE`
  of one column, so migration `035` grants `UPDATE (project_id)` to `kept_app`
  and nothing more. The tenant check stays in the existing RLS policy.
- **The actor comes from the session**, never the request body. The route
  requires `project:edit`, the same organisation, and the same client.
- **One winner under concurrency.** The `UPDATE … WHERE project_id IS NULL`
  guard runs after the row lock, so a double bind produces one row and one
  `409`, not two audit events.
- **No new data leaves Kept.** The contract still returns only id, status and
  an approved representative slug.

### Migration id correction

The prior branch used `031_client_enquiries.sql` and `031_enquiry_binding.sql`.
The production ledger already held an unrelated `031` from 9 December, so both
would have been silently skipped. They are now `034_client_enquiries.sql` and
`035_enquiry_binding.sql`, with a test that fails on any duplicate numeric id.

### Acceptance (integration tests, `integration-binding.test.ts`, 9 passing)

| Check | Result |
|---|---|
| Bind an unbound enquiry | status `active`, representative resolved, one audit row |
| Approved vs unapproved owner | approved slug returned; unapproved owner yields `null` |
| Bind twice | `BindingConflict` |
| Cross-client project | `ClientMismatch`, nothing written |
| Cross-organisation project | `ProjectNotFound` |
| Concurrent binds | exactly one fulfilled, one rejected, one audit row |
| Live contract after binding | `{status:"active", representative:"aneeb"}` |

---

## 3. W2 — client-visible replies

### Decisions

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

### Acceptance (integration tests, `replies.integration.test.ts`, 5 passing)

| Check | Result |
|---|---|
| Published before any email | row visible with `delivery: pending` |
| Delivery fails | reply stays visible with `delivery: failed` |
| Cross-client | the other client sees zero replies |
| Idempotency | same key returns `existing`, one row |
| Composite FK | a cross-client reply throws and stores nothing |

---

## 4. Production state

| Item | State |
|---|---|
| kept database | `034`, `035` applied and recorded in `kept_schema_migrations`; `kept_app` holds `UPDATE(project_id)` |
| bpulse database | `0009_client_replies.sql` applied and recorded; `client_replies` present |
| kept application | **not deployed** — see §5.2 |
| bpulse application | Mission 002 committed and ready; not yet redeployed |

### Browser evidence (`docs/screenshots/mission-002/`)

1. `01-reply-in-workspace.png` — a published reply appears under the request
   ("Studio replies → We are on it").
2. `02-bound-status-and-representative.png` — after binding, the same request
   reads **In progress**, responsible **Aneeb Iqbal**, response "Updates by
   email", with the reply thread still present.

Both were produced with the real app, a real Postgres, the real Kept endpoint
and Kept's production Neon database. All Kept test fixtures were deleted
afterwards; the integration tables are empty.

---

## 5. Remaining blockers

### 5.1 Transactional email (owner)

Unchanged: `notify.bpulse.dev` is not verified in Resend and this environment
has no Cloudflare token. The reply is still published to the workspace while
the email fails, which is exactly the behaviour W2 was built to guarantee.

### 5.2 Kept production redeploy (owner)

`https://kept.bpulse.dev` still runs the previous release. Deploy `c80f528`
(which now contains `main` plus W1) and set `KEPT_INTEGRATIONS` to the
Breakthrough Pulse organisation and the same secret as bpulse's
`KEPT_INTEGRATION_SECRET`. Then redeploy bpulse so `KEPT_ORIGIN` resolves.

### 5.3 Security notes

- Rotate the GitHub token embedded in the bpulse `origin` remote URL.
- Installed Next.js versions still emit the CLI security advisory; out of scope.

---

## 6. Deliberately not done

Phase 2 (durable `client_project_view` projection, Kept → bpulse sync events,
stale indicator, retry queue), Phase 3 (daily updates, commitments, evidence,
decisions on the client surface), Phase 4 (knowledge, documents, handover) and
Phase 5 (Kept as an independent SaaS product line) are untouched.
