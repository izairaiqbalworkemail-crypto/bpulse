# Product Room migration ledger · 30 December 2026

The legacy Next.js application is the sole production writer. This ledger describes synthetic data on an isolated PostgreSQL 17 cluster. The executable [mapper](../scripts/rehearsal/map.sql), [assertions](../scripts/rehearsal/verify.sql) and [rehearsal log](evidence/p002/rehearsal.txt) establish the tested scope. Migration of customer data still requires a separately authorized snapshot and cutover plan.

## Platform schema

Keep the 22 Drizzle files and 30 Go migrations on separate ledgers. Never infer order across the two sets from their numeric prefixes. Platform 0001–0023 form the Mission 014 baseline.

| File | New state | Treatment of existing rows |
|---|---|---|
| 0024_product_access | Studio grants, project reader, member directory, notification scope | Review staff grants by organization. Never grant by email suffix. Audit unresolved notification resources. |
| 0025_roadmap | Milestone objective, commitment, owner, dependencies, evidence and revision history | Retain estimates and delay facts. Start new history from known state. |
| 0026_pending_project_access | Invitation assignments | No active access before verified acceptance. Reissue valid pending invites separately. |
| 0027_decision_history | Decision lifecycle, ownership and transitions | Legacy published records remain historical records. No fabricated approvals. |
| 0028_review_evidence | Immutable submission content, reviewed file version and location | Preserve historical version IDs. Reconcile each evidence object before linking. |
| 0029_project_briefs | Private drafts and shared assessment briefs | No synthetic submissions or marketing consent. |
| 0030_handbook_context | Technical material, review dates, project links and source messages | Preserve missing metadata. Never infer a link from text alone. |

## Legacy parity and import coverage

| Source | Platform and rehearsal coverage | Outstanding review before customer import |
|---|---|---|
| workspace_clients | users and identities retain IDs and verification timestamps | Reconcile duplicate addresses and staff identities. Sessions and one-time credentials expire outside the import. |
| client_organizations, client_memberships | Customer organizations, active and revoked memberships plus synthetic Studio organization | Invited users receive no grant. Synthetic engineer accounts are fixture-only. Obtain a signed-off staff roster. |
| submissions, engagement_requests | Enquiries, request reference, attribution, organization and project joins | Retain originals and consent evidence separately. Leave absent consent absent. |
| engagements, engagement_participants, engagement_engineers | Projects, visibility-scoped participation and staff assignments | Reconcile hidden projects, many-to-many matches, unverified contacts and roles against the real directory. |
| client_project_view, kept_project_ref | Kept binding metadata | No live writes or historical execution evidence import. |
| milestones | Milestones, targets, estimates and delays | Validate dependency graphs and missing owners. No reconstructed change history. |
| project_updates | Project journal, published and corrected visibility, unpublished drafts | Reconcile evidence and editorial corrections with source records. |
| deliverables, deliverable_versions, deliverable_reviews | IDs, version number, release notes, demo URL, guide and exact review-to-version relationship | Verify every historic decision, unsupported status, URL and screenshot. Check the latest approved version separately from the latest submission. |
| project_documents | Document metadata and versions retain checksums and rehearsal-prefixed keys with pending scans | Copy private objects separately, validate bytes and hashes, rescan and authorize publication. No real objects transferred. |
| decision_records | Published records, rationale, attributed name and timestamp | Keep unpublished decisions in legacy. Reconcile actual evidence, ownership and supersession. |
| knowledge_articles | Two project-scoped fixtures keep ID, status and content with one revision each. Categories scoped by organization. | Unscoped article excluded. Keep private notes, raw editor identities and prior revisions in the protected source. Resolve slug conflicts before import. |
| handover_items | Checklist area, label, owner, instructions and state. Transferred maps to done. | Exclude vault references, review free text and order, preserve original grouping externally. Receipt requires customer action. |
| client_conversations, conversation_messages | Submission threads, participant, UUIDs, author kind, content and dates | Reconcile duplicate legacy reply storage, long threads, attachments, internal records and membership ambiguity. No draft, saved-state or read-receipt inference. |
| client_notifications | One eligible historical notification in fixture | Resolve multi-organization users and reauthorize every deep link before importing. Never replay the outbox. |
| transactional_mail | No historical provider ledger import in this rehearsal | Retain immutable original mail history, reconcile provider events and import as history only. |

## Cutover prerequisites

Restore a sanitized snapshot separately, reconcile source and destination IDs, investigate every dropped or duplicated row, repeat permission tests as the application role, and sample historical approvals and files with their owners. Prove restore time and a rollback procedure for writes made during any transition. Until that review, preserve the complete legacy database and object store. The fixture mapper has no authority to replace either.
