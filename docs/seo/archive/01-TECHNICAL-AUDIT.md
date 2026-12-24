> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 01 · Technical audit

**Date:** 24 Dec 2026
**Method:** source review, live `curl` against `https://bpulse.dev`, and a local
production crawl (`pnpm build` + `pnpm start` + fetch every sitemap URL).

---

## 1. Evidence

### 1.1 Local production crawl (this repository)

| Check | Result |
|---|---|
| Sitemap URLs | 118 |
| Non-200 responses | 0 |
| Pages without exactly one `<h1>` | 0 |
| Canonical ≠ sitemap URL | 0 |
| Descriptions outside 120–158 chars | 0 |
| Duplicate titles | 0 |

Command: `node bpulse-crawl.mjs` (starts `next start`, reads `/sitemap.xml`,
fetches each URL, extracts title / description / canonical / h1). Raw run is
reproduced in `09-TEST-RESULTS.md`.

### 1.2 Live site (24 Dec 2026)

| Check | Result |
|---|---|
| `https://bpulse.dev/` | `308` → `https://www.bpulse.dev/` |
| `https://www.bpulse.dev/` | `200` |
| `http://bpulse.dev/` | `308` → `https://www.bpulse.dev/` |
| Live canonical on `/` | `https://bpulse.dev` (mismatched with the served host) |
| Live `/robots.txt` | `Sitemap: https://bpulse.dev/sitemap.xml` |
| Live sitemap `lastmod` | 2026-10-22 |
| Live `/services`, `/pulse-check`, `/rescue`, `/vlog`, `/how-we-work`, `/edpulse` | 200 (old build) |
| Live `/missions`, `/check`, `/technologies` | 404 (current routes absent) |

**Conclusion:** the deployed site is an earlier build. The repository is ahead
of production. The live canonical/host mismatch is real and is a deployment
configuration issue, not a code issue.

---

## 2. What is correct in the repository

- **One canonical form.** `canonicalUrl()` strips query, fragment and trailing
  slash, so `/pricing/?utm=x` and `/pricing` share one address.
- **Indexable defaults.** `buildMetadata` emits `index, follow` and Google
  `max-snippet: -1`, `max-image-preview: large` on every public page.
- **Private routes are `noindex` and disallowed.** `noIndex` is used on
  `/report`, `/read/[token]`, `/match/[token]`, `/brief/[token]`, `/portal`,
  `/access`, `/admin`, `/studio`, `/careers/*/[token]`.
- **Sitemap hygiene.** One entry per address, nothing robots-blocked, a written
  `lastModified` (not `new Date()`), priorities by page type. The test asserts
  the sitemap never contains a private path or a query/fragment.
- **Structured data.** Organization + WebSite with stable `@id`s on every page;
  Service (with Offer/AggregateOffer), FAQPage, BreadcrumbList, CollectionPage,
  Person and CreativeWork helpers, each used on the pages whose content
  supports it.
- **Share images.** One 1200×630 image per public page, generated from the same
  content modules, never the shared brand card. The test asserts uniqueness.
- **Security headers.** HSTS, a strict CSP, `X-Frame-Options: DENY`,
  `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- **Analytics privacy.** `cleanAnalyticsProps` drops any key matching
  `email|company|name|description|body|text|message|note|token` and any value
  containing `@`; token routes are excluded from tracking.

---

## 3. Issues found and fixed in this engagement

| # | Where | Problem | Fix | Status |
|---|---|---|---|---|
| 1 | 20 public pages | Descriptions rendered at 63–163 chars because the page used a hand-written `buildMetadata` instead of the tested `metadataFor` copy | Switched `/standard`, `/demo`, `/careers`, `/notices`, `/security`, `/match`, `/direct`, `/legal`, `/legal/data` and `/direct/[slug]` to `metadataFor` / `directSeo` | **Fixed and re-crawled: 0 out-of-range** |
| 2 | `robots.txt` | AI-search crawlers were only covered by `*`; intent was implicit | Added explicit `Allow: /` groups for Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, ClaudeBot, Claude-User, Meta-ExternalAgent, Applebot | **Fixed** |
| 3 | AI discovery | No machine-readable company index | Added `/llms.txt` from the content modules | **Fixed** |
| 4 | Free tools | Only one browser tool (`/lab`) | Added `/tools/mvp-cost`, an MVP cost calculator grounded in the published prices, with tests | **Fixed** |
| 5 | Internal linking | New tool would be an orphan | Linked from the footer, the site search index, and the tool page to `/read`, `/first-slice`, `/check`, `/pricing` | **Fixed** |

---

## 4. Issues not fixed here (owner / external)

| # | Issue | Why not fixed | Where |
|---|---|---|---|
| 1 | Production serves a stale build | Deploying is an owner action | `12-REMAINING-ACTIONS.md` #1 |
| 2 | `www` vs apex host mismatch | Vercel domain settings are external; a wrong redirect risks a loop | `12-REMAINING-ACTIONS.md` #2 |
| 3 | PageSpeed / Core Web Vitals | Needs the production address after deploy | `12-REMAINING-ACTIONS.md` #5 |
| 4 | Mobile rendering not screenshotted | Needs a browser against the deployed build | `12-REMAINING-ACTIONS.md` #6 |
| 5 | No `/guides` hub | Content work, next phase | `06-CONTENT-STRATEGY.md` |

---

## 5. Not measured here (do not claim)

- Real-user Core Web Vitals (field data). Only a lab crawl was run.
- Lighthouse scores. Run them on the production address.
- Image `alt` text coverage on every page.
- Broken external links.
- Search Console data (no access).
- Keyword volumes, difficulty, rankings (no keyword tool).

Any figure for these must be gathered after deploy and written here with its
date and method.