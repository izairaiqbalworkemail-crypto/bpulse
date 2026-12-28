# Deployment and rollback

Nothing in this document has been executed. It is the procedure to follow, and
it is written before the fact so the first run is not improvised.

## Topology

```
                     ┌──────────────────────────────┐
   app.bpulse.dev ──▶│ nginx (web image)            │
                     │  /client  → customer bundle  │
                     │  /studio  → staff bundle     │
                     │  /api/v1  → api:8080         │
                     └──────────────┬───────────────┘
                                    │
                     ┌──────────────▼───────────────┐
                     │ api  ── pgxpool ──┐          │
                     │ worker ── pgxpool ┼─▶ PostgreSQL (private)
                     └───────────────────┘          │
                     ┌──────────────────────────────▼───┐
                     │ object storage (private bucket)  │
                     └──────────────────────────────────┘
```

PostgreSQL and object storage are never exposed. The worker and the API run as
separate processes so a slow email job cannot starve HTTP requests.

## Region

The database is in `ap-southeast-1`. The application must run in a region with
low latency to it, not in a region chosen for popularity. That decision is a
Gate 4 measurement, not an assumption. Until it is measured, the deployment
target is "same provider, same or adjacent region".

## Release

1. Build immutable images tagged with the commit SHA. No `latest`.
2. Run `migrate` as a one-shot job against the **administrative** role.
   - It takes an advisory lock.
   - It refuses a file whose checksum changed after it was applied.
   - Each migration and its ledger row commit together.
3. Roll the API. It reads `DATABASE_URL` as `bpulse_app`.
4. Roll the worker.
5. Verify `/readyz`, then `/`, `/workspace`, `/check`, `/api/status`.

Migrations are additive. A migration that would lock a large table must be split
into a multi-release sequence; that has not been needed yet because every
migration so far creates new objects.

## Health checks

- `/healthz` — the process is up. No dependencies.
- `/readyz` — the process can reach PostgreSQL. The container healthcheck uses
  this, so a pod with a dead database is reported unhealthy.

## Rollback

Rolling back the **application** is safe: the schema is additive, and the previous
binary ignores the new columns and tables.

Rolling back **after cutover from the legacy application** is not a binary
deploy. New writes exist only in the platform. The rollback plan must therefore
include one of:

- reverse the writes into the legacy schema, or
- accept their loss explicitly, with owner approval.

The legacy application stays available, read-only, until the platform has run
alongside it for an agreed period. It is not deleted.

## Runbook: the failure modes that matter

| Symptom | Check | Action |
| --- | --- | --- |
| `/readyz` fails | PostgreSQL reachability, pool exhaustion | Do not restart in a loop. Check the database first. |
| Sign-in links not arriving | `email_deliveries` status, provider dashboard | A link that shows `queued` never reached the provider. A `delivered` link that is missing is a mailbox problem. |
| Messages visible but no email | `platform_jobs` for `retry_wait` or `dead` | The message is safe. Retry the job; do not re-send from the API. |
| `outbox_pending` climbing | relay lock, worker health | The relay is a one-shot function; check the worker is running. |
| A tenant sees another tenant's rows | stop, revoke the staff session, inspect `audit_events` | This is the worst case. RLS is the last line; if it failed, do not deploy again until the query is found. |
| Webhook 401s | `RESEND_WEBHOOK_SECRET` set, clock skew | The endpoint fails closed by design. An unsigned event is not a delivery. |

## Not yet prepared

- A production secret manager integration.
- A backup and restore rehearsal for the new schema.
- Multi-region failover.
- A load balancer configuration with TLS termination.
