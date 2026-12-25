# EXECUTION LOG

Append-only. One entry per bounded mission. Each entry names the objective, what
changed, the evidence and what remains.

---

## 2026-12-25 · Workstream Zero — protect revenue

**Objective.** Find out whether a production enquiry is stored, delivered and
visible. Repair what can be repaired without destroying data.

**Found.**

- The production `DATABASE_URL` points at Supabase project
  `wrroomyrbcghcqzundvz`, which is deleted (NXDOMAIN).
- `UPSTASH_REDIS_REST_URL` points at a deleted Upstash instance (NXDOMAIN).
- Resend accepts the key but refuses to send: `bpulse.dev` is not verified.
- The intake route caught the database failure, wrote the brief to a JSONL file
  on the serverless disk and returned `ok: true`. That file is wiped when the
  instance is recycled. Every enquiry was reported as received and then lost.
- The database error log included the full brief — name, email and message — in
  the Vercel log drain.
- Analytics is disabled in production by `NEXT_PUBLIC_ANALYTICS_DISABLED=1`.
- The Ads tag is inert (no id) and the claim returns 503 (no Redis).

**Changed.**

- `src/lib/intake/outcome.ts` — the durable-storage decision, as a tested pure
  function.
- `src/app/api/contact/route.ts` — returns 503 when neither the database nor a
  delivered email holds the brief; the local JSONL write is now dev-only; the
  error log carries only the reason, never the brief.
- `docs/growth/` — the master documentation set, consolidating the existing
  research.

**Evidence.**

- Live production: `POST /api/contact` → `503` with the studio address.
- Live production: the brief text is absent from the log drain after a failed
  write.
- Production build + browser run with a dead database and an invalid Resend key:
  the error appears and the URL never becomes `/thank-you`.
- 262 tests, typecheck, lint, build, 129/129 audit.

**Release.** `73744de` (intake honesty) and `dc1475e` (log hygiene).

**Remains.** The owner steps in `OWNER-BLOCKERS.md` §0. Until they are done, the
site cannot receive an enquiry.

---

## 2026-12-25 · Workstream Zero — the second pass

**Objective.** Check the other database-dependent flows for the same silent-loss
defect.

**Found.**

- `/match` returned **500 to every visitor**. The match store fell back to a
  JSONL file on the serverless disk, which is read-only on Vercel, so the
  fallback threw `EROFS`. The free tool has been broken since the database was
  deleted.
- The contact fix was incomplete: drizzle appends the full parameter list to the
  failed-query **message**, so logging `err.message` still wrote the brief to the
  log drain. The earlier canary check had missed it because the request hit the
  previous deployment.
- `/read` fails loudly, which is correct: a read is only useful as a durable
  link.

**Changed.**

- `src/lib/intake/log-error.ts` — `safeDbError` strips everything from
  `params:` onward.
- Every database error log now uses it: contact, read, match, the match and read
  stores, the report rollup, the conversion claim and the studio magic link.
- `src/lib/match/store.ts` — the local fallback is dev-only; production returns
  the computed result.
- `src/lib/read/store.ts` — production throws, so the route fails loudly.
- `src/lib/intake/local-store.ts` — `saveLocalSubmission` refuses to run outside
  development.

**Evidence.**

- Local production build with a dead database: `/api/match` 200 with results,
  `/api/read` 500, `/api/contact` 503.
- Canary run: the brief text, the params list and the email address are all
  absent from the log.
- Production: `/api/match` 200, `/api/read` 500, `/api/contact` 503, no leaks.
- 269 tests, typecheck, lint, build.

**Release.** `ae612fb` (log hygiene everywhere) and `5d547e0` (the match fix).

---

## 2026-12-25 · Documentation consolidation

**Objective.** One source of truth for growth research.

**Changed.** The research data moved into `docs/growth/` under the names the
mission requires: `KEYWORD-INTELLIGENCE.csv`, `AI-SEARCH-BENCHMARK.csv`,
`AUTHORITY-OPPORTUNITIES.csv`. References across `docs/` were updated. No data
was rewritten or invented.

**Remains.** `COMPETITOR-INTELLIGENCE.csv`, `BUYER-PROBLEMS.csv` and the market
research are thinner than the mission asks for. They are marked as partial
rather than padded.
---

## 2026-12-25 · Revenue infrastructure certification

**Objective.** Make the studio commercially operational: restore the database,
certify the enquiry workflow, enable analytics, and prove it in production.

**Found.**

- The old Supabase project `wrroomyrbcghcqzundvz` is **deleted**, and no backup
  exists in the account. The only other project, `scout`, is Relay's growth CRM
  and has none of our tables. The data is unrecoverable.
- The replacement project's pooler is on **`aws-1`**, not `aws-0`. The `aws-0`
  host answers `tenant/user ... not found`, which reads like a deleted project
  but is only the wrong host. This cost about an hour.
- Migrations must use the **session** pooler (5432); the app uses the
  **transaction** pooler (6543) with `prepare: false`.
- Analytics was enabled but recorded nothing, for two reasons: the CSP allowed
  only `'self'`, so both scripts were requested and then blocked; and the page
  event fired before Umami defined `window.umami`, so it was dropped.
- Umami Cloud serves the script from `cloud.umami.is` but posts to
  `gateway.umami.is`. PostHog needs its `<region>-assets` host in both
  `script-src` and `connect-src`.
- `public/team/moiz.jpeg` became unreadable (`Operation not permitted`, a macOS
  ACL). The build failed on it. Restored from git.

**Changed.**

- Supabase project `ntglvmqykbbpwfabhkin` created; all 7 migrations applied.
- `DATABASE_URL` set in Vercel production to the transaction pooler.
- `NEXT_PUBLIC_ANALYTICS_DISABLED=0`.
- `next.config.ts` — analytics origins added to the CSP at build time, only when
  analytics is enabled and the key is set.
- `src/lib/analytics/public.ts` — queue events until Umami is ready.
- `src/app/api/status/route.ts` — readiness probe, booleans only, 30 s cache.
- `scripts/seo.mjs` — crawler exclusion narrowed to the known Cloudflare path.

**Evidence.**

| Check | Result |
|---|---|
| `/api/status` | `database: true` |
| `/api/contact` | 200, `stored: "database"`, row in the table |
| Duplicate `requestId` | same id, **1 row** |
| `/match` | 200, event stored |
| `/read` | stored, then 503 (email cannot send) |
| Admin routes without a session | 404 |
| Claim with Redis down | `first: false` (fails closed) |
| Briefs in the log drain | 0 occurrences |
| Ads tag | absent on `/` and `/thank-you` |
| Analytics | `window.umami` and `window.posthog` initialised, `POST gateway.umami.is/api/send`, zero CSP violations |

**Remains.**

- Resend domain verification (owner, needs Cloudflare DNS).
- Upstash Redis (owner).
- Search Console and Bing evidence (owner).

**Release.** `ecdecca`.

---

## 2026-12-25 · Recovery category — publish the method

**Objective.** Give the recovery category something a buyer can check before
paying, and publish genuine evidence rather than another claim.

**Changed.**

- `/check` gains "What the five days look for": the twenty-one conditions the
  audit recognises, grouped into the four lanes the report reads them in. It
  reuses the existing findings list and split layout, so the page keeps its
  shape. The copy says plainly that this is the vocabulary, not a diagnosis.
- Two recovery studies join `/work`: **The Enquiry Path** and **The Measurement
  Path**. Both are first-party, because the studio's genuine recovery evidence is
  its own systems and a client recovery needs the client's permission. Each is
  labelled an engineering study with the standing note.
- `RECOVERY-DISTRIBUTION.md` — the ethical distribution plan.
- The weekly scorecard gains the recovery metrics.

**Evidence.**

| Check | Result |
|---|---|
| `/check` rubric | live, four lanes, twenty-one conditions |
| `/work/enquiry-path` | 200, labelled an engineering study |
| `/work/measurement-path` | 200, labelled an engineering study |
| Sitemap | 131 URLs (was 129) |
| IndexNow | 14 submitted after the deploy, 0 failed |
| Before/after screenshots | `docs/screenshots/check-recovery/`, 0px overflow at 1440 and 390 |

**Remains.** Client recovery studies need a client's written permission. The
distribution has not been run: no pitch has been sent.

**Release.** `50e61cd`.
