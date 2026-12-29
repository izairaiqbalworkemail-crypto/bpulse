# Mission 014 — performance, integration and release certification

**Date:** 29 December 2026  
**Branch:** `mission/014-release-certification`  
**Git commit:** `6fd50526ba999e2a02fdade34210e468e4ceb81b` plus uncommitted Mission 014 work  
**Status:** locally exercised. Not staging verified. Not production verified. Not cut over.

Nothing was deployed. No paid service was added. The legacy Next.js application remains authoritative. `bpulse_platform` was not truncated. Integration tests used `bpulse_platform_test`. The rehearsal wrote only the two rehearsal databases.

The objective was to establish whether Breakthrough Pulse can safely serve real customers at the required performance level. It cannot yet. Ordinary reads meet 50 ms p95 at about 10 concurrent users on this laptop. Above that, connection acquisition is the limiting resource. Production credentials, real email delivery, and human assistive-technology checks are still owner-dependent.

## How to read the verdicts

| Label | Meaning |
| --- | --- |
| Implemented | Code and schema are in the working tree. |
| Locally verified | Exercised on this machine against the local stack or a disposable database. |
| Staging verified | Not done. |
| Production verified | Not done. |

## Migration ledger

Live `bpulse_platform` has 23 migrations. Latest:

| Version | Checksum prefix |
| --- | --- |
| `0020_scan_enqueue_and_prefs.sql` | `3d26d5693805` |
| `0021_milestone_notify.sql` | `d30102e95c9c` |
| `0022_attachment_and_event_scope.sql` | `966e6d7128c2` |
| `0023_visit_boundary_and_notice_prefs.sql` | `4c252a0c76d3` |

Live project count remained 5.

## Capability inventory

Implemented and locally verified where this record says so:

- Passwordless client and staff sign-in, sessions, revocation.
- Organization and project authorization with PostgreSQL row-level security.
- Overview, projects, inbox, message history, knowledge search, notifications.
- Explicit workspace visit. Overview reads the previous visit and does not advance it.
- In-app notification preferences at publication and presentation. Email preferences remain separate. Essential security mail is unchanged.
- Kept adapter wired into the API and worker, disabled when origin or credentials are absent.
- Relay contract v1 documented. Production Relay stays disabled. `POST /api/v1/integrations/relay/v1/enquiries` returned 404 on the running API.
- Local disk storage for the live development stack. S3 adapter exercised against MinIO on the isolated API.
- ClamAV scanning on the live worker and the isolated certification worker.
- Digest check on download and scan. A mismatch fails closed.
- Health, readiness and ops endpoints. Worker heartbeat was present.
- Isolated Gate 4 rehearsal through migration 23.
- Backup restore of the live local database into a disposable database, then drop.

## Reconciled Mission 013 state

Mission 013 left 22 migrations, unwired Kept and Relay adapters, unenforced in-app preferences, and a Gate 4 rehearsal that predated later migrations. Those statements were true of the earlier record. The working tree now has migration 23, visit boundaries, in-app enforcement, and runtime wiring that stays disabled without credentials.

## Performance

Full tables: `bpulse-platform/docs/BENCHMARK-MISSION-014.md`.

Direct API warm p95 after the read-path changes, zero errors:

| Endpoint | 10 | 100 | 500 |
| --- | ---: | ---: | ---: |
| Dashboard | 23.0 | 154.4 | 488.8 |
| Projects | 3.8 | 83.1 | 295.3 |
| Project detail | 5.0 | 142.0 | 194.3 |
| Inbox | 20.6 | 157.0 | 361.0 |
| Message history | 52.4 | 319.3 | 1124.4 |
| Search | 4.5 | 55.5 | 145.5 |
| Notifications | 4.1 | 24.0 | 88.4 |

The 50 ms target is met at 10 concurrent users for every ordinary read except message history. It is not met at 100 or 500. Sequential reads are already a few milliseconds. The limiting resource is connection acquisition against `pool_max_conns=25` and Postgres `max_connections=100`. A pool of 40 exhausted the shared server and returned 500s.

## Visit semantics

`POST /api/v1/workspace/visit` coalesces a visit for 30 minutes and stores `previous_seen_at`. The client posts the visit after the overview has loaded. Concurrent overview reads do not advance the clock. A delayed or crashed visit leaves the previous visit in place, so unread activity stays visible.

## Integrations

Kept is configured only when `KEPT_ORIGIN`, `KEPT_INTEGRATION_KEY` and a 32-byte secret are present. The running API reports `kept: disabled`. An unauthenticated reconcile returned 401. Loopback contract tests passed. No authorized Kept deployment was available, so live Kept was not called. The Kept wire contract returns status and representative only. It has no revision field, so the syncer cannot reject a stale Kept revision. An outage marks the binding stale and leaves the last projection.

Relay contract v1 is in `bpulse-platform/docs/RELAY-CONTRACT-v1.md`. It is not agreed for production. The adapter stays disabled without contract version, credentials, and, in production, explicit agreement. Relay is not given messages, documents or unrelated projects. No paid AI request was made.

## Notifications

`bp_in_app_allowed` sets `suppressed_at` when the in-app preference is off. The notice row remains. Presentation hides suppressed rows and re-checks the current preference. `TestInAppPreferenceHidesNoticeWithoutDeletingHistory` passed. Changing a preference does not delete messages or project history.

## Storage and malware

Isolated API, MinIO, ClamAV 1.5.5, signature set 28225:

- Upload accepted.
- Download refused before a clean scan.
- Clean file scanned clean, published, and downloaded with a matching digest.
- Repeat download stayed authorized.
- Another organization received 404.
- A second version was accepted.
- EICAR scanned infected and download returned 409.
- Interrupted upload did not succeed. The status was 500, not a clean 4xx.
- Oversized upload returned 400.
- Bucket listing returned 403.
- With ClamAV stopped, scan became `failed` and download returned 409. ClamAV was restarted and answered `PONG`.

Product downloads are authorized API streams. Clients are not given signed object URLs. Expiration and revocation of a client-held signed URL were therefore not applicable. Session revocation and membership checks remain the download authority.

Upload cancellation is a browser abort. There is no separate cancel endpoint. The worker later removes abandoned upload intents.

Mocks were not treated as storage evidence. The live development API still uses local disk. The isolated certification API used MinIO.

## Accessibility

See `bpulse-platform/docs/A11Y-MISSION-014.md`. Automated Chromium, Firefox and WebKit checks, including forced colors, recorded no serious or critical violations. Human VoiceOver, NVDA and real Safari were not performed.

## Gate 4 rehearsal

`node scripts/migration-rehearsal.mjs` printed `REHEARSAL OK` with 23 platform migrations and 22 legacy drizzle files. Mapping, idempotent remap, destructive rehearsal-only delete, and dump restore passed. Live databases stayed present. Details: `bpulse-platform/docs/MIGRATION-REHEARSAL.md`.

## Backup recovery

PostgreSQL 17 `pg_dump` of `bpulse_platform` restored into `bpulse_backup_verify`: 11 users, 3 organizations, 5 projects, 340 messages, 6 documents, 7 deliverables, 725 notifications, 23 migrations. The disposable database was dropped. Live project count remained 5.

## Authorization

Row-level security stayed on. Cross-organization document download returned 404. Relay intake returned 404 while disabled. Meridian and Northwind remain separate tenants in the seeded data. This is local verification, not a hosted penetration test.

## Staged customer journey

Local stack: API `:8081`, client `:5175`, studio `:5176`. Sign-in uses the development mail catcher. Client Today, inbox, projects, knowledge and account, and the studio views, were recaptured after a real sign-in. This is a local journey, not a production customer journey.

## Production blockers

These need an owner. They were not completed here.

- Durable staff allowlist in the deployed environment. An empty allowlist admits nobody.
- Resend webhook secret and a real delivery check. Local mail is the development catcher.
- Kept deployment access and integration credentials.
- Relay production agreement and credentials.
- Production S3 credentials and a supervised object store.
- Supervised ClamAV in the deployed environment.
- Historical credential revocation.
- Scheduled worker execution outside this laptop.
- A hosted backup restore rehearsal.

## Deployment and rollback

Do not deploy or cut over without explicit approval. The existing procedure is `bpulse-platform/docs/DEPLOYMENT.md`. Application rollback is a previous binary against an additive schema. Rollback after cutover is a data decision, because new writes would exist only on the platform. The legacy application stays available until that decision.

## Release verdict

Breakthrough Pulse is a working local platform with measured authorization, storage, scanning and rehearsal evidence. It is not ready to serve real customers at the 50 ms ordinary-read target above about 10 concurrent users on this host, and it is not ready for production cutover while the owner-dependent blockers remain open.
