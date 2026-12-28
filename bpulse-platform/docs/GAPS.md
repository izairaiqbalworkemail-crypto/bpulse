# What is not done

This list exists so the work is not mistaken for more than it is. Anything not
listed here is either implemented and tested, or explicitly out of scope for
this mission.

## Gates 0–1: complete

- Repository and database audit: done (`../docs/MISSION-010.md`, `MIGRATION-MAPPING.md`).
- Architecture decisions: done (`docs/adr`).
- Standalone monorepo: done.
- Go API: done.
- PostgreSQL with RLS: done.
- Authentication: done.
- Consent-aware intake: done.
- Invitation workflow: done.
- Client and admin shells: done.

## Gate 2 slice: complete for messaging and email

- Two-way messaging with durable persistence: done.
- Real-time activity over SSE: done.
- Durable email notifications with retry and dead-letter: done.
- Delivery ledger: done.

**Not in this slice:** the rest of Gate 2 — staff-created project journey beyond
the invitation, the client dashboard's full lifecycle states, project access
management screens.

## Gate 3: not started

Milestones publishing, deliverables, version reviews, decisions, knowledge,
documents, handover, uploads, malware scanning, object storage.

The schema has tables for projects, milestones and milestone delays. Deliverables,
reviews, decisions, knowledge and documents are **not** in this mission's
migrations. They remain in the legacy application, which is still authoritative.

## Gate 4: not started

Kept and Relay integration, migration rehearsal, penetration testing, load
testing at 10/100/500 concurrent users, production readiness.

## Gate 5: not started

Production cutover, hosted customer validation, monitoring, rollback rehearsal.

## Specific gaps worth naming

| Gap | Consequence today |
| --- | --- |
| No sqlc | Compile-time column safety is replaced by integration tests. See ADR-0006. |
| No TanStack Query | Data fetching is a small hook; no cache invalidation layer. |
| No OpenTelemetry | Logs only; no distributed traces. |
| In-process rate limiting | Correct for one replica; wrong for two. |
| No malware scanning | Uploads are not implemented, so this is not yet reachable. |
| No object storage adapter | Document storage is out of scope here. |
| No reply-by-email | Replies go to the portal or a monitored inbox. |
| No commercial ledger | No invoice, balance or payment surface. Nothing is invented. |
| No AI companion | Not required for core operations, and no model spend was approved. |
| No browser-level performance measurement | The numbers in `BENCHMARKS.md` are API latency only. |
| No concurrent load test | Sequential numbers only. |
| No accessibility audit | The components use semantic markup and visible focus, but no axe run or screen-reader pass has been done. |
| No i18n | English only. |
| No soft delete on messages | Withdrawal is a status, not a delete. History is preserved. |

## Honest status statement

This is a working vertical slice with real authorization, real tenancy, real
durability and real tests. It is **not** a replacement for the legacy
application yet. The legacy application remains live, authoritative and
untouched.
