# Mission 013 — platform performance, real-time experience, production hardening and Gate 4

**Date:** 29 December 2026  
**Branch:** `mission/011-platform-2`  
**HEAD at start and now:** `fec5f72d90cf2f68e1ec168c9f809ab5f06a8ada`  
**Status:** implemented and locally verified where this record says so. Not staging verified. Not production verified.

Nothing was deployed or purchased. The legacy Next.js application was left in place. `bpulse_platform` was not truncated. Integration tests used `bpulse_platform_test` only. The migration rehearsal wrote only `bpulse_legacy_rehearsal` and `bpulse_platform_rehearsal`.

A recoverable source backup from the start of the mission is at:

`/Users/mac/Desktop/products/bpulse2-mission013-backup-20261229-175805`

## How to read the verdicts

| Label | Meaning |
| --- | --- |
| Implemented | Code and schema are in the working tree. |
| Locally verified | Exercised on this machine against the running local stack or a disposable database. |
| Staging verified | Not done. No staging environment was used. |
| Production verified | Not done. Production was not touched. |

## Local review

The stack is already running:

| Process | Address |
| --- | --- |
| API | `http://127.0.0.1:8081` |
| Client | `http://127.0.0.1:5175` |
| Studio | `http://127.0.0.1:5176` |
| PostgreSQL 17 | `127.0.0.1:5432`, database `bpulse_platform` |

Sign in through the real screens. The development mail catcher fills the token. Do not set cookies by hand.

- Client: `elena@northwind.example`
- Second organization: `sofia@meridian.example`
- Studio: `aneeb@bpulse.example`

Health:

```bash
curl -sS http://127.0.0.1:8081/healthz
curl -sS http://127.0.0.1:8081/readyz
curl -sS http://127.0.0.1:8081/opsz
```

Reproduce the isolated checks from `bpulse-platform/`:

```bash
# PostgreSQL 17 tools must be first on PATH for dump and restore.
export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"

TEST_ADMIN_URL='postgres://bpulse_migrator@127.0.0.1:5432/bpulse_platform_test?sslmode=disable' \
TEST_DATABASE_URL='postgres://bpulse_app@127.0.0.1:5432/bpulse_platform_test?sslmode=disable' \
go test ./services/platform/tests/integration -count=1

bash scripts/backup-verify.sh
node scripts/migration-rehearsal.mjs
```

Benchmarks need a local session cookie value in `BENCH_TOKEN`. They refuse a non-local `BASE_URL`. Do not point them at production.

```bash
DURATION_MS=8000 LEVELS=10,100,500 node scripts/loadtest.mjs
DURATION_MS=8000 WARMUP_MS=2000 LEVELS=10,100,500 node scripts/bench-mixed.mjs
```

## What changed

Gate 3 remains. Mission 013 added the collaboration, storage, operations and Gate 4 work on top of it. Live schema now has 22 platform migrations, through `0022_attachment_and_event_scope.sql`.

### Real-time collaboration

Implemented and locally verified.

Workspace events are durable hints. The client re-fetches authorized content. Covered events include deliverables, versions, reviews, documents, milestones, journal publication, handover, notifications, membership revocation and project status. `Last-Event-ID` replay, reconnect, and a 60-second reauthorization are in the SSE handler. Unauthenticated `GET /api/v1/events` returns 401.

Two browser contexts, local Chromium:

| Step | Measured latency |
| --- | ---: |
| Studio submits a delivery, client workroom shows it | 520 ms |
| Client requests changes, studio queue shows it | 180 ms |

An earlier two-browser run of `scripts/realtime-latency.mjs` measured 677 ms and 301 ms. Both are local loopback figures.

Revoking the last project membership now clears the organization from the session and returns 404 for the project. Previously that read returned 500 because the handler opened a tenant transaction with no organization. The client clears cached workspace data on `membership.revoked` and signs out on `session.revoked`.

### Documents and scanning

Implemented. Locally verified for the local disk adapter and the development EICAR checker. S3 is implemented and unit-tested against a local S3-compatible stub. MinIO and ClamAV are not installed on this machine, so a real S3 daemon and a real scanner were not verified.

Local evidence:

- Client upload is accepted and stays private to the uploader until publication.
- EICAR upload scanned `infected`. Client and staff downloads returned 409. Publication returned 409 `not_scanned`.
- With the worker stopped, a clean upload stayed `pending` and download returned 409. After the worker returned, the same version became `clean`.
- Making the document directory unwritable made upload return 500. Restoring mode 700 made the next upload return 201.
- Production configuration refuses `STORAGE_BACKEND=local` and refuses to start without `CLAMD_ADDR`. The development EICAR checker is not treated as production malware scanning.

### Performance

Investigated, then tuned without weakening authorization. Locally verified under the contention recorded below. Original targets are retained.

Bottleneck evidence from this mission: concurrent overview reads were paying for pool wait and a hot `users.last_seen_at` write on every overview. The write now happens only when the previous value is null or older than 30 seconds. The API pool is 40. No second database and no microservice were added.

Hardware: Apple M3 Max, 14 cores, 36 GB. PostgreSQL 17.9, `max_connections=100`, `shared_buffers=128MB`. The machine was also running unrelated local work. Load averages during the recorded runs were about 18–30.

Warm authenticated reads, 8 seconds per level, two repeats, zero errors:

| Repeat | VUs | req/s | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 10 | 1004 | 8.3 | 20.2 | 27.4 |
| 1 | 100 | 968 | 86.5 | 245.5 | 415.2 |
| 1 | 500 | 715 | 635.5 | 1227.5 | 1429.6 |
| 2 | 10 | 825 | 9.3 | 29.2 | 52.9 |
| 2 | 100 | 893 | 93.1 | 278.3 | 431.8 |
| 2 | 500 | 851 | 556.8 | 930.4 | 1092.8 |

Mixed authenticated workload, including up to 25 SSE holds, clean repeats after the rehearsal finished:

| Repeat | VUs | req/s | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 10 | 459 | 5.6 | 15.6 | 25.0 |
| 1 | 100 | 477 | 48.8 | 164.7 | 291.9 |
| 1 | 500 | 482 | 298.9 | 646.5 | 813.2 |
| 2 | 10 | 423 | 5.5 | 19.5 | 39.3 |
| 2 | 100 | 332 | 66.7 | 255.1 | 461.9 |
| 2 | 500 | 474 | 310.6 | 697.1 | 826.7 |

The mixed harness prints throughput over a longer wall clock than the 8-second sample window, so req/s there is not comparable to the warm-read harness. Use latency and error counts.

Earlier in the mission, before the lock and pool changes, the same warm-read shape was about 30 ms / 294 ms / 952 ms p95 at 10 / 100 / 500. The originally reported 8.9 / 78 / 389 ms figures were not reproduced on this host.

Against the retained targets:

| Target | Result on this host |
| --- | --- |
| Ordinary warm read p95 ≤ 50 ms | Met at 10 users. Not met at 100 or 500. |
| Dashboard and message targets under concurrency | Not met at 100 or 500. |
| Zero errors | Met on the recorded runs. |

Browser timing under Playwright Fast 3G and 4× CPU, measured earlier in the mission: Today ready 14652 ms, workroom ready 16175 ms. That is a throttled local measurement, not a field Core Web Vital.

Full tables: `bpulse-platform/docs/BENCHMARK-MISSION-013.md`.

### Product polish

Locally verified by screenshot and by the browser journeys below.

- Notification hrefs open the project, and pending reviews open the deliverable and version query.
- Mobile attach stays available after the shortcut hint is hidden.
- Knowledge categories scroll at 390 px.
- Overlay focus returns to the opener.
- Studio Delivery keeps the review queue and shows eight ledger rows, with the rest behind “Show all”.
- A revoked member no longer receives a 500.

Screenshot galleries:

- `bpulse-platform/docs/screenshots/mission-013/before/`
- `bpulse-platform/docs/screenshots/mission-013/after/`
- `bpulse-platform/docs/screenshots/mission-013/lifecycle/`
- `bpulse-platform/docs/screenshots/mission-013/delivery-before/`
- `bpulse-platform/docs/screenshots/mission-013/delivery-after/`

The live Northwind database contains leftover review and benchmark records from this mission. The screenshots show that real state. The database was not cleaned by truncation.

### Authentication and notifications

Locally verified through the mail catcher and the real sign-in screens.

| Check | Result |
| --- | --- |
| Enquiry without and with workspace consent | 201 |
| Mail catcher issues a single-use token | verified |
| Verify | 200 |
| Reused token | 401 |
| Expired token | 401 |
| Invitation create | 201 |
| Invitation accept | 200 |
| Invitation reuse | 401 |
| Invited client, before a project grant | session valid, zero projects |
| Multi-device sessions and revoke of another session | verified earlier in the mission |
| Sign-out in the client UI | returns to Sign in |
| Studio organization switch | Northwind and Meridian project lists differ |
| Preferences | essential `auth.*`; optional project events including `milestone.updated` |

Sessions do not slide. Activity updates `last_seen_at`. Expiry stays fixed. A new sign-in creates a new session.

There is no separate client invitation page. Acceptance is the invitation token through `/api/v1/invitations/accept` or the same token step the mail catcher fills. The public marketing enquiry UI remains the legacy `/start` route. The platform enquiry API is what this mission exercised.

While the worker was stopped, a client-visible journal update wrote four in-app notices and left four outbox rows unrelayed. After the worker returned, `opsz` reported `outbox_pending: 0`. Provider failure and retry are covered by the existing integration tests with a failing mailer.

### Production engineering

Implemented and locally verified on one process. Not verified across two live API replicas.

Present: shared rate-limit function, structured request logs with request id and trace id, OpenTelemetry hooks, `/healthz`, `/readyz`, `/opsz` with worker heartbeat and queue depth, job requeue, graceful process stop and start, database statement timeout configuration, SSE connection accounting, production config validation, backup and restore into `bpulse_backup_verify`.

Backup verify on 29 December 2026 matched users 11, organizations 3, projects 5, messages 340, documents 6, deliverables 7, notifications 725, workspace events 43. The disposable database was dropped afterwards.

`govulncheck ./...` in the platform module: no vulnerabilities found. `npm audit --omit=dev`: 0 vulnerabilities. OpenTelemetry remains on 1.47.0; 1.48.0 is available and was not taken in this pass.

`bp_project_members` fails closed for an outsider. Integration test `TestProjectDirectoryFailsClosed` passed.

### Gate 4

Ownership: `bpulse-platform/docs/GATE4-OWNERSHIP.md`.  
Rehearsal: `bpulse-platform/docs/MIGRATION-REHEARSAL.md`.

Locally verified against synthetic fixtures and loopback adapter stubs. Live Kept and Relay were not called. Production data was not read.

The 29 December 2026 rerun printed `REHEARSAL OK` with 21 platform migrations and 22 legacy drizzle files on separate ledgers. Mapping was idempotent. Rollback restored the rehearsal dump. Consent records stayed 0 because none were fabricated.

### Later local corrections

Live schema is now 22 migrations. `0022_attachment_and_event_scope.sql` lets a conversation participant read a clean attachment and stops workspace-event replay from showing another project's or conversation's identifiers. The live stream uses the same scope. Message email honors `message.created`. Enquiry, message and upload requests use the shared limiter outside tests. Production `/opsz` requires staff. Client and studio uploads can be cancelled, and earlier clean versions are listed.

Locally verified: integration test `TestConversationAttachmentStaysOnTheMessage` now has the recipient download the clean file and a project member outside the conversation receive 404. `go test ./services/platform/tests/integration` passed on `bpulse_platform_test`. The live database still has 5 projects. Screenshots: `bpulse-platform/docs/screenshots/mission-013-followup/`.

Still not done: wiring Kept and Relay into the running API, enforcing the in-app preference, ClamAV, a real S3 daemon, and human accessibility checks.

### Accessibility

Automated sweep: `bpulse-platform/docs/A11Y-MISSION-013.md`. Chromium, Firefox and WebKit ran. Human screen-reader, real Safari, and forced-colors checks remain outstanding. That document lists them.

## Browser lifecycle

Locally verified in Chromium against the running apps.

Northwind journey exercised through the UI: sign-in, conversation, client upload, studio publication, delivery, change request, revised version, approval, Knowledge, offline recovery, sign-out. Client saw the new delivery in 520 ms. Studio saw the change request in 180 ms.

Meridian sign-in saw neither Atlas Design System nor the Northwind lifecycle delivery.

Handover confirmation was not clicked. Confirming the seeded handover would close a live record. The confirmation path remains covered by Gate 3 tests.

The platform has no public enquiry page. Enquiry and consent were verified on the API. Legacy `/start` was not modified.

## Recovery drills

| Drill | Result |
| --- | --- |
| API restart | Session remained valid. SSE replay worked. Unauthenticated SSE stayed 401. |
| Worker restart | Heartbeat returned. Pending scans completed. Outbox drained. |
| Browser offline, then online | Today rendered again. |
| Storage directory unwritable | Upload 500, then 201 after restore. |
| Scanner worker stopped | Upload stayed pending and undownloadable until the worker returned. |
| Concurrent approval of one version | Both requests returned 200. One review row remained. |
| Membership revocation | Project list emptied. Project read is now 404. |

## Production readiness matrix

| Area | Implemented | Locally verified | Staging | Production |
| --- | --- | --- | --- | --- |
| Gate 3 delivery, documents, handover, knowledge | yes | yes, earlier and again here | no | no |
| SSE collaboration and reconnect | yes | yes, two browsers | no | no |
| Client uploads, quarantine, publication | yes | yes, local disk and EICAR | no | no |
| S3 adapter | yes | stub server only | no | no |
| ClamAV | integration present | daemon absent | no | no |
| Shared rate limit | yes | database function tested | no | no |
| Logs, request ids, OTel hooks | yes | request ids seen in local logs | no | no |
| Health, readiness, worker heartbeat | yes | yes | no | no |
| Backup and restore | script | disposable restore matched | no | no |
| Tenant isolation | yes | Meridian UI and revoked-member tests | no | no |
| Gate 4 ownership and rehearsal | yes | synthetic rehearsal PASS | no | no |
| 10/100/500 load | harness | recorded; 100 and 500 miss targets | no | no |
| Accessibility automation | sweep | Chromium/Firefox/WebKit | no | no |
| Human accessibility | no | outstanding | no | no |
| Cutover | no | rehearsal only | no | no |

## Remaining owner actions

1. Provide ClamAV and set `CLAMD_ADDR` before any real file is accepted in production.
2. Provide S3-compatible storage and production credentials. Do not run production on the local disk adapter.
3. Provide a mail provider. Local mail stays in the development catcher.
4. Put a collector behind `OTEL_TRACES_EXPORTER` if traces should leave the process. Stdout export is opt-in.
5. Re-run the 10/100/500 harness on the intended production shape. The original 100 and 500 targets are still unmet on this laptop.
6. Complete the human accessibility checks in `A11Y-MISSION-013.md`.
7. Decide whether sessions should slide. Today they expire at a fixed time.
8. Approve Gate 4 cutover separately. The legacy application remains authoritative until that decision.
9. Review the leftover local demo records before showing this database to anyone. Do not truncate it as a cleanup shortcut without a backup.

## Repository state

Mission 013 did not commit. HEAD is still `fec5f72d90cf2f68e1ec168c9f809ab5f06a8ada` on `mission/011-platform-2`. The working tree already contained a large staged and unstaged set before this mission. Those changes were preserved. New mission files are additional working-tree changes.
