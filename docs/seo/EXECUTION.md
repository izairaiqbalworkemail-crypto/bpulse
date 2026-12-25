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
| 9.1 | No competitor, keyword or authority research in the repo for this run. | Three parallel research passes produced the competitor set, the keyword map and the authority plan. | `docs/seo/COMPETITOR_RESEARCH.md`, `CONTENT_GAPS.md`, `COMMERCIAL_OPPORTUNITIES.md`, `KEYWORD-INTELLIGENCE.csv`, `KEYWORD-RESEARCH.md`, `AUTHORITY_PLAN.md`, `AUTHORITY-OPPORTUNITIES.csv` |
| 9.2 | No AI-visibility instrument. | 59-question benchmark, marked unmeasured. | `docs/seo/AI_VISIBILITY.md`, `AI-SEARCH-BENCHMARK.csv` |

## Workstream 10 — deploy

| # | Finding | Action | Evidence |
|---|---|---|---|
| 10.1 | — | Committed and deployed `2812cd0`, `6b88e90`, `1310ba0`; aliased to `https://www.bpulse.dev`. | Live audit 129/129, 0 failures; new routes 200; canonical correct. |

## Workstream 11 — production verification (activation)

| # | Finding | Action | Evidence |
|---|---|---|---|
| 11.1 | The production SHA could not be read from the Vercel CLI output. | Verified by content: the deployed chunks contain `tool.completed`, the event added in `9ff29bb`, and the long-title fix and the per-project sitemap dates from `3ea7009` are live. The served-code commit is `3ea7009`; later commits are docs only. | live chunk fetch; live HTML; `git rev-parse` |
| 11.2 | Live audit | All 129 sitemap URLs return 200, one `<h1>`, canonical = URL, 0 failures. | `seo.mjs audit --base=https://www.bpulse.dev` |

## Workstream 12 — document reconciliation

| # | Finding | Action | Evidence |
|---|---|---|---|
| 12.1 | Two document sets with conflicting counts (122/128/129, 242/253/254, 50/59 questions, stale deploy state). | Moved the old numbered set to `archive/` with a snapshot banner; wrote `README.md` as the index; updated `CURRENT_STATE.md`. | `docs/seo/README.md`, `docs/seo/archive/` |
| 12.2 | Competitor and pricing claims read as market-wide ("cheapest", "no competitor", "nobody"). | Bounded every claim to the firms and dates checked, or removed it; the "cheapest" recommendation became "publish the fixed price plainly". | `COMPETITOR_RESEARCH.md`, `COMMERCIAL_OPPORTUNITIES.md`, `CONTENT_GAPS.md`, `KEYWORD-INTELLIGENCE.csv` |
| 12.3 | Benchmark text said 50 questions; the CSV has 59. | Corrected to 59 (49 non-branded + 10 branded). | `AI_VISIBILITY.md` |

## Workstream 13 — crawler policy and stale URLs

| # | Finding | Action | Evidence |
|---|---|---|---|
| 13.1 | `robots.txt` labelled `ClaudeBot` a search agent and omitted `Claude-SearchBot`. | Renamed the list, added `Claude-SearchBot`, documented which agents are search, user-fetch and training. **No permission changed**: `*` still allows `/`, training crawlers are still unnamed. | `src/app/robots.ts` |
| 13.2 | Search results showed `/how-we-work`, `/rescue`, `/work/project-logistics`, `/work/project-third-app` and `/team/ahmad`; all returned 404. | Added permanent (308) redirects to `/how-it-works`, `/missions/ship-the-last-twenty`, `/work/olx-mall`, `/work/third-app` and `/team`. | `next.config.ts`; live `curl` before and after deploy |

## Workstream 14 — case studies

| # | Finding | Action | Evidence |
|---|---|---|---|
| 14.1 | The strongest evidence-bearing studies were thin: Relay and Clipdesk had no walkthrough, Clipdesk had no written contribution, and the studio site's outcome was a single sentence. | Added a four-step walkthrough and two architecture decisions to each; added Aneeb's written contribution to Clipdesk; added the audited outcome to the studio site. No metric was invented. | `src/content/projects.ts` |
| 14.2 | The practice studies (DeepIDV, Sully and the rest) have no written contributions or verified outcomes. | Left them labelled as studies. They are not presented as delivered client work. | `STUDY_LINE` in `bits.tsx` |

## Workstream 15 — conversion journey and intake

| # | Finding | Action | Evidence |
|---|---|---|---|
| 15.1 | Enquiry paths end in five forms; each posts to `/api/contact` with a stable `requestId`. | Verified the dedupe chain: unique DB constraint, `onConflictDoNothing`, existing-row read, 5-minute cache. | `src/app/api/contact/route.ts`, `src/lib/idempotency.ts` |
| 15.1a | `/api/read` used `requestId` for the row but did not check the cache, so a retry could write a second read and email twice. | Added a cache read before generating the read, and a cache write of the token at the end. A retry returns the original token with `duplicate: true`. | `src/app/api/read/route.ts` |
| 15.2 | Admin APIs and token routes. | Verified 404 without a session; `/studio`, `/admin`, `/portal` are behind the proxy. | live `curl` |
| 15.3 | A missing Resend key logged the full submission, including name and email. | Log the type and field count only. | `src/lib/email.ts` |

## Workstream 16 — performance

| # | Finding | Action | Evidence |
|---|---|---|---|
| 16.1 | `/work` LCP was the first hero cover, `loading="lazy"`, no priority hint; live perf 0.73, LCP 4.8 s. | `ProjectArt` takes a `priority` prop; the first fan cover and the project hero use it (`eager` + `fetchpriority="high"`). | `src/components/pulse/ProjectArt.tsx`, `Poster.tsx`, `WorkCatalog.tsx`, `ProjectDetail.tsx` |
| 16.2 | Remaining `/work` cost is unused CSS (52 KiB, 87% of one file). | Not taken: splitting it is a structural change and would risk the design. Recorded as the remaining limit. | Lighthouse `unused-css-rules` |

## Workstream 17 — AI visibility

| # | Finding | Action | Evidence |
|---|---|---|---|
| 17.1 | No answer engine was authorised; no run existed. | Ran 11 of 59 questions through the authorised web-search tool, recorded the results as search presence, and labelled the limitation. | `AI-SEARCH-BENCHMARK.csv`, `AI_VISIBILITY.md` §6 |
| 17.2 | The bare name "bpulse" collides with three unrelated companies. | Recorded the collision; the full name "Breakthrough Pulse" is used beside the short form. | `brand-02`, `brand-03` rows |

## Workstream 18 — operations

| # | Finding | Action | Evidence |
|---|---|---|---|
| 18.1 | No single weekly operating document for the person running growth. | `GROWTH-OPS.md`: a 30-minute weekly checklist, monthly review, distribution rules and a weekly log format. | `docs/seo/GROWTH-OPS.md` |
| 18.2 | The keyword map proposed ten new guides that duplicate live pages. | `PUBLISHING-BACKLOG.md` merges them into the page that already wins; only expansions are queued. | `docs/seo/PUBLISHING-BACKLOG.md` |
| 18.3 | Directory facts were scattered and partly invented. | `DIRECTORY-PREP.md` lists only verified facts and names what does not exist. | `docs/seo/DIRECTORY-PREP.md` |
| 18.4 | Owner-only steps were spread across four documents. | One `OWNER-BLOCKERS.md` with the exact step and what it unblocks. | `docs/seo/OWNER-BLOCKERS.md` |

## Workstream 19 — IndexNow

| # | Finding | Action | Evidence |
|---|---|---|---|
| 19.1 | No IndexNow key, submission or deletion path. | Added the public key file, `scripts/indexnow.mjs`, a content-hash state file, a JSONL log and a deploy wrapper. | `public/85bd477491524d66a083964971548acd.txt`, `scripts/indexnow.mjs`, `scripts/deploy.mjs` |
| 19.2 | The first filter treated the public `/read` and `/match` pages as token routes. | The rule now excludes only `/read/` and `/match/`; a unit check covers both. | `scripts/indexnow.mjs`, `scripts/indexnow.test.mjs` |
| 19.3 | Cloudflare rewrites email links per request, so pages with an email looked changed every run. | The hash normalizes `/cdn-cgi/l/email-protection#…` and `data-cfemail`; a unit check covers it. | `scripts/indexnow.mjs`, `scripts/indexnow.test.mjs` |
| 19.4 | No proof that unchanged URLs are not resubmitted. | Ran the script three times: 127, then 14 corrected, then **0**; state holds 129 URLs. | `docs/seo/reports/indexnow.jsonl`, `docs/seo/INDEXNOW.md` §9 |