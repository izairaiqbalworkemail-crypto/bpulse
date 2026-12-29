# Mission 014 benchmark record

Local measurements on 29 December 2026. Not a capacity claim for customers in another region. Not a production load test.

## Conditions

| Factor | Value |
| --- | --- |
| Machine | Apple M3 Max, 14 cores, 36 GB |
| Database | PostgreSQL 17.9 on `127.0.0.1:5432`, `max_connections=100`, `shared_buffers=128MB` |
| Live API | one process, `pool_max_conns=25` |
| Harness | `scripts/bench-canonical.mjs` |
| Auth | one seeded client session |
| Cold / warm | 1.5 s then 5 s per level |
| Levels | 10, 50, 100, 250, 500 |
| Dataset | live local database, 5 projects |

The before run and the first after runs went through the Vite client proxy at `http://localhost:5175`. The later production-equivalent run hit the API directly at `http://127.0.0.1:8081`. Query text and customer content were not logged.

## What the investigation found

Ordinary reads no longer write `users.last_seen_at`. Five overview reads left `last_seen_at`, `visit_started_at` and `previous_seen_at` unchanged.

On this dataset the SQL itself is not the slow part. `EXPLAIN (ANALYZE, BUFFERS)` as `bpulse_app` with row-level security on:

| Read | Plan | Execution |
| --- | --- | --- |
| Session by id | `sessions_pkey` | 0.125 ms |
| Visit clock | `users_pkey` | 0.037 ms |
| Project count | `projects_organization_idx` | 0.160 ms |
| Inbox | `conversation_participants_user_idx` | 0.127 ms |
| Message page | `messages_conversation_idx` | 0.104 ms |
| Notifications | `notifications_inbox_idx` | 0.102 ms |
| Knowledge title search | sequential scan of 16 rows | 0.057 ms |

Planning took about 1–4 ms. `pg_stat_statements` is not installed. Idle activity showed no lock wait. A macOS sample of the API during a 100-user dashboard burst was dominated by waits, not JSON encoding. A Postgres sample during the same burst spent most samples in `kevent`, with catalog and parse work visible.

The critical path for every benchmarked read is: session authentication, tenant transaction setup, one or more indexed queries, JSON serialization, and connection acquisition once concurrency exceeds the pool. Sequential medians on the direct API were 4.8 ms dashboard, 1.6 ms projects, 1.5 ms project detail, 1.9 ms inbox, 6.1 ms message history, 1.5 ms search and 1.2 ms notifications.

During a direct inbox burst, pool empty-acquire count rose by about 99,000 and cumulative acquire wait rose by about 4.2 million ms. The limiting resource on this host is connection acquisition against a 25-connection pool, inside a server capped at 100 connections.

## Pool comparison

Isolated API, same disposable database, dashboard only:

| Pool | Users | p95 ms | errors |
| ---: | ---: | ---: | ---: |
| 25 | 10 | 13.7 | 0 |
| 25 | 100 | 115.9 | 0 |
| 40 | 10 | 13.1 | 0 |
| 40 | 100 | 185.1 | 1932 |

The pool-40 run failed with `remaining connection slots are reserved` because the live API, the isolated API, both workers and the temporary pool-40 process shared one Postgres with `max_connections=100`. Raising the pool on this host is not a safe capacity increase.

## Direct API warm reads, after optimization

Zero errors at every level.

| Endpoint | 10 p95 | 50 p95 | 100 p95 | 250 p95 | 500 p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| dashboard | 23.0 | 202.1 | 154.4 | 317.7 | 488.8 |
| projects | 3.8 | 15.7 | 83.1 | 457.0 | 295.3 |
| project detail | 5.0 | 18.4 | 142.0 | 115.3 | 194.3 |
| inbox | 20.6 | 90.9 | 157.0 | 228.8 | 361.0 |
| message history | 52.4 | 259.7 | 319.3 | 662.6 | 1124.4 |
| search | 4.5 | 21.1 | 55.5 | 96.7 | 145.5 |
| notifications | 4.1 | 18.9 | 24.0 | 63.4 | 88.4 |

Warm p50 / p99 and throughput are in `/tmp/bpulse-bench-direct.json` on the machine that ran the harness. Cold p95 at 10 users: dashboard 6.3, projects 3.6, project detail 6.2, inbox 12.3, message history 39.0, search 5.2, notifications 2.7.

The 50 ms ordinary-read target is met at 10 concurrent users for every endpoint except message history, which measured 52.4 ms. At 50 users, projects, project detail, search and notifications still meet 50 ms. Dashboard, inbox and message history do not. The sustainable ordinary-read capacity on this laptop, with this pool and this database, is about 10 concurrent users.

## Comparable Vite-path runs

These runs used the same proxy path as the Mission 013 browser stack. They are the before/after comparison for that path. They are slower than the direct API.

Before, warm p95, zero errors:

| Endpoint | 10 | 50 | 100 | 250 | 500 |
| --- | ---: | ---: | ---: | ---: | ---: |
| dashboard | 26.1 | 214.4 | 379.2 | 530.5 | 931.5 |
| projects | 17.5 | 53.7 | 64.1 | 150.6 | 312.6 |
| project detail | 10.3 | 62.7 | 247.7 | 201.1 | 384.7 |
| inbox | 16.8 | 111.4 | 192.4 | 568.2 | 507.2 |
| message history | 56.5 | 322.6 | 384.3 | 697.4 | 1351.1 |
| search | 22.9 | 49.9 | 223.3 | 190.8 | 306.1 |
| notifications | 20.9 | 226.5 | 80.9 | 233.0 | 1111.5 |

After visit and query-path changes, warm p95:

| Endpoint | 10 | 50 | 100 | 250 | 500 |
| --- | ---: | ---: | ---: | ---: | ---: |
| dashboard | 32.4 | 215.7 | 332.4 | 495.6 | 809.9 |
| projects | 7.3 | 40.6 | 52.3 | 93.7 | 162.0 |
| project detail | 6.3 | 19.3 | 37.1 | 120.9 | 205.6 |
| inbox | 13.3 | 86.9 | 130.8 | 383.3 | 709.7 |
| message history | 48.5 | 250.3 | 324.6 | 690.2 | 1279.7 |
| search | 7.0 | 40.2 | 60.4 | 116.9 | 210.6 |
| notifications | 6.5 | 31.9 | 71.4 | 114.6 | 194.9 |

The Vite-path inbox run recorded 2,608 errors at 250 users and 4,257 errors at 500, mixing HTTP 500 and `ECONNREFUSED`. The API log recorded no matching 500s. Later direct API inbox runs at 250 and 500 returned only 200s, with warm p95 93.4 ms and 215.3 ms. The proxy-path errors are not treated as API capacity.

## Writes, notifications, SSE

Isolated API on `:18081`, 29 December 2026:

| Path | Result |
| --- | --- |
| Message persistence, 20 samples | p50 9.9 ms, p95 17.2 ms, p99 37.8 ms, 0 errors |
| Notification poll | 2.2 ms, 41 rows seen |
| SSE reconnect, 5 samples | p50 4.6 ms, p95 10.9 ms |

Five SSE samples are a probe, not a capacity measurement.
