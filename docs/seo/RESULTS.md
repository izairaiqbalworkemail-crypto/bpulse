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
| Sitemap URLs | 122 | **128** |
| URLs returning 200 | 122 / 122 | **128 / 128** |
| Exactly one `<h1>` | 122 / 122 | **128 / 128** |
| Canonical = sitemap URL | 122 / 122 | **128 / 128** |
| Description 120–158 chars | 122 / 122 | **128 / 128** |
| Duplicate titles | 0 | **0** |
| Pages with `BreadcrumbList` | 107 | **127** (home exempt) |
| Breadcrumb lists with one item | 10 | **0** |
| Pages with no JSON-LD | 0 | **0** |
| Internal links checked | — | **141 pages, 0 broken** |
| Broken assets (images, CSS, JS) | — | **0** |
| Orphan pages | — | **0** |
| Distinct sitemap `lastmod` dates | 1 | **2** (per-route dates) |
| Pages under 120 words | 0 | **0** |

## 2. Content

| Item | Before | After |
|---|---|---|
| Guides | 3 | **7** |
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
| Live audit, all 128 sitemap URLs | **128/128 → 200, 0 failures** |
| Canonical host | `https://www.bpulse.dev` |
| Sitemap | 128 `<loc>` |
| `/services`, `/tools/build-vs-buy`, four new guides | all 200 |
| `BreadcrumbList` on `/services` | present |
| Project cover `/projects/sully.webp` | 200, `image/webp` |
| Apex redirect | one hop to `www` |

## 6. Verification commands

```bash
pnpm typecheck
pnpm lint
pnpm test                 # 253 tests
pnpm build
pnpm seo:audit            # 128 URLs, 0 failures
pnpm seo:links            # 141 pages, 0 broken links, 0 broken assets
pnpm seo:schema           # 0 failures
pnpm seo:sitemap          # 0 failures, 2 distinct lastmod dates
```