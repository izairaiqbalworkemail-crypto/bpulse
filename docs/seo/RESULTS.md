# RESULTS · before and after

**Date:** 25 Dec 2026
**Method:** clean `main` at `f7921c0` before; the working tree after. Local
production build, `node scripts/seo.mjs`, Lighthouse 13.9.1 with the installed
Chrome, mobile throttling (`--preset=perf`). Lab numbers only; no field data was
available.

---

## 1. Technical SEO

| Check | Before | After |
|---|---|---|
| Sitemap URLs | 122 | **129** |
| URLs returning 200 | 122 / 122 | **129 / 129** |
| Exactly one `<h1>` | 122 / 122 | **129 / 129** |
| Canonical = sitemap URL | 122 / 122 | **129 / 129** |
| Description 120–158 chars | 122 / 122 | **129 / 129** |
| Duplicate titles | 0 | **0** |
| Pages with `BreadcrumbList` | 107 | **128** (home exempt) |
| Breadcrumb lists with one item | 10 | **0** |
| Pages with no JSON-LD | 0 | **0** |
| Internal links checked | — | **143 pages, 0 broken** |
| Broken assets (images, CSS, JS) | — | **0** |
| Orphan pages | — | **0** |
| Distinct sitemap `lastmod` dates | 1 | **2** (per-route dates) |
| Pages under 120 words | 0 | **0** |

## 2. Content

| Item | Before | After |
|---|---|---|
| Guides | 3 | **8** |
| Free tools | 1 | **2** |
| Downloadable engineering resource | none | **AI evaluation set template (40 cases, JSONL)** |
| Plain-language services hub | none | **`/services`** (7 service lines) |
| Thin hubs (`/legal`, `/industries`, `/demo`) | 178 / 248 / 209 words | **enriched with real sections** |
| Breadcrumbs on top-level pages | 0 | **15 visible trails + markup** |

## 3. Performance (Lighthouse, mobile throttling, lab)

| Page | Before | After |
|---|---|---|
| `/` | not measured | perf **0.97**, LCP 2.1 s, CLS 0 |
| `/services` | new | perf **0.98**, LCP 1.9 s, CLS 0 |
| `/pricing` | not measured | perf **0.98**, LCP 2.1 s, CLS 0 |
| `/check` | not measured | perf **0.96**, LCP 2.3 s, CLS 0 |
| `/tools/build-vs-buy` | new | perf **0.98**, LCP 1.9 s, CLS 0 |
| `/guides/hire-developers-in-pakistan` | new | perf **0.99**, LCP 1.8 s, CLS 0 |
| `/work` | not measured | perf **0.82 → 0.92**, LCP 4.5 s → **3.1 s** |

The `/work` improvement is the project covers: 3.5 MB of PNG became 0.3 MB of
WebP at the same display width. The remaining cost on `/work` is render-blocking
CSS, which is a structural change and was not taken in this run.

Accessibility is **0.96–1.00** on every measured page; SEO and best-practices are
**1.00** on every measured page.

## 4. What is not measured

- Search Console queries, impressions, CTR, index coverage.
- Bing Webmaster data.
- Field Core Web Vitals (no RUM access).
- AI-search mentions and citations (no authorised tool).
- Conversion rate (no analytics access from this environment).

None of these is claimed. The instruments are in place to collect them.

## 5. Live verification (25 Dec 2026)

| Check | Result |
|---|---|
| Live audit, all 129 sitemap URLs | **129/129 → 200, 0 failures** |
| Canonical host | `https://www.bpulse.dev` |
| Sitemap | 129 `<loc>` |
| `/services`, `/tools/build-vs-buy`, four new guides | all 200 |
| `BreadcrumbList` on `/services` | present |
| Project cover `/projects/sully.webp` | 200, `image/webp` |
| Apex redirect | one hop to `www` |
| `robots.txt` | `*` allows `/`; 11 named search/user agents incl. `Claude-SearchBot` |
| Public author profiles | 11 `Person` blocks, each with `url` and `sameAs` |
| Private routes without a session | `/studio`, `/admin`, `/portal`, `/api/admin/*` → 404 |
| Stale indexed URLs | `/how-we-work`, `/rescue`, `/work/project-*`, `/team/ahmad` → 308 to live pages |
| Umami script in production HTML | **absent** — env vars not set; no sessions are recorded |
| Case studies | Relay, Clipdesk and the studio site render at 390 / 768 / 1440 |

## 6. Activation run (25 Dec 2026)

**Production verified against source.** The served-code commit is `3ea7009`
(the last commit that changes the build). The deployed JavaScript chunks for
`/tools/build-vs-buy` and `/tools/mvp-cost` contain the `tool.completed` event
added in `9ff29bb`, the long-title fix is live on `/work/breakthrough-pulse`,
and the live audit returns **129/129 URLs, 0 failures**. Later commits are
documentation only and are not served.

| Check | Before | After | Method |
|---|---|---|---|
| Production SHA | unknown from the outside | **`3ea7009`** (served-code commit) | deployed chunk contains the commit's event; title fix live |
| Live audit | 129/129 (previous run) | **129/129, 0 failures** | `seo.mjs audit --base=https://www.bpulse.dev` |
| `/work` LCP element | lazy fan cover, `fetchpriority` absent | **eager, `fetchpriority="high"`** | `lcp-discovery-insight` |
| `/work` LCP | **4.8 s** live, perf 0.73 | **3.8 s** live, perf **0.80**; **2.4 s** local, perf **0.95** | Lighthouse, mobile throttling, lab |
| `/work` LCP resource load delay | 2,695 ms | **36 ms** live; **49 ms** local | same run |
| Stale indexed URLs | `/how-we-work`, `/rescue`, `/work/project-*`, `/team/ahmad` → 404 | **308 to live equivalents** | live `curl` + search results |
| AI benchmark | 0 rows measured | **11 / 59** measured, labelled | `AI-SEARCH-BENCHMARK.csv` §Run 1 |
| Non-branded mentions in that sample | — | **0 of 8** | ranked search results, not AI answers |
| Branded mentions in that sample | — | **2 of 3** | brand-01, brand-02 |

The `/work` after-number is measured on the live host after deploy; the local
production build is the lower bound. The mechanism is the part that matters:
the LCP request is discovered in the initial document, is no longer lazy, and
carries the priority hint. The remaining live cost is the 26 KB cover's download
on mobile throttling plus 52 KiB of unused CSS and a 774 ms TTFB; none of those
is a markup change, so they are recorded as the remaining limit.

**Intake certification (code path, not a production post):**

- Every commercial path ends in one form: `/start`, `/contact`, `/read`,
  `/match`, `/direct/{person}`.
- Duplicate posts are deduplicated by `requestId`: a unique database constraint,
  `.onConflictDoNothing`, an existing-row read and a 5-minute cache. A retry
  returns the first submission id and does not send a second email. The read
  endpoint returns the original read token on a retry instead of writing a
  second read.
- Admin and token routes return 404 without a session (`/api/admin/*`,
  `/api/careers/admin/*`, `/studio`, `/admin`, `/portal`).
- A missing Resend key no longer logs the whole submission; the log now prints
  the type and the field count only.

**Docs reconciled.** The old numbered files moved to `docs/seo/archive/` with a
snapshot banner; `docs/seo/README.md` is the index. Competitor, pricing and
exclusivity claims are now bounded to the firms and dates checked, or removed.
The benchmark count was corrected from 50 to the actual **59** (49 non-branded,
10 branded).

## 7. IndexNow (25 Dec 2026)

**Deployment:** `064d60c` (the commit that added the key file and the submission
script). The key file is served from that deployment.

| Check | Result |
|---|---|
| Key file | **HTTP 200**, `text/plain; charset=utf-8`, **32 bytes**, body is exactly the key |
| First submission | **127 URLs** — 100 in batch 1 (**202**), 27 in batch 2 (**200**), 0 failed |
| Filter fix | The first filter wrongly excluded the public `/read` and `/match` pages; corrected |
| Hash fix | Cloudflare re-encodes email links per request; the hash now ignores `data-cfemail` and `/cdn-cgi/l/email-protection#…` |
| Corrected submission | **14 URLs** (12 rehashed, plus `/read` and `/match`), batch **200**, 0 failed |
| State | **129 URLs** with stable hashes |
| Second run | **129 unchanged, 0 changed, 0 submitted** — the deduplication proof |
| Deletion detection | A fixture URL absent from the sitemap was reported as **1 deleted** in a dry run; nothing submitted |
| Excluded | private, token, preview, authenticated, API and non-`www` URLs |
| Log | `docs/seo/reports/indexnow.jsonl`; state `docs/seo/indexnow-state.json` |

The first run submitted 127 because two public pages were filtered out by an
over-broad private-route rule. The rule now distinguishes `/read` and `/match`
(the public pages) from `/read/` and `/match/` (token routes). The second run
submitted the two missing pages and the 12 pages whose hashes changed after the
Cloudflare normalization. The third run submitted nothing.

## 8. Google Ads conversion tracking (25 Dec 2026)

**Deployment:** `977d715`

| Check | Result |
|---|---|
| `/thank-you` | **200**, `noindex, nofollow, nocache`, no canonical |
| Sitemap | 129 URLs, **no `/thank-you`** |
| `robots.txt` | `Disallow: /thank-you` |
| Google tag with no id | **absent** — no third-party request |
| CSP with no id | strict; no Google origins |
| Client redirect in production bundles | `thankYouPath` present on contact, start, direct and first-slice |
| Local browser: enquiry → redirect | `/contact` → `/thank-you?id=<uuid>` |
| Local browser: first claim, no Ads id | `data-conversion="first-unconfigured"` |
| Local browser: refresh | `data-conversion="repeat"` |
| Local browser: test Ads id | **exactly one** conversion event, `send_to: AW-123456789/TESTLABEL` |
| Local browser: refresh with test Ads id | **0** conversion events |
| Local claim twice | `first: true`, then `first: false` |
| Unknown id | `{ ok: false, reason: "unknown" }` |
| Invalid id | HTTP 400 `{ ok: false, reason: "invalid" }` |
| **Production claim** | **503 `{ ok: false, reason: "unavailable" }`** — blocked by stale env, see below |

The live claim is blocked by two stale production variables, not by the
tracking code:

- `DATABASE_URL` resolves to `postgres.wrroomyrbcghcqzundvz`, which is
  **NXDOMAIN** (the Neon project is gone). `vercel logs` shows
  `[conversion] submission lookup failed … ENOTFOUND`.
- `UPSTASH_REDIS_REST_URL` resolves to
  `innocent-buzzard-135322.upstash.io`, also **NXDOMAIN**. The rate limiter logs
  `[rate-limit] check failed, failing open`.

The claim fails closed, so **no conversion is counted** until the owner updates
both values and sets `NEXT_PUBLIC_GOOGLE_TAG_ID` +
`NEXT_PUBLIC_GOOGLE_ADS_LABEL`, then redeploys. The exact steps are in
`OWNER-BLOCKERS.md` §0 and §1.4, and the flow is documented in
`ADS-TRACKING.md`.

No test enquiry was sent to production: with the database down it would not be
stored, and it would email the studio.

## 9. Verification commands

```bash
pnpm typecheck
pnpm lint
pnpm test                 # 259 tests
pnpm test:indexnow        # 4 IndexNow checks
pnpm build
pnpm seo:audit            # 129 URLs, 0 failures
pnpm seo:links            # 143 pages, 0 broken links, 0 broken assets
pnpm seo:schema           # 0 failures
pnpm seo:sitemap          # 0 failures, 2 distinct lastmod dates
pnpm indexnow:dry         # what would change, nothing submitted
```