# PLATFORM ARCHITECTURE

**Scope:** the client platform added in Mission 005, on top of the existing
Option C architecture in `PLATFORM_ARCHITECTURE.md`. Read that document first
for the bpulse/Kept split; this one describes the client-facing layer.

---

## 1. Layers

```
public site        /  /check  /work  /team  /contact        (unchanged)
client portal      /workspace/**                            (this mission)
operations desk    /admin/**                                (extended)
─────────────────────────────────────────────────────────────
platform library   src/lib/platform/**
data access        src/lib/db/**  +  drizzle migrations
database           PostgreSQL (Neon in production)
─────────────────────────────────────────────────────────────
integration        src/lib/workspace/kept.ts  →  kept.bpulse.dev
```

`src/lib/platform/` is the only place that knows the client access rule. Pages
import from it; they never assemble their own access SQL.

| Module | Responsibility |
|---|---|
| `access.ts` | The one access rule, and the queries that apply it |
| `queries.ts` | Client read models |
| `admin-queries.ts` | Studio read models |
| `admin-actions.ts` | Studio write actions |
| `client-actions.ts` | Client write actions (delivery decisions, read state, visit) |
| `notify.ts` | Notification records and best-effort email |
| `storage.ts` | Private document storage |

---

## 2. The access rule

A client may read an engagement only when all three hold:

1. the client has an **active** membership in the engagement's organization,
2. the client has an explicit **participant** row on the engagement, and
3. the engagement is **published**.

All three are `INNER JOIN` conditions in the same query that selects the row:

```ts
.from(engagements)
.innerJoin(clientMemberships, and(
  eq(clientMemberships.organizationId, engagements.organizationId),
  eq(clientMemberships.clientId, clientId),
  eq(clientMemberships.status, "active"),
))
.innerJoin(engagementParticipants, and(
  eq(engagementParticipants.engagementId, engagements.id),
  eq(engagementParticipants.clientId, clientId),
))
.where(and(eq(engagements.id, engagementId), eq(engagements.visibility, "published")))
```

There is no "fetch then filter" path. A page that needs a child collection calls
`accessibleEngagement` first and returns 404 when it is null, so the child query
only ever runs for an authorized project.

Membership is never granted by email domain. `addParticipant` is the only write
path, it requires a studio session, and it records an audit event.

---

## 3. Domain model

| Entity | Table | Notes |
|---|---|---|
| Organization | `client_organizations` | A customer company |
| Membership | `client_memberships` | `owner`/`member`, `invited`/`active`/`revoked` |
| Engagement | `engagements` | The client-facing project; `kept_project_ref` is studio-side |
| Participant | `engagement_participants` | The explicit per-project grant |
| Request link | `engagement_requests` | One enquiry → at most one engagement |
| Engineer | `engagement_engineers` | The people the client sees |
| Milestone | `milestones` | `is_estimate` distinguishes estimate from commitment |
| Update | `project_updates` | Draft → review → published → corrected → withdrawn |
| Deliverable | `deliverables` | Mirrors the current version's state |
| Version | `deliverable_versions` | The unit a client decides on |
| Review | `deliverable_reviews` | References the exact version |
| Document | `project_documents` | Metadata only; bytes in private storage |
| Decision | `decision_records` | Draft or published |
| Article | `knowledge_articles` | `internal_note` is never selected for a client |
| Handover | `handover_items` | Credential **reference**, never a secret |
| Notification | `client_notifications` | The in-app record; `delivery` tracks the email |
| Preference | `notification_preferences` | Suppresses email, not the record |

### 3.1 What is deliberately not modelled

- **Payments and legal acceptance.** No business rule defines them.
- **A second message store.** `conversation_messages` remains the only one.
- **Kept's delivery data.** It stays in Kept and arrives through the integration
  contract; bpulse holds only the approved projection.

---

## 4. Request lifecycle

### 4.1 Reading a project

```
page → currentClient()            session cookie → workspace_clients row
     → accessibleEngagement()     the three-way join
     → notFound() if null
     → getProjectX()              child query scoped by engagement id
```

### 4.2 Approving a delivery

```
DeliveryDecision → decideDeliverable()        server action
                 → currentClient()
                 → getClientDeliverableVersion()   access check
                 → decideForClient()
                      → SELECT … FOR UPDATE on the version
                      → latest version check
                      → UPDATE version, deliverable
                      → INSERT review
                 → revalidatePath
```

The row lock and the latest-version check together prevent two tabs, or a client
and a studio member, from deciding the same version twice, and prevent an
approval of superseded work.

### 4.3 Publishing an update

`saveUpdate` writes a draft or a review row. `publishUpdate` is a separate
action: it sets `published`/`corrected`, bumps the version when republishing, and
calls `notifyEngagement`. A draft can never reach a client because every client
query filters on `status`.

---

## 5. Integration seam

Kept remains the source of delivery truth. bpulse holds:

- `engagements.kept_project_ref` — the opaque link, studio-side only.
- `client_project_view` — the approved status projection (migration 0010).
- `client_sync_queue` — durable synchronization work with bounded backoff.

The platform features in this mission (updates, milestones, deliverables,
documents, decisions, handbook, handover) are authored in bpulse by the studio.
A future Kept-originated update can arrive through the same contract using
`project_updates.kept_update_ref`, which is unique per engagement, so a retry
cannot duplicate an update.

---

## 6. Failure isolation

| Failure | Behaviour |
|---|---|
| Email provider down | The in-app notification row is written; `delivery = 'failed'`. The action that produced it is unaffected. |
| Storage unavailable | Upload fails with a useful error; no row is written. |
| Kept unavailable | The client reads the last confirmed projection; the sync desk shows the queue. |
| Database unavailable | The page throws to the workspace error boundary; no partial data is rendered. |

---

## 7. Why the client portal is not inside Kept

`PLATFORM_ARCHITECTURE.md` §2.1 sets out the schema-level reasons: Kept's
`people` is a staff member in exactly one organization, email is globally
unique, and every RLS policy is organization-wide. Adding a client principal
would rewrite Kept's authorization core.

The platform layer here keeps client identity and the client surface in bpulse,
where they already live, and leaves Kept's delivery model untouched.
