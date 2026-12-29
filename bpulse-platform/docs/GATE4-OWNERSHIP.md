# Gate 4 ownership

This is the cutover ownership record. It names one writer for each class of
record so the legacy application, the platform, Kept and Relay cannot become
competing sources of truth.

Until cutover is approved, the **legacy Next.js application remains the
authoritative writer** for customer-facing operational data. The platform
may be rehearsed against isolated copies. After cutover, the platform is
the only writer for the records listed as platform-owned below. Legacy
tables become a read-only archive and are then retired. Kept and Relay stay
separate products joined by HTTP. They never share a table with either
database.

## Rule

One authoritative writer at a time. A projection, cache or HTTP read is not
ownership. An outage of Kept or Relay must not invent a replacement owner:
the platform keeps the last approved projection and marks it stale.

## Identity

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Customer sign-in identity | Legacy `workspace_clients` | Platform `users` + `identities` | `workspace_clients.id` is preserved as `users.id`. Email becomes one verified identity when the legacy row has `verified_at`. |
| Staff studio identity | Legacy staff session / allowlist | Platform staff sessions + `STAFF_ALLOWLIST` | Staff are platform users with a studio membership. |
| Sessions | Legacy `workspace_sessions` | Platform `sessions` | **Not migrated.** Old digests cannot be validated under the new signing scheme. Users sign in again. |
| Single-use links | Legacy `workspace_links`, `studio_link_uses` | Platform `credentials` | **Not migrated.** Tokens are secrets with unknown provenance. Only an audit fact may be kept. |
| Passwordless credentials | Legacy link digests | Platform `credentials` | Platform owns issuance, consumption and expiry after cutover. |

Kept does not own customer identity. Relay does not own customer identity.

## Organizations and membership

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Customer organization | Legacy `client_organizations` | Platform `organizations` | Organization ids are preserved. |
| Membership and role | Legacy `client_memberships` | Platform `organization_memberships` | Legacy `owner`/`member` map to platform `owner`/`client`. `invited` rows are not access and are not activated by migration. `revoked` stays revoked. |
| Studio organization | Implicit in the legacy app | Platform organization `breakthrough-pulse` | Engineers and staff belong here. Customer organizations stay separate tenants. |

The platform is the only system that grants or revokes customer membership
after cutover. An email domain never grants access.

## Projects and access

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Client-facing project | Legacy `engagements` | Platform `projects` | Engagement ids are preserved. Stage vocabulary is mapped (`completed` → `launched`, `archived` → `closed`). |
| Explicit project grant | Legacy `engagement_participants` | Platform `project_participants` | Access still requires active membership **and** an unrevoked participant row **and** `visibility = 'published'`. An internal engagement maps every participant to `visibility = 'internal'`. |
| Enquiry ↔ project link | Legacy `engagement_requests` | Platform `projects.enquiry_id` | One enquiry attaches to at most one project. |
| Kept project reference | Legacy `engagements.kept_project_ref` | Platform `integration_bindings` (`provider = 'kept'`) | Studio-side only. Never selected for a client. Kept remains the owner of the Kept project itself. |

The mapping document's earlier note that `client_project_view` becomes
`project_participants` is superseded: `engagement_participants` is the
grant, and `client_project_view` is only a Kept projection.

## Engineers and staffing

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Client-visible assignment | Legacy `engagement_engineers` (name, slug, responsibility) | Platform `staff_assignments` + studio `users` | Legacy rows have no user id. Migration creates a studio user keyed by slug or name. The client still sees a name and responsibility, never a Kept employee record. |
| Internal execution staffing | Kept | Kept | Task assignment, capacity and internal notes stay in Kept. |
| Approved public representative | Kept, projected through `client_project_view.representative` | Platform `integration_bindings.metadata` | Only an approved slug crosses the seam. A missing Kept response does not delete the last slug. |

The platform owns the **client-visible team list**. Kept owns **who is
actually doing the work**. Those are different records.

## Enquiries

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Enquiry intake | Legacy `submissions` | Platform `enquiries` | Ids and references are preserved. Attribution columns (`landing_path`, `referrer_host`, `campaign`) carry over exactly. |
| Workspace consent | Implicit / form flag; no durable evidence table | Platform `consent_records` | **No record is fabricated.** A verified legacy identity is recorded as verified. It is not retroactively marked as having accepted the current terms. |
| Pending registration | None | Platform `pending_registrations` | New consented, unverified accounts only. Already-verified legacy users do not get one. |

After cutover the public form writes to the platform. The legacy
`submissions` table is not written again.

## Delivery updates, milestones, approvals

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Milestones and delays | Legacy `milestones` | Platform `milestones` + `milestone_delays` | Status vocabulary is mapped. |
| Published progress | Legacy `project_updates` | Platform `project_updates` | Drafts and withdrawn rows stay staff-only (`client_visible = false` or unpublished). |
| Deliverables and versions | Legacy `deliverables`, `deliverable_versions` | Platform tables of the same names | Approval remains version-specific. |
| Approval history | Legacy `deliverable_reviews` | Platform `deliverable_reviews` | Historical decisions are preserved. They are not re-decided. |
| Decisions | Legacy `decision_records` | Platform `decisions` | Published decisions only become the client-visible record. |
| Knowledge | Legacy `knowledge_articles` | Platform `knowledge_articles` | Internal notes never migrate onto a client-visible column. |
| Handover | Legacy `handover_items` | Platform `handover_items` | Credential-looking text is refused. `credential_ref` stays a pointer, never a secret. |

`MIGRATION-MAPPING.md` reserved these for Gate 3. Gate 3 is now in the
platform schema, so Gate 4 rehearsal maps them. Kept may still originate
internal work; the studio publishes the client-visible copy. The published
copy on the platform is what the customer reads.

## Documents

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Document metadata | Legacy `project_documents` | Platform `documents` + `document_versions` | Ids are preserved. Category vocabulary is mapped. |
| File bytes | Legacy private directory / object key | Platform object storage | Keys are re-pointed (`legacy/` prefix in rehearsal). The old local path is not assumed to exist. |
| Scan verdict | Legacy `available` / `quarantined` / `revoked` | Platform `scan_status` + publish status | A migrated file is **not** treated as clean without a new scan. Download stays closed until `scan_status = 'clean'`. |

The platform owns document authorization after cutover. Storage vendor is
an operations choice; it does not create a second metadata owner.

## Commercial leads

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Enquiry commercial outcome | Legacy `submissions.outcome`, `value_usd` | Platform `enquiries.status` | Won/lost maps onto enquiry status. Currency amounts have no platform column yet. |
| Internal lead desk | Legacy `submission_lead` (owner, qualification, next action, proposal, internal notes) | **No platform table** | These fields stay in the legacy archive, read-only, until a platform lead desk exists. They are not copied into messages, Kept or Relay. |
| Contract, invoice, payment | External (never in this database as a billing system of record) | External | A proposal or a message is not commercial approval. |

Until a lead-desk schema exists, the platform owns the **enquiry**, and the
legacy archive owns the **historical internal lead notes**. That is an
honest split, not two live writers.

## Client communication

| Record | Before cutover | After cutover | Notes |
| --- | --- | --- | --- |
| Conversation | Legacy `client_conversations` (one per submission) | Platform `conversations` | Conversation id equals the submission id so the thread stays addressable. |
| Messages | Legacy `conversation_messages` | Platform `messages` | Message ids are preserved. Historical `operation_id` is null. |
| Drafts | Legacy `workspace_message_drafts` | Platform `message_drafts` | **Not migrated.** |
| Read state | Legacy `read_at` on messages | Platform `read_cursors` | **Not migrated.** Unread starts empty. |
| In-app notices | Legacy `client_notifications` | Platform `notifications` | Only notices the user can still resolve. |
| Email ledger | Legacy `transactional_mail` | Platform `email_deliveries` | Status carries over. Nothing is re-sent. |

The platform is the only writer of customer messages after cutover. Kept
must not become a second inbox.

## What Kept keeps

- Internal projects, tasks, evidence and employee records.
- The signed enquiry projection: status + approved representative slug.
- Binding of a Kept client/project to a platform enquiry, inside Kept.

The platform stores only `integration_bindings` and the last approved
projection. It never writes Kept execution state.

HTTP contract (legacy, reused): `POST /api/integrations/v1/enquiries`,
HMAC-SHA256 over `method\npath\nkey\ntimestamp\nbody`, headers
`x-integration`, `x-timestamp`, `x-signature`. Envelope:
`{ subjectId, enquiries: [{ id, status, representative }] }`. At most 20
ids. 401/409 are refusals; other failures are outages. Implementation:
`src/lib/workspace/kept.ts` and
`bpulse-platform/services/platform/internal/integrations/kept`.

## What Relay keeps

- Acquisition intelligence: campaign performance, public attribution
  analysis, marketing workspaces.

The platform keeps the **enquiry's own attribution columns**. It does not
send Relay a client email, message, document, session or internal id.

There is **no production Relay HTTP client** in the legacy `src` tree or
in the platform. `integration_bindings.provider` may be `'relay'`, but no
live contract is defined. The Gate 4 adapter in
`internal/integrations/relay` talks only to a loopback stub and refuses
`relay.bpulse.dev` until a signed contract exists.

## What the platform owns after cutover

- Identity, sessions, credentials, consent evidence (new captures only).
- Organizations, memberships, project grants.
- Client-visible projects, milestones, published updates, deliverables,
  approvals, decisions, knowledge, handover, documents metadata.
- Enquiries and customer conversations.
- In-app notifications and the email delivery ledger.
- Integration bindings and last-known Kept projections.

## What the platform does not own

- Kept execution.
- Relay acquisition intelligence.
- Marketing site content and SEO routes.
- Legacy session tokens, drafts, fabricated consent, commercial invoices.
- Historical `submission_lead` notes until a platform lead desk exists.

## Competing sources that are forbidden

1. Writing the same enquiry to both `submissions` and `enquiries`.
2. Letting a client page call Kept on render. The workspace reads the
   platform projection only.
3. Treating `client_project_view` or `integration_bindings` as the project
   record.
4. Copying Kept tasks or Relay contacts into platform tables.
5. Running legacy and platform sign-in in parallel after cutover.
6. Making a withdrawn or internal record client-visible because a
   projection was stale.
