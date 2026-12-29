# Breakthrough Pulse Platform 2.0

A Go modular monolith, a PostgreSQL schema with row-level security, and two React
applications: the customer workspace and the staff studio.

This is the **first engineering mission** of the 2.0 specification. It completes
Gate 0 and Gate 1, ships the messaging and email vertical slice from Gate 2, and
then replaces the functional shells with the product experience: one design
system, a customer workspace (Today, Inbox, Projects, Knowledge, Account) and a
staff studio (Overview, Inbox, Clients, Projects, Delivery, Operations), both
built on the same records. Gates 3–5 are separate missions.

> **Status: staging-grade, not production.** It has not been deployed. The
> legacy Next.js application is untouched and still serves `www.bpulse.dev`.
> See [docs/GAPS.md](docs/GAPS.md) for exactly what is not done.

---

## Why this exists

The legacy application is a Next.js monolith that mixes the marketing site,
the customer workspace and the staff desk in one deployable, and reaches the
database directly from server components. It works, but it cannot grow along
the seams the business actually has: acquisition, delivery, and customer
operations.

This platform separates those seams without splitting into microservices:

| Seam | Where it lives |
| --- | --- |
| Identity, consent, tenancy | `internal/identity`, `internal/consent`, `internal/intake` |
| Customer communication | `internal/messaging`, `internal/notifications` |
| Delivery of work | reserved for Gate 3 |
| Acquisition intelligence | Relay, a separate product, joined by HTTP |
| Internal execution | Kept, a separate product, joined by HTTP |

---

## Run it

Requires Go 1.27+, Docker, and Node 22+.

```bash
make db-up        # PostgreSQL 17 on :55433
make migrate      # apply the schema
make dev          # API :8080, worker, client :5173, studio :5174
```

One command to prove it:

```bash
make verify       # gofmt, vet, unit, integration, web typecheck, web build
```

`make verify` needs a database. If none is configured the integration package
prints `SKIP` and exits zero, so a machine without Docker still gets a green
unit run.

---

## Verify it

```bash
make test                       # unit tests, no database
make test-integration           # against real PostgreSQL
npm --prefix . run typecheck    # React apps
```

The integration suite runs against a **real** PostgreSQL with a **separate
application role** (`bpulse_app`), which is not the table owner and has neither
`BYPASSRLS` nor superuser. Every tenancy test therefore exercises row-level
security as it behaves in production, not a simulation of it.

---

## Design system

`packages/design-tokens` holds the tokens: a warm paper ground, deep ink type,
one action blue, and a restrained set of semantic accents. `packages/ui` holds
the components and the shared application shell. The customer workspace and the
staff studio import both, so a control behaves the same in each.

Geist is self-hosted from `packages/design-tokens/fonts`. There is no font CDN
request at runtime.

## Layout

```
apps/client          customer workspace (React + Vite)
apps/studio          staff operations (React + Vite)
services/platform/
  cmd/api            HTTP API
  cmd/worker         outbox relay and durable jobs
  cmd/migrate        versioned migrations with a checksum guard
  internal/          identity, consent, intake, messaging, notifications,
                     jobs, audit, migrate, platform
  tests/integration  real-database tests
packages/api-client  generated from contracts/openapi
packages/ui          shared components
packages/design-tokens
database/migrations  versioned SQL, applied in order
contracts/openapi    the canonical API contract
infrastructure/      Dockerfiles and nginx config
docs/                ADRs, migration mapping, reuse matrix, gaps
```

---

## The rules this codebase follows

1. **The frontend never talks to the database.** Every read and write goes
   through `/api/v1`, which authorizes it.
2. **RLS is defense in depth.** The service layer rechecks every grant; RLS
   guarantees a missing check in one query cannot cross a tenant.
3. **A message is durable before it is acknowledged.** The row and its outbox
   event commit together; email happens later, from a job.
4. **Consent is evidence.** Every record names the purpose, the terms version,
   the source form and the time. Withdrawal appends.
5. **An enquiry is not an account.** Consent creates a pending registration;
   only verification activates it.
6. **Unknown is not zero.** Counts come from rows that exist. Nothing is
   estimated.
7. **A retry is not a duplicate.** Sends are idempotent by operation id;
   notifications are idempotent by resource.

---

## Honest deviations from the specification

These are recorded with reasoning in [docs/adr](docs/adr):

- **No sqlc.** Explicit SQL with pgx is used instead of generated queries. See
  [ADR-0006](docs/adr/0006-explicit-sql.md).
- **No TanStack Query.** A small fetch hook is used. See
  [ADR-0007](docs/adr/0007-no-data-library.md).
- **No OpenTelemetry yet.** Structured logs carry a request id; traces are a
  Gate 4 item.

Everything else in Gates 0–1 and the Gate 2 slice is implemented and tested.

---

## License and provenance

This repository reuses patterns and copy from the Breakthrough Pulse application
it replaces. It does not contain third-party code beyond the dependencies in
`go.mod` and `package.json`.
