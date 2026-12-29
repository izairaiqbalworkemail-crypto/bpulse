# Performance report

These are **local measurements**, not global user latency. They say the queries
and handlers are not wasteful on this machine. They do not say what a customer
in Lahore or London will experience, and nothing here should be read as a
capacity claim.

## Conditions

| Factor | Value |
| --- | --- |
| Date | 29 December 2026 |
| Machine | Apple Silicon, macOS, local development host |
| API | one process, `go run` build, `GOMAXPROCS` default |
| Database | PostgreSQL 17 on loopback (`127.0.0.1:55432`) |
| Pool | 10 connections, warm |
| Transport | plain HTTP over loopback. No TLS, no proxy, no network hop |
| Concurrency | sequential, one request at a time |
| Samples | 300 per operation after 20 warm-up requests |
| Dataset | 23 projects, 860 messages, 276 milestones, 1 conversation |
| Client | Node 24 `fetch` |

## Results

Latency in milliseconds.

| Operation | p50 | p95 | p99 | mean | max |
| --- | ---: | ---: | ---: | ---: | ---: |
| `GET /auth/session` | 0.8 | 1.4 | 2.4 | 1.0 | 3.8 |
| `GET /workspace/overview` | 1.3 | 1.9 | 2.2 | 1.4 | 2.4 |
| `GET /conversations` | 1.4 | 1.9 | 3.2 | 1.5 | 4.0 |
| `GET /conversations/{id}/messages` | 1.7 | 2.4 | 2.7 | 1.7 | 3.4 |
| `GET /projects` | 1.5 | 2.0 | 2.6 | 1.6 | 9.8 |
| `POST /conversations/{id}/messages` | 2.1 | 2.7 | 3.3 | 2.2 | 5.0 |

At the smaller dataset (3 projects, 40 messages) the numbers were within 1 ms of
these, so the shape is not sensitive to volume in this range.

## Against the stated objectives

| Objective | Target | Measured | Verdict |
| --- | --- | --- | --- |
| Ordinary warm read | p95 ≤ 50 ms | ≤ 2.4 ms | met, locally |
| Ordinary persisted write | p95 ≤ 100 ms | 2.7 ms | met, locally |
| Dashboard API | p95 ≤ 150 ms | 1.9 ms | met, locally |
| Message persistence ack | p95 ≤ 100 ms | 2.7 ms | met, locally |
| Local interaction feedback | ≤ 50 ms | n/a (no browser measurement) | not measured |

## Frontend payload

From `vite build`, production mode, gzip:

| Bundle | JavaScript | CSS |
| --- | ---: | ---: |
| Client workspace | 219.8 kB / **68.8 kB gzip** | 6.8 kB / 2.1 kB gzip |
| Studio | 220.0 kB / **68.7 kB gzip** | 6.7 kB / 2.1 kB gzip |

React accounts for most of it. The client has no router and no data library, so
the remaining weight is the application itself.

## What is not measured, and why it matters

- **Concurrency.** Sequential latency says nothing about pool saturation or
  lock contention. Mission 013 ran 10, 100 and 500 concurrent users on this
  laptop. Those results are in `BENCHMARK-MISSION-013.md`. The original warm-read
  p95 target of 50 ms was met at 10 users and not met at 100 or 500. The table
  above remains the earlier sequential measurement.
- **Cold start.** Every measurement is warm. A fresh process, an empty pool and
  an unprimed PostgreSQL cache will be slower.
- **Remote database.** Production will not be on loopback. Network round trips
  will dominate every number above.
- **Production hardware.** Container CPU limits, shared database, disk speed.
- **Time to interactive.** Mission 013 recorded a throttled Playwright timing
  in `BENCHMARK-MISSION-013.md`. That is not a Lighthouse or field measurement.
- **Email latency.** The API never waits for email, so it is not in these
  numbers by design. Queue delay under a provider outage is unmeasured.

## How to reproduce

```bash
make db-up
createdb -h 127.0.0.1 -p 55433 -U bpulse_migrator bpulse_bench
DATABASE_URL=postgres://bpulse_migrator@127.0.0.1:55433/bpulse_bench \
  go run ./services/platform/cmd/migrate -dir database/migrations

go run ./services/platform/cmd/seedbench \
  -url postgres://bpulse_migrator@127.0.0.1:55433/bpulse_bench \
  -secret "$SESSION_SECRET" -projects 20 -messages 500 > /tmp/seed.json

DATABASE_URL=postgres://bpulse_app@127.0.0.1:55433/bpulse_bench \
  SESSION_SECRET="$SESSION_SECRET" ADDR=:8090 ./bin/api

BENCH_TOKEN=$(jq -r .token /tmp/seed.json) \
BENCH_CONVERSATION=$(jq -r .conversation_id /tmp/seed.json) \
BASE_URL=http://127.0.0.1:8090 node scripts/bench.mjs
```

`seedbench` refuses to run against a non-local database.

## The bug this benchmark found

The first run failed `GET /conversations/{id}/messages` with a 500. The cause was
real and would have broken every customer request in production: resolving the
request's organization reads `organization_memberships`, which is tenant-scoped,
so with no tenant set yet the query returned nothing and every authenticated
request failed.

Migration `0012` adds a self-membership `SELECT` policy. A regression test now
covers the path. This is why the benchmark ran against real data rather than a
mock.
