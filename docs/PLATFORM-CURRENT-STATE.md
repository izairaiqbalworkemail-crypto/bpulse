# PLATFORM CURRENT STATE

**Mission:** 005 — the client platform
**Date:** 28 December 2026
**Verified against:** `main` at the commit that follows this document, an isolated
PostgreSQL 17 cluster, and a Chromium browser session.

This document states what exists, what was measured, and what is still missing.
Nothing here is a projection.

---

## 1. What the platform is now

bpulse is two surfaces over one database.

| Surface | Who uses it | Route |
|---|---|---|
| Public site | Prospects and search engines | `/`, `/check`, `/work`, `/team`, `/contact` |
| Client portal | A paying customer | `/workspace` |
| Operations desk | The studio | `/admin` |

The client portal is no longer a list of requests. It is a **workroom**: one
project with its stage, roadmap, updates, deliveries, documents, decisions,
handbook and handover, plus the conversation attached to the request that opened
it.

The operations desk is no longer one page with `?view=` tabs. It is a grouped
application with project-scoped tabs.

---

## 2. Client portal

### 2.1 Routes

| Route | What it shows |
|---|---|
| `/workspace` | Masthead, the one thing that needs the client, a stage rail, the activity since the last visit, the project index |
| `/workspace/projects` | Every project the client may read |
| `/workspace/projects/[id]` | Overview: latest updates, deliveries, at-a-glance facts, team, milestones |
| `/workspace/projects/[id]/updates` | The published update timeline |
| `/workspace/projects/[id]/roadmap` | Milestones with estimate/commitment marked |
| `/workspace/projects/[id]/deliverables` | Versions, the client's decision, previous versions |
| `/workspace/projects/[id]/documents` | Files cleared for the client, authorised download |
| `/workspace/projects/[id]/decisions` | Published decision records |
| `/workspace/projects/[id]/handbook` | Published knowledge articles, searchable |
| `/workspace/projects/[id]/handover` | The handover checklist |
| `/workspace/notifications` | The notification centre |
| `/workspace/requests` | The original request list, preserved |
| `/workspace/requests/[id]` | The conversation, preserved |

### 2.2 What the client can do

| Action | Where | Enforcement |
|---|---|---|
| Read a project | Workroom | Active membership **and** participant row **and** published |
| Read an update | Updates | `status IN ('published','corrected')` in SQL |
| Read a document | Documents | `status = 'available'` and project access |
| Approve a delivery version | Deliverables | Version must be the latest; row locked; audited |
| Request changes | Deliverables | A note of at least 10 characters is required |
| Ask a question | Request conversation | Existing conversation, no second message store |
| Mark notifications read | Notifications | Only the client's own rows |

### 2.3 What the client never sees

| Data | Why |
|---|---|
| `submission_lead` | Studio-side commercial record |
| `project_updates` in draft, review or withdrawn | Only published content is selected |
| `knowledge_articles.internal_note` | Never selected |
| `engagements.kept_project_ref` | Never selected |
| `project_documents` in quarantine or revoked | Never selected |
| Another client's project | The access rule is in the SQL |

---

## 3. Operations desk

### 3.1 Navigation

Four groups, so no list of twenty equal items:

| Group | Items |
|---|---|
| Work | Overview, Inbox, Conversations, Follow-ups, Pipeline |
| Delivery | Clients, Projects, Updates, Deliverables, Reports |
| Growth | Analytics, Candidates, Jobs |
| System | Synchronization |

Project-scoped work lives in tabs inside `/admin/projects/[id]`: Overview,
Updates, Milestones, Deliverables, Documents, Decisions, Handbook, Handover,
People.

### 3.2 Write workflows

| Workflow | Route | Effect |
|---|---|---|
| Create a project from an enquiry | `/admin/clients` | Organization reused, client becomes owner, request linked, lead qualified |
| Invite a stakeholder | Project → People | Explicit membership; never a domain match |
| Assign engineers | Project → People | The names the client sees |
| Write an update | Project → Updates | Draft or review; never client-visible |
| Publish an update | Project → Updates | Separate action; notifies every participant |
| Withdraw an update | Project → Updates | Removed from the client view |
| Add a milestone | Project → Milestones | Estimate or commitment |
| Create a deliverable | Project → Deliverables | Draft |
| Submit a version | Project → Deliverables | Notifies the client it is ready |
| Upload a document | Project → Documents | Private storage, `quarantined` |
| Clear a document | Project → Documents | `available`; the client may download |
| Record a decision | Project → Decisions | Draft or published |
| Write an article | Project → Handbook | Draft or published; internal note stays private |
| Add a handover item | Project → Handover | Area, owner, status, credential reference |

Every write requires a studio session, validates its input, and appends an audit
event.

---

## 4. Data model

Seventeen new tables and one new column, in four additive migrations.

| Migration | Tables |
|---|---|
| `0014_client_engagements` | `client_organizations`, `client_memberships`, `engagements`, `engagement_participants`, `engagement_requests` |
| `0015_client_delivery` | `milestones`, `project_updates`, `deliverables`, `deliverable_versions`, `deliverable_reviews` |
| `0016_client_knowledge` | `project_documents`, `decision_records`, `knowledge_articles`, `handover_items`, `client_notifications`, `notification_preferences` |
| `0017_engagement_engineers` | `engagement_engineers`, and `workspace_clients.last_seen_at` |

No existing table was dropped, renamed or rewritten. Migrations 0000–0013 are
unchanged.

---

## 5. Verification

| Check | Result |
|---|---|
| `pnpm typecheck` | clean |
| `pnpm lint` | clean |
| `pnpm build` | OK |
| Unit tests | 350 passed, 63 skipped (413 registered) |
| Integration enabled | **413 passed, 0 skipped** |
| Browser, Chromium | **17 passed** |
| Widths exercised | 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920 |
| Console errors on any client page | none |
| Horizontal overflow on any page | none |
| Screenshots | 113 in `docs/screenshots/mission-005/` |

New automated coverage in this mission:

| File | Assertions |
|---|---|
| `src/lib/platform/access.integration.test.ts` | 10 — the access rule, each condition broken in turn |
| `src/lib/platform/decide.integration.test.ts` | 6 — exact-version approval, superseded refusal, concurrency |
| `src/lib/platform/notify.integration.test.ts` | 4 — record survives a mail failure, preference suppression, essential kinds |
| `src/lib/platform/storage.test.ts` | 6 — key safety, extension policy, round trip |

---

## 6. Known limitations

| Limitation | State |
|---|---|
| Outbound email | **Blocked.** The Resend domain is unverified, so no email leaves the system. The in-app record is always written and its delivery state is recorded. |
| Private object storage | Local disk only. Production object storage needs a bucket and credentials that do not exist here. See `PLATFORM-RELEASE.md`. |
| Malware scanning | Not available. Uploads default to `quarantined` and a studio member must clear them. |
| Production deployment | Not performed by this mission. See `PLATFORM-RELEASE.md`. |
| `notFound()` status | In the development server a `notFound()` inside a streamed layout returns the not-found UI with status 200. No data is exposed. The production build sets 404. |
| Real-time delivery | Polling and refresh, not websockets. No permanent infrastructure was added. |

---

## 7. What was deliberately not built

- Payment processing or legal acceptance. No business rule defines them.
- A second message store. The existing `conversation_messages` is the only one.
- Websockets or a real-time service. The deployment has none.
- Invented completion percentages. Progress is counted from milestones.
- Fake activity, fake customers, fake statistics.
