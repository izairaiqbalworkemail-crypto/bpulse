# What is not done

## Current assessment · P002 · 30 December 2026

Use [P002](P002.md#remaining-production-blockers) for the current release decision and [product parity](P002.md#product-parity-against-legacy) for outstanding feature work. Local evidence covers Product Rooms, delivery, decisions, briefs, handbook, access, messaging and preferences. No authorization for production cutover. Real staging, mailbox delivery, scanner and object storage certification, matched legacy benchmarks, remaining communication and update links, accessibility and customer snapshot reconciliation are open.

## Historical baseline before P002

The following sections describe earlier gates and are retained for traceability.

## Gates 0–1: complete

- Repository and database audit: done (`../docs/MISSION-010.md`, `MIGRATION-MAPPING.md`).
- Architecture decisions: done (`docs/adr`).
- Standalone monorepo: done.
- Go API: done.
- PostgreSQL with RLS: done.
- Authentication: done.
- Consent-aware intake: done.
- Invitation workflow: done.

## Gate 2 slice: complete for messaging and email

- Two-way messaging with durable persistence: done.
- Real-time activity over SSE: done.
- Durable email notifications with retry and dead-letter: done.
- Delivery ledger: done.

## Experience layer: complete

The platform now has one design system and two coherent applications built on
it. Nothing here invents a backend capability; where a screen needed a record
that did not exist, the record was added or the screen was left honest.

| Surface | State |
| --- | --- |
| Design tokens, component library, application shell | done (`packages/design-tokens`, `packages/ui`) |
| Client Today | done, from real counts, milestones, updates and notices |
| Client Inbox | done: split pane, search, unread filter, drafts, send states |
| Client Projects and project detail | done: roadmap, updates, team, record |
| Client Knowledge | done: categories, search, reading layout |
| Client Account | done: profile, sessions with revoke, notices |
| Studio Overview | done: attention metrics, active work, enquiries |
| Studio Inbox | done, scoped to the selected organization |
| Studio Clients | done: contacts, invitations |
| Studio Projects | done: list, create from enquiry, detail, publish update, grant access |
| Studio Delivery | done: platform counters, organization ledger |
| Studio Operations | done: intake, pipeline, invitations |

### Backend added for the experience layer

These are additive. No existing table, query or policy was widened.

- `0014_workspace_activity.sql` — `users.last_seen_at`, so "what changed since
  your last visit" answers from a recorded time rather than a guess.
- `0015_knowledge.sql` — `knowledge_categories` and `knowledge_articles`, with
  row-level security. A client sees published rows for their own organization.
- `0016_project_members.sql` — `bp_project_members(uuid)`, a `SECURITY DEFINER`
  directory that resolves participant names and fails closed unless the caller
  is staff or a published participant on that project.
- `internal/knowledge` — read-only service and two endpoints.
- `handleOverview` now returns active projects, the previous visit time, the
  next milestones, recent updates and the unread thread count.
- `ListConversations` now returns the last message, its author and the project
  name, so a list row is a real preview.
- `/auth/session` returns the caller's name and verified email.
- `/admin/organizations` lists customer organizations for the studio switcher.

### Bugs found and fixed while building this

- `resolveOrg` built its actor without the staff flag, so every `?org=` request
  from a staff session failed row-level security and silently returned nothing.
- The project member directory resolved only the caller's own name; every other
  participant rendered as an empty avatar.
- The studio inbox listed conversations but could not open them, because the
  messaging calls did not name the organization.

## Gate 3: complete

Delivery, documents, handover, knowledge authoring, the project journal and
the review queue are implemented. The heading that said documents and
handover had not started was left over from the middle of Gate 3.

Done (migration `0017_delivery_decisions.sql`, `internal/delivery`, panels in
both applications, integration tests in `delivery_test.go`):

- Deliverables with immutable submitted versions.
- Version-specific client review: approve or request changes with a note.
  Approval is transactional, idempotent (a unique partial index allows at most
  one approval per version), and refuses a stale version with a 409.
- Only a published, unrevoked `owner`/`stakeholder` participant can review;
  an engineer participant gets 403, an outsider sees nothing (RLS).
- Superseded versions and their feedback are kept and shown as history.
- A permanent, client-visible decision record: decision, reason, alternatives,
  implications, decided-by, date.
- Studio panels: create deliverable (with milestone link), submit new version
  (previous feedback quoted in the dialog), record decision.

Completed later the same mission (migration `0018`, `internal/storage`,
`internal/documents`, `internal/handover`, `internal/notify`, tests in
`gate3_test.go`):

- Documents: private storage abstraction (`storage.Store`) with a local
  adapter, multipart upload with browser progress, versions, categories,
  authorized streaming downloads (never a public URL), explicit publication,
  withdrawal, and a scan gate: a version downloads for nobody until its
  verdict is `clean`. Scanning runs as a durable job; ClamAV over INSTREAM
  when `CLAMD_ADDR` is set, the EICAR check in development. Quarantine and
  re-scan are first-class; the quarantine path is integration-tested with a
  real EICAR upload.
- Handover: per-area items, a derived completion indicator (done over
  applicable), a credential detector that refuses secret-looking detail
  text, client confirmation (stakeholder-only, refused while any applicable
  item is open, idempotent), and a closed record after confirmation.
- Knowledge authoring: studio editor with drafts, publication, withdrawal,
  per-publish revisions, project linkage, client-view preview, categories.
- Delivery notifications: deliverable submissions and verdicts, document
  publication, journal publication and handover confirmation write in-app
  notifications and outbox events in the business transaction; the relay
  routes by event type; a generic worker job emails each notification with
  recipient re-authorization at send time and idempotent delivery records.
- Studio Delivery is a cross-project review queue (needs attention /
  awaiting client / changes requested / approved, overdue flagged at 5
  days), with the email ledger kept beneath it.
- Project Journal: structured entries (why, problem, what you can test,
  technical terms, limitations, next action, milestone and deliverable
  links), grouped by week in the client workroom; the Today spotlight
  deep-links to the exact project awaiting review.
- Command palette (⌘K) in both applications, navigation-only, built from
  the caller's own authorized destinations.

## Mission 013: implemented locally, not cut over

Record: `../../docs/MISSION-013.md`.

- Workspace SSE now carries delivery, document, milestone, journal, handover,
  notification, membership and project-status hints. Clients re-fetch
  authorized content. Reconnect uses `Last-Event-ID`.
- Clients can upload. Files stay private until a clean scan and explicit
  publication. A conversation participant can open a clean attachment.
  Someone on the project who is not in the conversation cannot. Uploads can
  be cancelled, and earlier clean versions are listed.
- `storage.Store` has a local adapter and an S3 adapter. Mission 013 unit-tested
  the adapter against a local stub. Mission 014 later exercised it against MinIO
  on an isolated API. The live development API still uses disk.
- Notification preferences separate essential security mail from optional
  project mail, including `milestone.updated` and `message.created`.
- Rate limiting uses `bp_rate_limit_allow` outside the test environment for
  sign-in, enquiries, messages and uploads.
- Logs carry request ids. OpenTelemetry hooks exist and export only when
  `OTEL_TRACES_EXPORTER=stdout`.
- `/healthz`, `/readyz` and `/opsz` report database, worker heartbeat and
  queue depth. In production, `/opsz` requires a staff session. Local
  development still allows the review curl.
- Gate 4 ownership is in `GATE4-OWNERSHIP.md`. The isolated rehearsal passed
  on synthetic fixtures through migration 23. See `MIGRATION-REHEARSAL.md`.

## Gate 4: rehearsed locally, not connected to production

Kept and Relay adapters exist against loopback stubs. Live Kept and Relay
were not called. Penetration testing of a hosted deployment has not been
done. Load at 10/100/500 was measured locally and is recorded in
`BENCHMARK-MISSION-013.md`. Production readiness is not claimed.

## Gate 5: not started

Production cutover, hosted customer validation, hosted monitoring, and a
production rollback rehearsal.

## Specific gaps worth naming

| Gap | Consequence today |
| --- | --- |
| No read receipts | The read cursor is per user and row-level security hides other people's cursors. Showing "seen" would expose when one person read a message. That is a privacy decision, not an implementation one, so the message stream shows Sent, Sending and Failed instead. |
| No sqlc | Compile-time column safety is replaced by integration tests. See ADR-0006. |
| No TanStack Query | Data fetching is a small hook; live updates re-fetch rather than patching a normalized cache. |
| Production scanner supervision | ClamAV 1.5.5 ran locally for Mission 014 and failed closed when stopped. The deployed environment still needs a supervised daemon and current signatures. |
| Production object storage | MinIO certified the S3 adapter locally. The live development API still uses disk. Production refuses `STORAGE_BACKEND=local` and still needs real credentials. |
| Original concurrency targets unmet | Direct API warm-read p95 on 29 December 2026 met 50 ms at 10 users for ordinary reads other than message history at 52.4 ms. At 100 users the dashboard p95 was 154 ms. See `BENCHMARK-MISSION-014.md`. |
| Sessions do not slide | Activity updates `last_seen_at`. Expiry stays at the original deadline. |
| No public platform enquiry page | The platform accepts `POST /api/v1/enquiries`. The public marketing form remains the legacy `/start` route until cutover. |
| No dedicated invitation page | Invitation acceptance is the single-use token. The studio can send the invitation; the client journey uses the token step. |
| No reply-by-email | Replies go to the portal or a monitored inbox. |
| No commercial ledger | No invoice, balance or payment surface. Nothing is invented. |
| No AI companion | Not required for core operations, and no model spend was approved. |
| Accessibility scanned, not screen-reader-tested | Mission 014 recaptured the 32-file baseline and reran Chromium, Firefox and WebKit, including forced colors. Human VoiceOver, NVDA and real Safari checks are still outstanding. See `A11Y-MISSION-014.md`. |
| No i18n | English only. |
| No soft delete on messages | Withdrawal is a status, not a delete. History is preserved. |
| Multi-replica runtime not stood up | Shared rate limiting and `LISTEN/NOTIFY` are built for more than one API process. This machine ran one API process. |
| Kept and Relay not activated against production | The API and worker can call Kept when credentials exist. The running local processes keep both integrations disabled. Live Kept was not contacted. Relay production stays closed until contract v1 is agreed. |
| Kept revision is not on the wire | The Kept contract returns status and representative only. The syncer cannot reject a stale revision. An outage keeps the last projection. |

## Honest status statement

This is a working local platform with real authorization, real tenancy, real
durability and real tests. Mission 014 measured it. It is **not** ready to
serve real customers at the 50 ms ordinary-read target above about 10
concurrent users on this host, and it is **not** a replacement for the
legacy application yet. The legacy application remains live, authoritative
and untouched. Nothing in this file is staging verified or production verified.
