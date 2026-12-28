# Data migration mapping

This is the map from the legacy Next.js schema (`src/lib/db/schema.ts`, 21
migrations) to the platform schema. It is a **plan**, not a migration that has
run. No production data has been touched.

## Identity

| Legacy | Platform | Notes |
| --- | --- | --- |
| `workspace_clients` | `users` + `identities` | `workspace_clients.id` becomes `users.id`; its email becomes one `identities` row with `verified_at` preserved when the legacy row proves verification |
| `workspace_sessions` | `sessions` | **Not migrated.** Old session tokens cannot be validated under the new signing scheme, and carrying them over would extend credentials whose provenance is unknown. Users sign in again. |
| `workspace_links` | `credentials` | **Not migrated.** Single-use and expired by design. |
| `studio_link_uses` | `credentials` + `audit_events` | Only the audit fact is worth keeping; the token is not. |

## Consent

| Legacy | Platform | Notes |
| --- | --- | --- |
| implicit workspace access from an enquiry | `consent_records` | **No record is fabricated.** A legacy enquiry that produced a verified workspace identity is a *verified user*, recorded as such. It is not retroactively marked as having consented to the current terms. |
| `submissions` | `enquiries` | `submissions.id` becomes `enquiries.id`. Reference, name, email, company, message, source, attribution columns and timestamps carry over. |
| (none) | `pending_registrations` | New. Legacy users who are already verified do not get one. |

## Tenancy

| Legacy | Platform | Notes |
| --- | --- | --- |
| implicit single organisation | `organizations` | One row created for Breakthrough Pulse. Every legacy engagement maps to it. |
| `client_memberships` | `organization_memberships` | Role mapping: client → `client`, engineer → `engineer`, admin → `admin`. Revoked rows keep `status = 'revoked'`. |
| `client_project_view` | `project_participants` | Only rows with a published visibility become `visibility = 'published'`. Internal rows become `'internal'` and are not client-visible. |

## Projects and delivery

| Legacy | Platform | Notes |
| --- | --- | --- |
| `engagements` | `projects` | `engagements.id` preserved. Stage and timezone carry over. |
| `engagement_participants` | `project_participants` | `engagement_id` → `project_id`. |
| `engagement_engineers` | `staff_assignments` | Responsibility text carries over. |
| `milestones` | `milestones` + `milestone_delays` | Status and target date carry over. Recovery reason and plan move to `milestone_delays`. |
| `project_updates` | reserved for Gate 3 | Not in this mission's schema yet. The legacy table remains authoritative until then. |
| `deliverables`, `deliverable_versions`, `deliverable_reviews` | reserved for Gate 3 | Same. |
| `project_documents` | reserved for Gate 3 | Object keys must be re-pointed at the new bucket; do not assume the old local paths exist. |
| `decision_records`, `knowledge_articles`, `handover_items` | reserved for Gate 3 | Same. |

## Communication

| Legacy | Platform | Notes |
| --- | --- | --- |
| `client_conversations` | `conversations` | Backfilled as `kind = 'project'` with the engagement's project, or `'direct'` when there is none. |
| `conversation_messages` | `messages` | Message `id` preserved (it is already a UUID). `author_kind` derived from the sender. `operation_id` is null for historical rows. |
| `client_replies` | `messages` | The compatibility view in the legacy schema makes this mechanical. |
| `workspace_message_drafts` | `message_drafts` | **Not migrated.** Drafts are ephemeral and expire in seven days; carrying stale drafts across is a privacy liability with no product value. |
| (none) | `read_cursors` | **Not migrated.** Unread state starts empty after cutover. This is honest: the platform cannot know what was read under a different model. |
| `client_notifications` | `notifications` | Carry over only rows the user can still resolve. A notification pointing at a withdrawn resource is dropped rather than shown as a broken link. |
| `transactional_mail` | `email_deliveries` | Carry over status and provider id for the ledger. Do not re-send anything. |

## What must not be migrated

- **Session tokens and credentials of any kind.** They are secrets with unknown
  provenance.
- **Drafts and read cursors.** Ephemeral by design.
- **Anything that would imply consent we cannot prove.**
- **Anything that would make a withdrawn or internal record client-visible.**

## Rehearsal requirements (Gate 4)

1. Restore a sanitised production snapshot into an isolated cluster.
2. Run the mapping as a set of `INSERT ... SELECT` statements, each in its own
   transaction, with a row-count assertion per table.
3. Assert foreign keys, then run the integration suite against the mapped data.
4. Re-run two representative historical workflows: an approved deliverable and a
   long conversation.
5. Verify no client can see an internal-only participant row.
6. Measure the mapping duration at production volume before choosing a cutover
   window.

## Cutover rule

One authoritative writer at a time. The legacy application stays read-only
during the mapping, then is stopped before the platform accepts writes. Rolling
back is not "deploy the old binary": new writes made after cutover would be
lost. The rollback plan must include reversing those writes or accepting their
loss explicitly, with owner approval.
