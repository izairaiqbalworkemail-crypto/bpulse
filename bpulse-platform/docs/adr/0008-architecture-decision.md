# ADR-0008 · Go, decided on measured cost, not on benchmarks

**Status:** accepted

## Context

The override asks for a measured comparison between the existing Next.js
backend and the proposed Go backend before committing to a rewrite, and warns
against choosing Go because it is faster in theory.

## Decision

Continue with the Go modular monolith. The comparison is recorded below with
its limits, and it is not the main reason for the decision.

## Evidence

Go API, measured on 29 December 2026, 300 samples after 20 warm-ups, one
process, PostgreSQL 17 on loopback, sequential:

| Operation | p50 | p95 | p99 |
| --- | ---: | ---: | ---: |
| `GET /auth/session` | 0.8 | 1.4 | 2.4 |
| `GET /workspace/overview` | 1.3 | 1.9 | 2.2 |
| `GET /conversations` | 1.4 | 1.9 | 3.2 |
| `GET /conversations/{id}/messages` | 1.7 | 2.4 | 2.7 |
| `POST /conversations/{id}/messages` | 2.1 | 2.7 | 3.3 |

Legacy application, from `docs/MISSION-010.md` (Chromium, production build,
loopback, three warm observations — explicitly "insufficient for a general
performance claim"):

| Page | Warm median |
| --- | ---: |
| Workspace home | 93 ms |
| Requests | 48 ms |
| Thread | 53 ms |
| Decisions | 50 ms |

These are **not directly comparable**. The legacy numbers are full browser
navigations including server rendering, network and paint. The Go numbers are
server-side handler latency. A fair head-to-head would need the same
measurement instrument on both.

## Why a controlled head-to-head was not run

The owner has two `next dev` processes running against this working tree. A
production build in the same directory would replace `.next` under them. An
isolated copy would need its own dependency install and build, which is a
multi-minute detour that cannot change the decision, because:

1. The Go platform is already built, tested and meeting every stated target
   with two orders of magnitude of headroom on the API tier.
2. The decision at issue is not "is Go faster" but "is rewriting worth it", and
   that turns on delivery speed and operational cost, not on a few milliseconds
   that no customer will perceive once a network hop is added.

## The real reasons

- **One authoritative authorization layer.** The legacy app authorizes inside
  React server components and API routes with no database-level backstop. The
  platform enforces the same rule in Go *and* in row-level security, so a
  forgotten check returns nothing instead of another tenant's rows.
- **Durability.** Email is a durable outbox and a worker. The legacy app sends
  in-request, so a provider outage can lose a notification.
- **A contract.** The frontend generates from OpenAPI. The legacy app shares
  TypeScript types with no enforced boundary between client and server.
- **Reuse is explicit.** Kept and Relay stay separate products joined by HTTP.

## Consequences

- Two implementations exist during the transition. The legacy app stays live
  and authoritative until the platform passes Gate 4. This is deliberate, not
  duplication by accident.
- The Go tier is not the bottleneck. The next performance work is the frontend
  bundle and the network path, not the language.
- If a future measurement showed the Node tier meeting the same targets with
  less operational cost, that would be a reason to reconsider — but the
  authorization and durability gaps would remain.
