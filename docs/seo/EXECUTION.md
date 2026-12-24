# EXECUTION · running record

**Started:** 25 Dec 2026
**Rule:** every item records what was found, what changed, the file, and the
verification. Nothing is marked done on the strength of a build alone.

---

## Workstream 0 — baseline

| # | Finding | Action | Evidence |
|---|---|---|---|
| 0.1 | 242 tests, clean typecheck/lint/build | none — baseline held | `BASELINE.md` §2 |
| 0.2 | 122/122 local crawl clean | none | `BASELINE.md` §2 |
| 0.3 | 29/29 live sample clean | none | `BASELINE.md` §2 |
| 0.4 | No CI, crawl script in temp dir | `scripts/seo.mjs` + `.github/workflows/seo.yml` | `pnpm seo:*` |

## Workstream 1 — the missing commercial hub

| # | Finding | Action | Evidence |
|---|---|---|---|
| 1.1 | "Services" was a nav label pointing at `/missions`, which is organised by discipline. No page answered "software development services". | Built `/services`: 7 service lines in buyer language, each grounded in a capability, a mission, a study and a published price. Nav "Services" now points there; `/missions` stays the discipline view. | `src/content/services.ts`, `src/app/services/page.tsx`, `src/content/services.test.ts` |
| 1.2 | The nav label and the page disagreed. | Nav item `href` changed to `/services`; `/missions` added to `owns`. | `src/components/pulse/nav/model.ts` |

## Workstream 2 — structured data

| # | Finding | Action | Evidence |
|---|---|---|---|
| 2.1 | 15 fixed pages had no `BreadcrumbList`; 10 had a one-item list. | One `Trail` component renders the visible trail and the markup from one list. `BreadcrumbJsonLd` now prepends Home, so no page emits a one-item list. | `src/components/Trail.tsx`, `src/lib/JsonLd.tsx` |
| 2.2 | Breadcrumb markup did not match the visible crumb on the engagement pages. | `/check`, `/read`, `/session`, `/first-slice`, `/second-chair` now mark up Home → Pricing → page, matching the visible "Pricing / X". | those five `page.tsx` files |
| 2.3 | Duplicate `BreadcrumbList` blocks on `/services`, `/pricing`, `/about`, `/contact`. | Removed the standalone block where `Trail` already emits one. | those four `page.tsx` files |

## Workstream 3 — thin pages

| # | Finding | Action | Evidence |
|---|---|---|---|
| 3.1 | `/industries` 248 words, `/legal` 178, `/demo` 209. | Added `ProseSection` and real sections: how to read the index, what the industries share, what the register covers, what the sample is. No filler, no claims. | `src/components/ProseSection.tsx`, the three pages |

## Workstream 4 — tools

| # | Finding | Action | Evidence |
|---|---|---|---|
| 4.1 | One free tool. | Built `/tools/build-vs-buy`: hire, studio or buy, compared per unit of scope, with the assumptions and the exclusions listed. | `src/components/tools/build-vs-buy-logic.ts` + test, `src/app/tools/build-vs-buy/page.tsx` |

## Workstream 5 — guides

| # | Finding | Action | Evidence |
|---|---|---|---|
| 5.1 | Three guides; no page on cost, hiring in Pakistan, evaluating an agency, or discovery. | Added four guides, each grounded in the published ladder, the contracts or the studio's own process. | `src/content/guides.ts` |

## Workstream 6 — monitoring

| # | Finding | Action | Evidence |
|---|---|---|---|
| 6.1 | No `pnpm seo:*` scripts, no CI. | `scripts/seo.mjs` with audit, links, metadata, schema, sitemap and report; `pnpm seo:*`; a GitHub workflow that runs typecheck, lint, tests, build, audit and links. | `scripts/seo.mjs`, `.github/workflows/seo.yml` |

## Workstream 7 — sitemap honesty

| # | Finding | Action | Evidence |
|---|---|---|---|
| 7.1 | Every URL shared one `lastmod`. | Per-route dates: a written map for fixed pages, `guide.updated` for guides, `document.updatedAt` for legal documents. | `src/app/sitemap.ts` |

## Workstream 8 — performance

| # | Finding | Action | Evidence |
|---|---|---|---|
| 8.1 | `/work` LCP 4.5 s on mobile throttling; the hero cover was a 554 KB PNG. | Converted the project covers to WebP at 1200 px (3.5 MB → 0.3 MB) and served them through `projectImage`. | `scripts/optimize-project-images.mjs`, `src/lib/project-image.ts` |
| 8.2 | Remaining `/work` cost is render-blocking CSS. | Not taken: it is a structural change and would risk the design. Recorded in `RESULTS.md`. | — |

## Workstream 9 — research

| # | Finding | Action | Evidence |
|---|---|---|---|
| 9.1 | No competitor, keyword or authority research in the repo for this run. | Three parallel research passes produced the competitor set, the keyword map and the authority plan. | `docs/seo/COMPETITOR_RESEARCH.md`, `CONTENT_GAPS.md`, `COMMERCIAL_OPPORTUNITIES.md`, `keyword-map.csv`, `KEYWORD-RESEARCH.md`, `AUTHORITY_PLAN.md`, `outreach-opportunities.csv` |
| 9.2 | No AI-visibility instrument. | 59-question benchmark, marked unmeasured. | `docs/seo/AI_VISIBILITY.md`, `ai-benchmark.csv` |

## Workstream 10 — deploy

| # | Finding | Action | Evidence |
|---|---|---|---|
| 10.1 | — | Committed and deployed `2812cd0`, `6b88e90`, `1310ba0`; aliased to `https://www.bpulse.dev`. | Live audit 129/129, 0 failures; new routes 200; canonical correct. |