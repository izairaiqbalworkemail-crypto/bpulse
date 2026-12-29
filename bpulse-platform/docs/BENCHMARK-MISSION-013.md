# Mission 013 benchmark record

Local measurements on 29 December 2026. Not a capacity claim for customers in another region.

## Conditions

| Factor | Value |
| --- | --- |
| Machine | Apple M3 Max, 14 cores, 36 GB |
| OS | macOS, load averages during the recorded runs about 18–30 |
| API | one local process, pool `pool_max_conns=40` |
| Database | PostgreSQL 17.9 on `127.0.0.1:5432`, `max_connections=100`, `shared_buffers=128MB` |
| Auth | one seeded client session, plus a staff session for the mixed review read |
| Duration | 8 seconds per level, mixed warmup 2 seconds |
| Repeats | 2 warm-read, 2 mixed after the machine was otherwise quiet of rehearsal work |

The originally reported warm-read p95 figures were 8.9 ms, 78 ms and 389 ms at 10, 100 and 500 users. Those figures were not reproduced on this host during Mission 013.

## Warm authenticated reads

Paths: `/api/v1/workspace/overview`, `/api/v1/projects`, `/api/v1/conversations`.

### Repeat 1

| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | API RSS MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 10 | 8045 | 1004 | 8.3 | 20.2 | 27.4 | 114.0 | 0 | 20→23 |
| 100 | 7785 | 968 | 86.5 | 245.5 | 415.2 | 953.1 | 0 | 23→35 |
| 500 | 6435 | 715 | 635.5 | 1227.5 | 1429.6 | 1665.5 | 0 | 35→62 |

### Repeat 2

| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | API RSS MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 10 | 6621 | 825 | 9.3 | 29.2 | 52.9 | 96.4 | 0 | 60→49 |
| 100 | 7203 | 893 | 93.1 | 278.3 | 431.8 | 895.4 | 0 | 49→48 |
| 500 | 7136 | 851 | 556.8 | 930.4 | 1092.8 | 1385.4 | 0 | 48→62 |

## Mixed authenticated workload

Reads: overview, projects, conversations, notifications, knowledge, and periodic staff review queue. Up to 25 SSE connections held open.

### Clean repeat 1

| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | API RSS MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 10 | 11506 | 459 | 5.6 | 15.6 | 25.0 | 169.7 | 0 | 62→26 |
| 100 | 11952 | 477 | 48.8 | 164.7 | 291.9 | 850.0 | 0 | 38→33 |
| 500 | 12154 | 482 | 298.9 | 646.5 | 813.2 | 1294.0 | 0 | 42→62 |

### Clean repeat 2

| VUs | requests | req/s | p50 ms | p95 ms | p99 ms | max ms | errors | API RSS MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 10 | 10582 | 423 | 5.5 | 19.5 | 39.3 | 123.5 | 0 | 62→18 |
| 100 | 8319 | 332 | 66.7 | 255.1 | 461.9 | 739.5 | 0 | 39→27 |
| 500 | 11968 | 474 | 310.6 | 697.1 | 826.7 | 1189.8 | 0 | 43→65 |

The mixed script’s req/s uses wall time that is longer than the 8-second sample window. Compare latency and errors, not that throughput column, with the warm-read table.

A mixed run that overlapped the migration rehearsal is discarded. Its 100-user p95 was 692.6 ms and its 500-user p95 was 2545.8 ms.

## Before and after

Earlier Mission 013 baseline on this same host, before the `last_seen_at` write throttle and the pool increase:

| VUs | Approximate warm-read p95 |
| ---: | ---: |
| 10 | 30 ms |
| 100 | 294 ms |
| 500 | 952 ms |

The later repeats above are better at 10 users and still outside the original 100 and 500 targets. Repeat-to-repeat variance remains large because the laptop was not idle.

## Targets

| Objective | Target | Measured here | Verdict |
| --- | --- | --- | --- |
| Ordinary warm read | p95 ≤ 50 ms | 16–29 ms at 10 users; 165–278 ms at 100; 647–1228 ms at 500 | met only at 10 |
| Errors | 0 | 0 on recorded runs | met |
| Browser, Fast 3G and 4× CPU | record honestly | Today 14652 ms, workroom 16175 ms | measured, not a production claim |

## Reproduce

From `bpulse-platform/`, with a local client session token in `BENCH_TOKEN`:

```bash
DURATION_MS=8000 LEVELS=10,100,500 node scripts/loadtest.mjs
DURATION_MS=8000 WARMUP_MS=2000 LEVELS=10,100,500 BENCH_STAFF_TOKEN=... node scripts/bench-mixed.mjs
```

Both scripts refuse a non-local base URL.
