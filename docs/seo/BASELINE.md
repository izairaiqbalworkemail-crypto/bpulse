# BASELINE · measured before this run

**Date:** 25 Dec 2026
**Method:** clean checkout of `main` at `f7921c0`, local production build, fetch every
URL in the generated sitemap. Live spot checks against `https://www.bpulse.dev`.
Everything below is measured, not estimated. Where a number could not be measured it
says so.

---

## 1. Repository state

| Item | Value |
|---|---|
| Branch | `main` |
| HEAD | `f7921c0` — Align the canonical host with the deployed host |
| Working tree | clean |
| Framework | Next.js 16.3.4 (App Router), React 19, TypeScript, Tailwind v4 |
| Tests | Vitest, 30 files |
| Deploy | Vercel project `bpulse`, aliased to `https://www.bpulse.dev` |

## 2. Verification at the start of this run

| Check | Command | Result |
|---|---|---|
| Types | `pnpm typecheck` | clean |
| Lint | `pnpm lint` | clean |
| Unit tests | `pnpm test` | **242 passed / 30 files** |
| Production build | `pnpm build` | succeeded |
| Local crawl | fetch all sitemap URLs | **122/122 → 200** |
| One `<h1>` | local crawl | **122/122** |
| Canonical = sitemap URL | local crawl | **122/122** |
| Description 120–158 chars | local crawl | **122/122** |
| Duplicate titles | local crawl | **0** |
| Live sample (29 routes) | `curl` against production | **29/29 → 200, one `<h1>`, correct canonical** |
| Live sitemap | `curl` | 122 `<loc>` entries |
| Apex redirect | `curl -L https://bpulse.dev/` | one hop → `https://www.bpulse.dev/` |
| Live canonical host | `curl` | `https://www.bpulse.dev` |

## 3. Content and route inventory

| Group | Count |
|---|---|
| Fixed public pages | 29 |
| Capability pages `/missions/{id}` | 11 |
| Problem services `/missions/{slug}` | 6 |
| Industries | 6 |
| Technologies | 16 |
| Guides | 3 (+ hub) |
| Work studies | 29 |
| Team profiles | 11 |
| Direct enquiry pages | 11 |
| **Total sitemap URLs** | **122** |

Private and never in the sitemap: `/report/`, `/read/[token]`, `/match/[token]`,
`/brief/[token]`, `/careers/diagnostic/`, `/careers/status/`, `/studio`, `/admin`,
`/access`, `/portal`, `/preview`, `/design`, `/api/`, `/search-index.json`.

## 4. Known gaps at the start of this run (measured)

| Gap | Evidence |
|---|---|
| No plain-language services hub | `/missions` is organised by discipline; the head term "software development services" has no page |
| Breadcrumbs missing on top-level pages | 15 fixed pages had no `BreadcrumbList` JSON-LD |
| Thin hubs | `/legal` 178 words, `/demo` 209, `/industries` 248, `/guides` 275 |
| One global `lastmod` | every sitemap entry shares `CONTENT_UPDATED`, so it does not describe per-page change |
| No second free tool | only `/tools/mvp-cost` |
| No automated crawl in CI | no `.github/workflows`, crawl script lived in a temp dir |
| `/direct/{person}` in-degree 1 | only linked from `/team` index |
| Three guides | far below the buyer-question coverage the category needs |

## 5. What could not be measured

- **Search Console / Bing data.** No authenticated access from this environment.
  No query, impression, CTR, index-coverage or geographic figure is claimed.
- **Full live crawl of 122 URLs.** The network from this environment times out on
  long sequential runs. The local production crawl (122/122) and a 29-route live
  sample are the evidence; the full live crawl is recorded separately if it
  completes.
- **Field Core Web Vitals.** No RUM access. Lab measurements only, and they are
  labelled as lab.
- **AI-search visibility.** No authorised search-enabled AI tool. The benchmark
  set is prepared; the measurements are marked unmeasured rather than invented.