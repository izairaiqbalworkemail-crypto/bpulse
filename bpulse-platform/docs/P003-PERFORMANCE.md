# P003 mixed multi-tenant performance

The local candidate `0238cd39324c75ba9c011811ea6dd0a1a5ed7b63` completed 234,760 HTTP operations across three levels. At 500 users it sustained about 4,763 HTTP requests per second and 500 concurrent event streams. The worker completed all 5,849 notification jobs across the run. These are synthetic measurements from one machine.

## Observed latency

All latency columns are p95 milliseconds. HTTP operations include reads and writes. Event latency starts before the send request and ends when the matching event arrives on an independent connection. The author stream is on the replica opposite the write.

| Build | Users | HTTP operations | HTTP/s | Dashboard | History | Notices | Send | Author SSE | Peer SSE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| faa9833 | 10 | 3,751 | 93.6 | 9.66 | 8.37 | 6.51 | 13.80 | 15.31 | — |
| faa9833 | 100 | 37,198 | 927.4 | 13.78 | 11.49 | 9.01 | 18.52 | 22.34 | — |
| faa9833 | 500 | 43,809 | 1,083.0 | 555.16 | 543.48 | 531.87 | 1,037.76 | 1,185.78 | — |
| 0238cd3 | 10 | 3,895 | 97.2 | 4.62 | 4.73 | 3.66 | 8.62 | 10.85 | — |
| 0238cd3 | 100 | 39,470 | 984.2 | 2.54 | 2.27 | 1.97 | 4.12 | 5.50 | 5.53 |
| 0238cd3 | 500 | 191,395 | 4,762.6 | 14.11 | 13.07 | 11.89 | 20.02 | 23.06 | 22.76 |

[Baseline samples](evidence/p003/baseline.json) and [candidate samples](evidence/p003/candidate.json) include p50, p95, p99, counts, per-operation throughput, errors and queue snapshots. At 500 users the candidate's p99 was 43.45 ms on the dashboard, 41.99 ms for history, 38.63 ms for notices, 84.86 ms on send and 92.38 ms to the peer stream.

No HTTP errors, unexpected stream disconnects, missing author events or foreign tenant/thread events were observed. The candidate also received 884 of 884 expected peer events at 100 users and 4,774 of 4,774 at 500. At 10 users, each connected user belonged to a different tenant and the matching peer was offline. Peer latency was added after the baseline. The harness correlates events by resource ID and does not count duplicate event frames.

## Database work

[Request instrumentation](evidence/p003/pool.json) aggregates all three levels across the two APIs, weighted by request count. Counts include transaction control. Timing columns show p95 milliseconds per request. Acquire time measures waiting for a pooled connection. Hold time spans the transaction from acquisition through completion, summed across transactions. Query time includes row consumption and can overlap. These percentiles cannot be added together.

| Route | Median statements before | After | Acquire | Hold | Query |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dashboard | 17 | 15 | 2.620 | 6.163 | 6.149 |
| History | 14 | 10 | 2.793 | 4.610 | 4.591 |
| Notifications | 9 | 8 | 2.592 | 3.606 | 3.602 |
| Send | 24 | 20 | 3.606 | 7.293 | 7.902 |

The dashboard combines project counts and reads the first review with its total. History checks the current participant and project grant in one statement. Notice filtering builds a readable project set for the actor. The message dispatch index scopes fanout to the organization and message. PostgreSQL still enforces RLS. The candidate used `DB_DIRECT_STATEMENT_CACHE=1` on direct connections. The baseline lacks that option. Do not attribute the difference to any single query or enable this setting behind an unverified pooler.

An intermediate trial left 2,864 entries in the outbox. In the candidate the worker promotes up to 500 events per second and checks for idle jobs every 500 ms. After each level's 2.5 second observation period the candidate reported no backlog. The last query confirmed 5,849 completed jobs, zero unrelayed, queued or dead. Its 22 ms elapsed time measures that final check. The baseline left 70 unrelayed entries at the final sample. The tests used local mail files, so provider rate limits and external delivery latency are outside these numbers.

## Reproduction and limits

Use [the workload](../scripts/p003-load.mjs) with an empty loopback PostgreSQL database named `bpulse_p003_load_disposable` and the explicit database comment `bpulse:disposable`. Apply the matching build's migrations. Start two API processes at 127.0.0.1 ports 8311 and 8312 plus a worker with a local mail catcher. Use the restricted app role at runtime and a separate fixture owner in ADMIN_DATABASE_URL. Set ENVIRONMENT to development, P003_DISPOSABLE to 1, P003_SECONDS to 40, P003_OUT to a private output path and the same disposable SESSION_SECRET as the API. Use a fresh database per build.

The generator loads ten organizations, ten projects, 500 users and sessions, 500 two-person conversations, 50,000 messages and 25,000 notifications. It ramps sequentially through 10, 100 and 500 active users for 40 seconds each, with 90–110 ms think time and one write per 40 operations. Each level reuses the earlier data. Different cache warmth and host scheduling can make later levels faster. Throughput is closed loop. Both builds ran on local PostgreSQL 14 with replica processes on one host. The baseline and candidate include different worker implementations and SQL execution modes. These short runs do not establish long-duration stability, replica failover, provider capacity or hosted service levels.
