# CURRENT STATE — verified, 25 Dec 2026

This is the resume point. Everything here was measured from this environment on
25 Dec 2026 unless it says otherwise. Where a number is unknown, it says unknown.

---

## 0. Infrastructure recovered (25 Dec 2026, later)

The database is restored and the enquiry workflow is certified. See
`EXECUTION-LOG.md` for the full entry. Current state:

| Check | Result |
|---|---|
| Database | **live** — Supabase project `ntglvmqykbbpwfabhkin`, ap-southeast-1 |
| Migrations | all 7 applied; idempotent on re-run |
| `/api/contact` | **200, `stored: "database"`**; row verified in the table |
| Duplicate prevention | same `requestId` returns the same id; **1 row** |
| `/match` | **200**; event stored |
| `/read` | stored, then **503** because email cannot send |
| Analytics | **certified** — Umami and PostHog execute; `POST gateway.umami.is/api/send` |
| `/api/status` | live readiness probe, booleans only |
| Email delivery | **blocked** — Resend domain `bpulse.dev` is not verified |
| Redis | **blocked** — owner is creating Upstash |

**The pooler host is `aws-1-ap-southeast-1.pooler.supabase.com`, not `aws-0`.**
The old project was on `aws-0`; the new one is on `aws-1`. Using `aws-0` gives
`tenant/user ... not found`, which looks like a deleted project but is only the
wrong host. Migrations must use the **session** pooler (port 5432); the app uses
the **transaction** pooler (port 6543) with `prepare: false`.

---

## 1. The fact that mattered

**Breakthrough Pulse received no enquiries at all** until the database was
restored. Both durable channels were dead, and until 11 Dec 2026 the site told
visitors the opposite. Verified from production logs and a live request:

```
[intake] database write failed
  cause: (ENOTFOUND) tenant/user postgres.wrroomyrbcghcqzundvz not found

[intake] email send failed
  Error: Resend send failed: The bpulse.dev domain is not verified.
```

- The database host did not exist. The Supabase project `wrroomyrbcghcqzundvz`
  is deleted, and **no backup exists in the account** — the only other project,
  `scout`, is Relay's growth CRM and has none of our tables.
- The Resend account accepts the key but refuses to send because `bpulse.dev` is
  not verified in Resend. No email leaves the system.
- Redis is also gone (`innocent-buzzard-135322.upstash.io`, NXDOMAIN), so the
  conversion claim fails closed and rate limiting falls back to a per-instance
  window.

Before commit `73744de` the intake route caught the database failure, wrote the
brief to a JSONL file on the serverless disk, and returned `ok: true`. That file
is wiped when the instance is recycled. **Every enquiry since the database was
deleted was reported as received and then lost.** Nobody could see it.

Now the route returns **503** with the studio address, so the form shows an
error and never a receipt. The database is back, so enquiries are stored again.
The owner fix for email is in `OWNER-BLOCKERS.md` §0.

Two further defects were found and fixed in the same pass:

- **`/match` returned 500 to every visitor.** The match store fell back to a
  JSONL file when the database write failed, and Vercel's filesystem is
  read-only, so the fallback threw `EROFS`. The free tool has been broken since
  the database was deleted. It now returns the result it computed; only the
  studio's record is missing, and it is logged.
- **Every intake path wrote briefs into the log drain.** Drizzle appends the full
  parameter list to a failed-query message, so logging the error wrote the
  visitor's name, email and brief to Vercel logs. `safeDbError` strips it, and
  every database error log now uses it.

---

## 2. Production

| Item | Verified value |
|---|---|
| Live site | `https://www.bpulse.dev` (apex redirects to `www`) |
| Served-code release | **`50e61cd`** |
| Deployment | `bpulse-fuc6gyxhm-zairaiqbals-projects.vercel.app`, Ready, Production |
| Docs HEAD | `dc1475e` + uncommitted growth-doc work |
| Sitemap | **131** public URLs |
| Live audit | **129/129, 0 failures** |
| Internal links | **143 pages, 0 broken, 0 orphans** |
| Tests | **269 passing**, typecheck clean, lint clean, build succeeds |
| IndexNow | key live, state 129 URLs, last run submitted 0 |
| `/thank-you` | 200, `noindex, nofollow, nocache`, not in sitemap, `Disallow` in robots |
| Ads claim | **503** `{ ok:false, reason:"unavailable" }` — Redis and DB both gone |
| Google tag | absent (no `NEXT_PUBLIC_GOOGLE_TAG_ID` set) |
| Analytics | **off** — `NEXT_PUBLIC_ANALYTICS_DISABLED=1` in production, so no Umami script is emitted |
| Enquiries | **not receivable** (see §1) |

`docs/seo/RESULTS.md` holds the before/after measurements. `docs/seo/INDEXNOW.md`
holds the IndexNow mechanics. `docs/seo/ADS-TRACKING.md` holds the Ads flow.

---

## 3. What is genuinely working

- The site builds, deploys, and serves 129 URLs with no audit failures.
- Canonical, sitemap, robots, structured data, breadcrumbs and per-route
  `lastmod` are correct.
- The services hub, both free tools, eight guides and the evaluation-set
  resource are published.
- IndexNow submits new and changed public URLs automatically after each deploy.
- The intake route now fails loudly instead of silently.
- The Ads claim is single-use per submission and fails closed.
- Admin and token routes return 404 without a session.
- The link checker ignores `/cdn-cgi/` links. Cloudflare rewrites every email
  address to that endpoint; it resolves only with Cloudflare's own script, so it
  is not a link on our pages. Excluding it is not hiding a real break.

---

## 4. What is not measured

| Question | Status |
|---|---|
| Which queries bring impressions and clicks? | **Unknown** — no Search Console access |
| Bing impressions and AI citations? | **Unknown** — no authenticated access |
| Which pages get sessions and from where? | **Unknown** — analytics disabled in production |
| Do visitors complete the tools? | **Unknown** — same reason |
| How many enquiries arrive? | **Zero, and the cause is infrastructure** |
| Do answer engines cite bpulse? | **11 of 59 benchmark questions measured**, 0/8 non-branded mentions |
| Which markets buy? | **Unknown** — no market research completed |
| Which competitor moves matter? | **Partial** — see `COMPETITOR-INTELLIGENCE.csv` |

A passing audit is not traction. Nothing in this table is a growth result.

---

## 5. Order of work

1. **Owner: restore intake** (`OWNER-BLOCKERS.md` §0). Nothing else compounds
   while enquiries are lost.
2. **Owner: turn analytics on** and confirm a visit appears.
3. **Owner: verify Search Console** and submit the sitemap.
4. Run the publishing backlog in `CONTENT-BACKLOG.md`, expanding existing pages
   before creating new ones.
5. Run the AI benchmark monthly once an authorised answer engine is available.
6. Weekly: `WEEKLY-SCORECARD.md`, 30 minutes.

---

## 6. Constraints that will bite

- **No paid acquisition.** PKR 0 budget. Every channel must be earned.
- **No fabricated proof.** No invented clients, reviews, rankings, volumes or
  difficulty scores. Unknown stays unknown.
- **No doorway pages.** One strong page satisfies hundreds of variations; the
  keyword corpus is a discovery tool, not a page quota.
- **`NEXT_PUBLIC_*` is inlined at build time.** Changing an env var requires a
  redeploy, not a restart.
- **The database is the business record.** Until it exists, the admin inbox,
  triage, outcomes and the conversion claim cannot work.
- **Cloudflare holds the DNS.** Resend verification needs records added there;
  this environment has no Cloudflare token, so it is an owner step.