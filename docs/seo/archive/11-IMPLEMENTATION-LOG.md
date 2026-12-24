> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 11 · Implementation log

**Date:** 24 Dec 2026
**Branch:** `main` (uncommitted — nothing pushed, deployed or deleted)

---

## 1. New files

| File | What it is |
|---|---|
| `src/app/llms.txt/route.ts` | Machine-readable company index, generated from the content modules |
| `src/components/tools/mvp-cost-logic.ts` | Pure estimator logic; published prices only |
| `src/components/tools/mvp-cost-logic.test.ts` | 6 tests for the estimator (band clamping, first-step choice) |
| `src/components/tools/MvpCostEstimator.tsx` | The calculator UI (client component, accessible fieldsets) |
| `src/components/tools/mvp-cost.module.css` | Its styles (double-bezel, brand tokens, reduced-motion safe) |
| `src/app/tools/mvp-cost/page.tsx` | The tool page: metadata, breadcrumb, FAQ, prices, links |
| `src/app/tools/mvp-cost/page.module.css` | The page layout |
| `src/app/tools/mvp-cost/opengraph-image.tsx` | Its 1200×630 share image |
| `docs/seo/00…12` | This documentation set (13 files) |

## 2. Changed files

| File | Change |
|---|---|
| `src/app/robots.ts` | Added explicit `Allow: /` groups for 10 documented AI-search crawlers |
| `src/lib/seo.ts` | Added `/tools/mvp-cost` to `staticPublicRoutes` |
| `src/content/seo-copy.ts` | Added the title, description, h1, intro and 3 FAQs for `/tools/mvp-cost` |
| `src/content/knowledge.ts` | Added the tool to the site-search index |
| `src/components/pulse/nav/model.ts` | Added the tool to the footer links (prevents an orphan) |
| `src/app/standard/page.tsx` | `buildMetadata` → `metadataFor("/standard")` |
| `src/app/demo/page.tsx` | `buildMetadata` → `metadataFor("/demo")`; removed the now-unused `pageFrame` import |
| `src/app/careers/page.tsx` | `buildMetadata` → `metadataFor("/careers")` |
| `src/app/notices/page.tsx` | `buildMetadata` → `metadataFor("/notices")` |
| `src/app/security/page.tsx` | `buildMetadata` → `metadataFor("/security")` |
| `src/app/match/page.tsx` | `buildMetadata` → `metadataFor("/match")` |
| `src/app/direct/page.tsx` | `buildMetadata` → `metadataFor("/direct")` |
| `src/app/legal/page.tsx` | `buildMetadata` → `metadataFor("/legal")` |
| `src/app/legal/data/page.tsx` | `buildMetadata` → `metadataFor("/legal/data")`; removed the now-unused `pageFrame` import |
| `src/app/direct/[slug]/page.tsx` | `generateMetadata` now uses `directSeo(person)` instead of a hand-written description |

## 3. Why

- **The 20 descriptions** were the one real, reproducible defect found in the
  repository. The copy was written and tested but not used on those pages.
- **The tool** is the highest-value missing asset the studio can evidence
  without inventing anything: every output comes from the published ladder.
- **The AI-search groups and `/llms.txt`** make the crawler policy explicit and
  give answer engines a factual summary.
- **The docs** are required and let a fresh agent resume.

## 4. Verification

- `pnpm typecheck` clean; `pnpm lint` clean; `pnpm test` 237 passed; `pnpm build` succeeded.
- Production crawl: 118/118 URLs 200, one `<h1>` each, canonical matches,
  descriptions 120–158, no duplicate titles. See `09-TEST-RESULTS.md`.

## 5. Not done

- Nothing was committed, pushed or deployed.
- No accounts were created and no outreach was sent.
- No analytics tracker was added (the existing one was audited only).
- No content was published under `/guides` (proposal only).
- No performance or mobile measurement was run.

## 6. Round 2 — the next level

**New files**

| File | What it is |
|---|---|
| `src/content/guides.ts` | Three long-form guides (800+ words each), authored, dated, with takeaways and FAQs |
| `src/content/guides.test.ts` | Quality gate: unique slugs, real authors, ≥500 body words, ≥3 FAQs, related page is public, valid dates |
| `src/app/guides/page.tsx` | The hub: `CollectionPageJsonLd` + breadcrumb |
| `src/app/guides/[slug]/page.tsx` | The article: `ArticleJsonLd` + `BreadcrumbList` + `FAQPageJsonLd` |
| `src/app/guides/opengraph-image.tsx`, `src/app/guides/[slug]/opengraph-image.tsx` | Share images (hub + one per guide) |
| `src/app/guides/guides.module.css` | Hub and article styles |
| `src/app/start/faq.module.css` | The start-page FAQ styles |
| `docs/seo/13-GROWTH-MODEL.md` | Page-by-page findings, competitive patterns, funnel math, backlog |

**Changed files**

| File | Change |
|---|---|
| `src/lib/seo.ts` | `/guides` in `staticPublicRoutes`; `guides` in `imageSections` |
| `src/content/seo-copy.ts` | `/guides` copy, `guideSeo()`, `/guides/{slug}` lookup |
| `src/app/sitemap.ts` | Guides in the sitemap, priority 0.8 |
| `src/lib/JsonLd.tsx` | New `ArticleJsonLd` helper |
| `src/lib/social-card.tsx` | `guideCard()`, `/guides` panel/label/accent |
| `src/content/knowledge.ts` | Guides in the site-search index |
| `src/components/pulse/nav/model.ts` | Guides in the footer |
| `src/app/start/page.tsx` | Renders the three published FAQs + `FAQPageJsonLd` |
| `src/app/direct/[slug]/page.tsx` | Adds a "What {name} works on" section (focus + stack) — 285 → ~824 words |

**Result**

- Sitemap **118 → 122** (hub + 3 guides).
- Tests **237 → 242** (guides quality gate).
- `/direct/{person}` is no longer a thin cluster; each page is differentiated by
  its own focus and stack.
- `/start` gains visible FAQs and FAQ rich-result eligibility.

## 7. Round 3 — the new identity

**The mark changed.** The old "b with a play-button bowl and a green cursor"
became a lowercase b whose bowl is a crescent, with an orange dot in the
counter, on a blue tile.

- One drawing, `src/lib/mark.ts`, used by the React `Logo` and the share-card
  `Mark`.
- `scripts/render-identity.mjs` regenerates every brand asset from that drawing:
  `icon.svg`, `favicon.png`, `apple-icon.png`, `logo.png`, the mark, the avatar,
  both lockups, both LinkedIn covers and the social card.
- Verified: the new path renders in the nav and footer, the old glyph is gone,
  and every brand asset returns 200.

## 8. Reverting

Every change is a new file or a targeted edit. To revert, `git checkout -- src`
and delete the new files and `docs/seo`. Nothing touches data, schema, auth or
external services.