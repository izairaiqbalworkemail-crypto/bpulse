# P003 migration and recovery · 30 December 2026

The [PostgreSQL 17 rehearsal](evidence/p003/rehearsal.txt) for `0238cd3` used two isolated rehearsal databases with 22 legacy files and 33 platform migrations. It applied the same synthetic dataset twice. Checks cover identities, pending and revoked access, private updates, the original three messages, version-specific approval, document metadata, articles, handover and zero transferred sessions or consent grants. No customer snapshot or object copy was available.

| Measured phase | Elapsed ms |
| --- | ---: |
| Platform migrations | 231 |
| First mapping | 143 |
| Second mapping | 144 |
| Initial backup | 73 |
| Frozen backup after writes | 69 |
| Initial restore | 377 |
| Restore including later writes | 379 |

The mapper and restore timings include local process startup. Restore includes recreation of the platform rehearsal database. Verification queries are separate. These small data timings cannot set the cutover window.

After the initial backup the rehearsal wrote 1,000 new messages and renamed three projects. With writers stopped it took a second full backup before deleting rehearsal data. Restoring the first dump passed the original fixture assertions and lost all later changes. The second restore matched the frozen message and project row fingerprint and left consent empty. The runner now fails on any restore error. Reproduce with the isolated command in the P002 section below.

An additional [restored API check](evidence/p003/restored.txt) ran the candidate on 127.0.0.1 port 8321 as `bpulse_app`. Four temporary synthetic sessions exercised the assigned, revoked, other-tenant and invited identities. The assigned user read 1,003 distinct messages in 21 pages of up to 50, including both historical message bodies checked by the probe. The exact historical approval version and published document metadata survived. The API omitted the private object key and draft update and hid the internal project. The three negative cases received 404 for project and message reads and empty document and deliverable lists. The temporary sessions were removed afterward.

**Rollback remains open.** This demonstrated recovery to a newer platform backup with a write freeze. Returning to the legacy application after accepting writes still requires a tested reverse mapping, including files and provider side effects. The synthetic document checksums refer to fixtures without bytes. Never mark those files clean on import. The authorized snapshot, object versions, scan results, reconciliation and production-volume recovery measurements are outstanding. See the [staging runbook](P003-STAGING.md).

---

# P002 migration rehearsal · 30 December 2026

The isolated PostgreSQL 17 run passed with 22 legacy SQL files and 30 platform migrations. [Sanitized output](evidence/p002/rehearsal.txt) records counts from the first mapping, second mapping and restored dump. The test deliberately deletes only rehearsal records between dump and restore.

Use an isolated local cluster with a disposable migration role. The command drops and recreates bpulse_legacy_rehearsal and bpulse_platform_rehearsal.

```sh
PGHOST=127.0.0.1 PGPORT=56543 PGUSER=bpulse_migrator REHEARSAL_ISOLATED=1 node scripts/migration-rehearsal.mjs
```

The mapper passes the actual cluster port and role to dblink. This cluster contained zero protected platform databases before and after the run. The first rehearsal exposed an incorrect default-port connection, which was fixed before the successful runs.

| Synthetic fixture | Verified outcome |
|---|---|
| 4 clients plus synthetic engineers | 6 users and identities, 3 organizations, 5 memberships, 3 projects, 3 participants, 2 assignments |
| 2 enquiries and 1 conversation | 3 historical messages, internal note excluded |
| 2 milestones and 2 updates | Delay preserved, unpublished update private |
| 1 approval | Exact historical version ID and parent delivery ID retained |
| 2 documents | Metadata retained, no version pre-cleared as clean |
| 3 guides | 2 scoped articles and revisions, draft preserved, 1 global article held back |
| 1 transfer | 1 completed checklist item, no receipt generated |
| 1 source session | Zero imported sessions or new consent records |

This is synthetic evidence. Authorization on a restored customer snapshot, historical object contents, long threads, complete notification history and production-volume recovery time remain open. See the [mapping ledger](MIGRATION-MAPPING.md).

---

## Historical Mission 014 report · 29 December 2026


Isolated rehearsal of the legacy → platform mapping. No production snapshot
was used. No live Kept or Relay host was called. `bpulse_platform` and
`bpulse_platform_test` were not opened, migrated, truncated or restored.

Date: 29 December 2026. Host: Homebrew PostgreSQL 17 at `127.0.0.1:5432`.

## Commands

```bash
# From bpulse-platform/
go test ./services/platform/internal/integrations/kept ./services/platform/internal/integrations/relay -count=1
REHEARSAL_ISOLATED=1 PGPORT=56543 node scripts/migration-rehearsal.mjs
```

The rehearsal script:

1. Drops and recreates only `bpulse_legacy_rehearsal` and `bpulse_platform_rehearsal`.
2. Applies the 22 SQL files in `drizzle/` to the legacy rehearsal database.
   `src/lib/db` holds the ORM schema; the executable legacy migrations live in
   `drizzle/`. The legacy ledger is `rehearsal_legacy_migrations`.
3. Applies `database/migrations` to the platform rehearsal database through
   `cmd/migrate`. The platform ledger is `schema_migrations`.
4. Loads synthetic fixtures from `scripts/rehearsal/fixtures.sql`.
5. Maps with `scripts/rehearsal/map.sql` and asserts with `scripts/rehearsal/verify.sql`.
6. Re-runs the mapping and checks that counts did not change.
7. Dumps the platform rehearsal database, deletes messages/conversations/documents
   on that rehearsal database only, restores the dump, and re-runs the assertions.

## Result

**PASS.** The 29 December 2026 Mission 014 rerun printed `REHEARSAL OK` after applying all 23 platform migrations, including `0022_attachment_and_event_scope.sql` and `0023_visit_boundary_and_notice_prefs.sql`. Use PostgreSQL 17 `pg_dump`; the script prefers `/opt/homebrew/opt/postgresql@17/bin` when that directory exists.

| Check | Result |
| --- | --- |
| Reset only the two rehearsal databases | PASS |
| Legacy ledger isolated (22 drizzle files, no `schema_migrations`) | PASS |
| Platform ledger isolated (23 platform migrations) | PASS |
| Overlapping numeric ids stay on separate databases | PASS |
| Synthetic fixtures loaded | PASS |
| First mapping verified | PASS |
| Idempotent remap | PASS |
| Pre-destruction dump taken | PASS |
| Destructive attempt damaged rehearsal only | PASS |
| Rollback restored dump | PASS |
| Live `bpulse_platform` / `bpulse_platform_test` still present and unopened | PASS |

Adapter contract tests (loopback stub servers, no credentials, no production
hosts): **PASS**.

## Counts

### Legacy rehearsal (`bpulse_legacy_rehearsal`)

| Table | Count |
| --- | ---: |
| `workspace_clients` | 4 |
| `client_organizations` | 2 |
| `client_memberships` | 4 |
| `engagements` | 3 |
| `engagement_engineers` | 2 |
| `conversation_messages` | 3 |
| `deliverable_reviews` | 1 |
| `project_documents` | 2 |
| `submission_lead` | 1 |
| `workspace_sessions` | 1 (fixture only; not migrated) |
| `workspace_message_drafts` | 1 (fixture only; not migrated) |
| `rehearsal_legacy_migrations` | 22 |

### Platform rehearsal after mapping (`bpulse_platform_rehearsal`)

| Table | Count |
| --- | ---: |
| `users` | 6 (4 customers + 2 engineers) |
| `identities` | 6 |
| `organizations` | 3 (2 customers + studio) |
| `organization_memberships` | 5 (invited Dana omitted; Bob revoked kept) |
| `projects` | 3 |
| `project_participants` | 3 |
| `staff_assignments` | 2 |
| `enquiries` | 2 |
| `conversations` | 1 |
| `messages` | 3 |
| `deliverable_reviews` | 1 |
| `documents` | 2 |
| `document_versions` | 2 |
| `integration_bindings` (`kept`) | 3 |
| `consent_records` | 0 (none fabricated) |
| `sessions` | 0 |
| `credentials` | 0 |
| `schema_migrations` | 23 |

The second mapping produced the same platform counts. After the destructive
delete, `messages` was 0 on the rehearsal database. Restore brought every
asserted count back.

## What the assertions proved

- Identity ids and verified emails carried over; Dana stayed unverified.
- Organizations and memberships preserved tenant separation.
- Invited membership did not become access. Revoked membership stayed revoked.
- Internal project participants stayed `visibility = 'internal'`.
- Engineer responsibility text survived onto `staff_assignments`.
- Enquiry attribution (`/check`, `spring-rehearsal`) survived; `workspace_consent` stayed false.
- Historical message ids and bodies survived.
- Version-specific approval history survived.
- Document checksums and re-pointed keys survived; scan status stayed `pending`.
- Session tokens, link digests and drafts did not migrate.
- Commercial lead notes did not leak into messages.
- Kept project references landed on `integration_bindings`, not on a client-visible project column.

## What could not be rehearsed

- A sanitised **production** snapshot. This run used synthetic `.invalid` fixtures only, as required.
- Production-volume duration and a cutover window measurement.
- File **bytes**. Only metadata and re-pointed keys were mapped. No object store copy ran.
- A new malware scan of migrated files. Downloads would stay closed until `scan_status = 'clean'`.
- Durable **consent evidence**. The legacy schema has no consent table, so the rehearsal proved that no grant was fabricated. It could not replay a historical terms acceptance that was never stored.
- `submission_lead` commercial desk fields. The platform has no lead-desk table. The fixture row stayed on the legacy rehearsal database.
- Knowledge articles and handover items. Schema exists on both sides; this rehearsal did not load those fixtures.
- Read cursors and unread state. Intentionally not migrated.
- Replaying an approved-deliverable or long-conversation workflow through the live API against mapped data, including RLS as `bpulse_app`.
- Live Kept or Relay. Production pairing remains unverified. The Kept adapter was proven against a local stub. Relay has no production HTTP contract in this repository; the adapter refuses non-loopback origins.
- Backup/restore of `bpulse_platform`. Forbidden for this mission. Rollback was proven only on `bpulse_platform_rehearsal`.

## Safety

The script refuses any database name other than the two rehearsal names when
acting as a writer. Dump and restore targeted `bpulse_platform_rehearsal`
only. Catalog listing after the run still showed `bpulse_platform` and
`bpulse_platform_test`.
