# SEARCH BASELINE

**Date:** 26 Dec 2026
**Method:** the site's own crawl (`pnpm seo:audit` against production) and the
authorised search tool. No Search Console or Bing dashboard access exists, so
every impression and query figure below is **not measured** and is not guessed.

---

## 1. Technical coverage — measured, all 131 URLs

| Check | Result |
|---|---|
| URLs returning 200 | **131 / 131** |
| Indexable (`robots` not `noindex`) | **131 / 131** |
| Canonical present | **131 / 131** |
| Canonical is the page itself | **131 / 131** |
| Pages under 150 words | **0** |
| BreadcrumbList present | 130 / 131 (the home page is the one without) |
| Sitemap entries | 131 |
| Audit failures | **0** |

**Indexing is not the problem.** Every public URL is reachable, canonical, and
allowed. There is no technical reason a page cannot rank.

---

## 2. What a search engine actually surfaces — observed

`site:bpulse.dev` returns these surfaces:

| Surface | Note |
|---|---|
| `www.bpulse.dev/` | the home page |
| `www.bpulse.dev/lab` | the proof lab |
| `www.bpulse.dev/legal` | legal and privacy |
| `www.bpulse.dev/technologies/typescript` | a technology page |
| `www.bpulse.dev/guides/mvp-cost` | a guide |
| `www.bpulse.dev/work/enquiry-path` | the new study, indexed quickly |
| `relay.bpulse.dev/` | the Relay product site (separate host) |
| `bpulse.dev/work-with/aneeb` | **stale** — the path is now a 404 |

Two findings:

1. **`/work-with/aneeb` is a stale index entry.** The path is a 404 and the page
   is `noindex`. The apex URL is what was indexed; the apex 308s to `www`. It
   will drop on recrawl, or can be removed in Search Console.
2. **`relay.bpulse.dev` is a live product site**, indexed separately, and it is
   correctly linked from `/products`. A brand asset, not a leak.

---

## 3. Non-branded visibility — measured, and it is zero

Two commercial queries were run through the authorised search tool:

| Query | bpulse in the results |
|---|---|
| `software project recovery audit for unfinished software` | **not present** (8 results examined) |
| `how much does an mvp cost to build` | **not present** (7 results examined) |

Both are clusters the site is built to answer. `/check` publishes the audit
rubric, `/guides/mvp-cost` answers the price question directly, and neither is
visible.

**This is the baseline: technically perfect, commercially invisible.**

---

## 4. What is not measured, and why

| Question | Status |
|---|---|
| Impressions per query | **not measured** — no Search Console access |
| Clicks and CTR | **not measured** — same |
| Indexed URL count from Google | **not measured** — same |
| Which queries already bring impressions | **not measured** — same |
| Bing impressions and AI citations | **not measured** — no Bing access |
| Average position | **not measured** — same |

These are the numbers that would say *where to start*. Without them the work is
prioritised by commercial logic, not by data, and that is stated plainly.

---

## 5. The implication

The site does not need more pages. It has 131 clean, canonical, indexable URLs
and **no non-branded discovery**. Adding pages to a site that no one finds adds
surface, not traffic.

The binding constraint is **authority and distribution**, not content volume:

- No referring domains that matter.
- No third-party mention that a search engine would treat as a signal.
- No directory presence confirmed live.
- No reviews.
- No one linking to the rubric or the studies.

That is why Phase 3 (directories, reviews, editorial, founder distribution) comes
before any new content, and why the publishing backlog stays closed until one
cluster shows movement.

---

## 6. The measurement that would change the plan

Once Search Console is connected, the first three things to read are:

1. **Which queries already bring impressions.** If any do, the page exists and
   the work is ranking, not writing.
2. **Indexed vs submitted.** If a page is submitted and not indexed, that is a
   crawl or quality problem with a specific fix.
3. **The queries that bring clicks but no enquiries.** Those are conversion
   problems, not search problems.

Until then, this file is the baseline, and it says: **zero non-branded
discovery, no technical blocker.**