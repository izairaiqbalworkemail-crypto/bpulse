# P002 performance · 30 December 2026

**All seven reads met their warm p95 targets at 10 concurrent clients. At 100, dashboard, history and notifications missed. At 500, every endpoint missed.** The observed error count was zero. This is a local capacity warning. The runs shared one authenticated synthetic identity and a small working set. They cannot predict production traffic across tenants.

## Method and comparison

Run the loopback Go API against the isolated PostgreSQL 14 seed. Use private files under umask 077 for BENCH_COOKIE_FILE (raw devseed client token) and BENCH_IDS_FILE (JSON with projectId and conversationId). Set BASE_URL to the local API origin, set BENCH_OUT to a private result path, then run the following from bpulse-platform.

```sh
LEVELS=10,100,500 COLD_MS=900 DURATION_MS=3600 node scripts/bench-canonical.mjs
```

Each cell has a 900 ms lead-in and 3.6 s warm interval. The lead-in does not flush caches. Same-machine loopback, closed-loop clients, 14 pool connections. [First run](evidence/p002/reads-ab44ca9.json) at ab44ca9 and [later run](evidence/p002/reads.json) at c3f8886 use the same harness. The working set changed during the intervening browser exercises. Query instrumentation and final role UI followed these read runs. Process CPU and RSS fields were discarded because independent process matching was unreliable.

For historical context [Mission 014](BENCHMARK-MISSION-014.md) reported dashboard p95 of 23.0, 154.4 and 488.8 ms at the same three levels. Those numbers also measure the Go platform. An equivalent legacy Next.js workload on an authorized matched dataset remains unmeasured. No speedup claim is warranted.

## Warm reads

Times in ms. Earlier p95 is the first P002 run. Pool is mean acquisition duration over the interval between consecutive cumulative samples, including the lead-in. The first interval lacks a starting sample. Throughput counts requests per second.

| Endpoint | Users | Earlier p95 | p50 | p95 | p99 | RPS | Errors | Pool ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| dashboard | 10 | 11.7 | 8.3 | 13.7 | 19.6 | 1113.4 | 0 / 4015 | — |
| dashboard | 100 | 89.8 | 88.8 | 214.5 | 277.3 | 922.6 | 0 / 3397 | 44.850 |
| dashboard | 500 | 513.2 | 377 | 411.2 | 418.1 | 1316.1 | 0 / 5238 | 172.889 |
| projects | 10 | 5.4 | 1.3 | 3 | 4.5 | 6476.9 | 0 / 23327 | 0.000 |
| projects | 100 | 72.7 | 12.4 | 25.7 | 50.6 | 6552 | 0 / 23685 | 5.276 |
| projects | 500 | 170.4 | 59.7 | 79 | 92.5 | 7967.3 | 0 / 29028 | 30.375 |
| project_detail | 10 | 4.7 | 2.7 | 3.5 | 4.5 | 3528 | 0 / 12710 | 0.000 |
| project_detail | 100 | 63.6 | 24.7 | 27.4 | 29.5 | 4014.8 | 0 / 14540 | 10.521 |
| project_detail | 500 | 270.1 | 132.6 | 150.8 | 211.6 | 3675.1 | 0 / 13663 | 64.740 |
| inbox | 10 | 5.5 | 2 | 7.3 | 32.4 | 2948.2 | 0 / 10623 | 0.000 |
| inbox | 100 | 25.6 | 16 | 19.7 | 44.9 | 5905.4 | 0 / 21342 | 7.103 |
| inbox | 500 | 168.5 | 84.9 | 114.1 | 129.9 | 5679.3 | 0 / 20858 | 41.056 |
| message_history | 10 | 14.3 | 6.8 | 8.2 | 9.5 | 1439.7 | 0 / 5203 | 0.000 |
| message_history | 100 | 133.3 | 72.8 | 112.8 | 149.4 | 1251.6 | 0 / 4579 | 34.999 |
| message_history | 500 | 508 | 331.4 | 407.6 | 417.7 | 1455.2 | 0 / 5676 | 151.502 |
| search | 10 | 2.7 | 2.2 | 5.7 | 12.4 | 3462.4 | 0 / 12471 | 0.000 |
| search | 100 | 19.1 | 19.5 | 28 | 39.3 | 4804.8 | 0 / 17366 | 8.794 |
| search | 500 | 106.2 | 96.8 | 117.3 | 165.5 | 4990.7 | 0 / 18444 | 47.084 |
| notifications | 10 | 6.4 | 4.4 | 6 | 11.1 | 2149.1 | 0 / 7742 | 0.000 |
| notifications | 100 | 58.3 | 41.9 | 53.3 | 183.8 | 2217.2 | 0 / 8386 | 18.240 |
| notifications | 500 | 285.1 | 224.9 | 310.7 | 336.6 | 2050.9 | 0 / 7921 | 129.464 |

## Write, stream and worker

[Message sample](evidence/p002/messages.json) uses one client, one authorized Studio stream and 16 consecutive real posts. With SEED_FILE pointing to disposable credentials, run `P002_DISPOSABLE=1 API_PORT=8193 node scripts/p002-messages.cjs` against the corresponding local API. This writes synthetic messages and queues work. No rate limits were changed.

| Interval | Samples | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| POST to successful response, 114.6/s, zero errors | 16 | 7.54 | 13.57 | 13.57 |
| POST start to matching SSE resource, zero misses | 16 | 8.45 | 14.41 | 14.41 |
| Scan job creation to finish | 3 | 1761.9 | 2091 | 2091 |
| Event email job creation to finish | 54 | 1041.6 | 1254.9 | 1354.1 |
| Message email job creation to finish | 41 | 1839.5 | 1863 | 1863 |
| Notification creation to local send timestamp | 98 | 4724 | 739176.6 | 739345.3 |

The job timings include work after pickup. Notification timing includes intervals when development workers were stopped. The 12-minute tail requires a continuously running staging soak with enqueue, pickup, provider acceptance and delivery timestamps separated. No external inbox timing was measured. The serial message sample meets 100 ms. Other writes and concurrent writers still need profiling.

## Database, payloads and browser

One isolated instrumented pass used request-scoped pgx timers. Counts include transaction and tenant setup. Duration sums client-observed query lifetimes including row consumption. Only aggregate values and route patterns are added to HTTP logs and spans. A separate local EXPLAIN ANALYZE grouping 30 milestone rows by project and status took 0.021 ms execution and 0.108 ms planning under the migration role.

| Request | Queries | Accumulated ms | Response bytes |
|---|---:|---:|---:|
| Dashboard | 18 | 13.566 | 2905 |
| Projects | 9 | 1.220 | 1046 |
| Message history | 14 | 6.746 | 10926 |
| Notifications | 9 | 3.805 | 2430 |
| First message POST | 24 | 10.497 | — |

Vite production gzip sizes in kB including the separate React chunk were 101.38 JS and 10.44 CSS for Client, 103.37 JS and 9.94 CSS for Studio. The two local font files total 52.40 kB.

[Browser samples](screenshots/p002/portfolio-checks.json) measure navigation start through visible Today and a Projects click through the last expected row or empty state on the Vite dev server. One initial observation per engine and dataset at 1440 px. Subsequent width checks reuse those times. They are elapsed test timings including automation overhead.

| Browser | Projects | Ready ms | Click to list ms |
|---|---:|---:|---:|
| chromium | 0 | 74 | 40 |
| chromium | 1 | 96 | 41 |
| chromium | 10 | 98 | 63 |
| chromium | 100 | 151 | 95 |
| firefox | 0 | 226 | 83 |
| firefox | 1 | 113 | 34 |
| firefox | 10 | 115 | 58 |
| firefox | 100 | 158 | 121 |
| webkit | 0 | 101 | 118 |
| webkit | 1 | 95 | 40 |
| webkit | 10 | 119 | 1454 |
| webkit | 100 | 139 | 141 |

Investigate the WebKit 1454 ms outlier and repeat with production bundles, mobile CPUs and frame/interaction metrics. Prioritize dashboard round trips, history authorization queries, pool contention and repeated reloads on event bursts. Keep the current hooks and pgx queries while testing changes against these runs. A TanStack Query or sqlc migration has no demonstrated latency benefit here. Any future cache must separate actor, tenant and project and invalidate on revocation.
