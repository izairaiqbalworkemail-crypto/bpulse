> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 13 · The next level: page-by-page, patterns, and the growth model

**Date:** 24 Dec 2026
**This document answers three questions:** what did the page-by-page audit find,
how do the sites that win this category build it, and what is the measurable
loop that compounds.

---

## 1. What "100%" can and cannot mean

Nobody can promise a ranking, a number of leads, or "100% of the market". Anyone
who does is selling something. What can be made mathematical is the **system**:

> More indexed pages that answer real questions × more independent references ×
> a higher share of visitors who take the next step = more qualified leads.

Each factor is measurable. The plan below moves each one, and the audit in
`09-TEST-RESULTS.md` is the baseline.

## 2. The page-by-page audit (24 Dec 2026)

Method: production build, fetch every sitemap URL, extract title, description,
canonical, `<h1>`, heading counts, word count, internal links, in-degree, images
without `alt`, and JSON-LD types.

### 2.1 What is healthy

| Check | Result |
|---|---|
| URLs | 122 |
| Non-200 | 0 |
| Exactly one `<h1>` | 122 / 122 |
| Canonical = sitemap URL | 122 / 122 |
| Description 120–158 chars | 122 / 122 |
| Duplicate titles | 0 |
| Images without `alt` | 0 |
| Pages with no JSON-LD | 0 |

### 2.2 What the audit found

| Template | Count | Word count | Breadcrumb | Notes |
|---|---|---|---|---|
| Home / index pages | ~15 | 178–247 | missing on 15 | the thin end |
| Capability pages | 11 | 326–~450 | yes | solid |
| Problem services | 6 | ~330+ | yes | solid |
| Industries / technologies | 22 | 247–~450 | yes | hubs are thin |
| Work studies | 29 | 316+ | yes | solid |
| Team profiles | 11 | ~350+ | yes | solid |
| Direct enquiries | 11 | 285 → **824** | yes | was the thinnest; fixed |
| Guides | 4 | 800+ | yes | new |
| Tool | 1 | ~400 | yes | new |

### 2.3 The three real gaps

1. **Thin hubs.** `/legal` (178 words), `/demo` (209), `/start` (225, now with an
   FAQ), `/industries` (247). A hub should teach the category, not just list it.
2. **Missing breadcrumbs on 15 top-level pages.** Low impact on its own, but it
   is the one structured-data gap left.
3. **Weak in-links to `/direct/{person}`.** In-degree was 1 per page. The pages
   are now richer, but they still need links from `/team/{person}` and from the
   studies each person is credited on.

## 3. How the sites that win this category build it

From the searches in `02-COMPETITOR-RESEARCH.md` and the pages read:

| Pattern | What the winners do | bpulse's move |
|---|---|---|
| **One page per intent** | Every service, industry and stack gets its own page with the same skeleton and different evidence | Already true; keep it |
| **Published price** | The productised MVP tier publishes $3,990–$14,999; most agencies hide it | bpulse already publishes; say it more loudly |
| **Cost guides** | Dozens of "how much does an MVP cost" guides rank | The new `/guides` + `/tools/mvp-cost` |
| **The audit product** | Few sell a fixed verdict on an existing codebase | `/check` is the wedge; put a sample report above the fold |
| **Named authors** | Guides carry a person, not a logo | Each guide links a `/team/{id}` author |
| **Comparison tables** | The winners put scope side by side | The pricing ladder and the tool's assumptions |
| **Directory + GBP** | Lahore studios live on Clutch/GoodFirms/Google | Owner action, `12-REMAINING-ACTIONS.md` |
| **Case studies** | Named clients and numbers | Only with written permission; studies are the honest version |
| **Internal linking** | Hub → detail → service → contact | Strengthen `/direct` and the guides |
| **Structured data** | FAQ, Breadcrumb, Article, Service | Added Article/FAQ/Breadcrumb to guides and `/start` |

## 4. The funnel math (leading indicators)

The number that matters is **organic qualified leads**. It is the product of
four measurable things:

```
organic leads = indexed answering pages
              × impressions per page
              × click-through rate
              × lead conversion rate
```

None of these is a secret. Each has a dashboard:

| Factor | Where to read it | Healthy direction |
|---|---|---|
| Indexed answering pages | GSC → Page indexing | Up, with no thin pages |
| Impressions per page | GSC → Queries, grouped by landing page | Up on the P1 themes |
| Click-through rate | GSC → Pages, CTR by query | 5–10% on non-branded, page-level |
| Lead conversion rate | Umami events ÷ organic sessions | Up as pages get clearer |

The CTR figures are **industry-typical ranges, not bpulse data**. Replace them
with the GSC numbers after deploy.

### 4.1 The compounding loop

```
publish a guide / tool
   → it answers a query
   → it ranks (weeks, not days)
   → it earns a link or a citation
   → the domain gains authority
   → the next page ranks faster
   → a visitor becomes a brief
   → the brief becomes a real case study (with permission)
   → the case study earns the next link
```

This is why the plan is a publishing cadence, not a one-off. The technical work
in this session makes each loop cheaper; the loop itself is the growth.

### 4.2 A worked, honest example

Assume (illustrative, replace with real data):

- 20 answering pages indexed, 200 impressions each = 4,000 impressions/month.
- 5% CTR = 200 organic sessions.
- 4% lead rate = 8 organic leads/month.

Double the answering pages and hold the rest: ~16 leads. Raise the lead rate to
6%: ~12 on the original 20 pages, ~24 at 40. **The levers multiply.** This is the
whole argument for depth over tricks.

## 5. Prioritised backlog (effort vs impact)

### P0 — now, no external access

| # | Work | Why | Where |
|---|---|---|---|
| 1 | Add breadcrumbs to the 15 top-level pages | Completes structured data | each `page.tsx` |
| 2 | Link `/direct/{person}` from `/team/{person}` and credited studies | Fixes in-degree 1 | `team/[slug]`, `work/[slug]` |
| 3 | Enrich `/industries` and `/legal` with a "how to read this" section | Thin hubs | `IndustryIndex`, `legal/page.tsx` |
| 4 | Add a sample report above the fold on `/check` | The wedge product | `check/page.tsx` |
| 5 | Add the second free tool (AI readiness or build-vs-buy) | Another linkable asset | new route |

### P1 — next 30 days

| # | Work | Why | Where |
|---|---|---|---|
| 6 | Publish 3 more guides (topics 2, 3, 4 in `06-CONTENT-STRATEGY.md`) | The compounding loop | `src/content/guides.ts` |
| 7 | Add a dated, real "what our fixed-price MVPs cost" note | Citable original data | new guide |
| 8 | Add author write-ups to `/team/{id}` | Citation and trust | `people2/ProfilePage` |
| 9 | Wire the audit script into CI as a test | Regression gate | `scripts/` + `vitest` |
| 10 | Measure PageSpeed on the 5 key templates | Core Web Vitals | PageSpeed Insights |

### P2 — 30–90 days

| # | Work | Why |
|---|---|---|
| 11 | Claim Clutch, GoodFirms, GBP, LinkedIn | The head-term route |
| 12 | One talk, two publication pitches | Earned links |
| 13 | Publish the studio's OSS | Technical authority |
| 14 | Run the 50-question AI benchmark monthly | AI citations |

## 6. The cadence

- **Weekly (30 min):** GSC queries, Umami organic leads, new impressions.
- **Monthly (2 h):** one guide or tool improvement; one authority action; the AI
  benchmark; update `CONTENT_UPDATED` if content changed.
- **Quarterly:** re-run the page-by-page audit, re-rank the backlog, decide what
  to delete.

## 7. What will not be done

- No page per city, keyword variant or "X company in Y".
- No bought links, reviews or guest posts.
- No invented statistics, awards or client results.
- No second analytics tool.
- No "100% guaranteed" claim. The loop is the honest version of that promise.