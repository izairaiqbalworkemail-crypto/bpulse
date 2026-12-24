> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 09 · Test results

**Date:** 24 Dec 2026
**Environment:** local production build (`pnpm build` + `pnpm start`), Node 22,
macOS. Not field data.

---

## 1. Automated checks

| Check | Command | Result |
|---|---|---|
| Type check | `pnpm typecheck` | **Clean** |
| Lint | `pnpm lint` | **Clean** |
| Unit tests | `pnpm test` | **237 passed / 29 files** |
| Production build | `pnpm build` | **Succeeded** |

Test files went from 28 to 29; tests from 231 to 237 (the new
`src/components/tools/mvp-cost-logic.test.ts` adds 6).

## 2. Production crawl

Script: start `next start`, read `/sitemap.xml`, fetch every URL, extract
`<title>`, `<meta name="description">`, `<link rel="canonical">` and count `<h1>`.

| Check | Before | After |
|---|---|---|
| Sitemap URLs | 117 | **122** (+ the MVP calculator, the guides hub and 3 guides) |
| Non-200 responses | 0 | **0** |
| Pages without exactly one `<h1>` | 0 | **0** |
| Canonical ≠ sitemap URL | 0 | **0** |
| Descriptions outside 120–158 chars | **20** | **0** |
| Duplicate titles | 0 | **0** |

The 20 pages fixed were: `/standard` (72), `/demo` (111), `/careers` (101),
`/notices` (86), `/security` (66), `/match` (81), `/direct` (76), `/legal` (63),
`/legal/data` (163) and the 11 `/direct/{person}` pages (63–72). Each used a
hand-written `buildMetadata` description instead of the tested `metadataFor`
copy. All now use the copy guarded by `src/content/seo-copy.test.ts`.

### Round 2 (same day)

| Check | Result |
|---|---|
| Unit tests | **242 passed / 30 files** |
| Sitemap URLs | **122**, all clean |
| Guides | `Article`, `BreadcrumbList`, `FAQPage` JSON-LD present |
| `/direct/{person}` word count | **285 → ~824** |
| `/start` | visible FAQs + `FAQPageJsonLd` |
| Thin pages (<300 words) | **14 → 4** |
| Pages with weak in-links (in-degree < 2) | **12 → 4** |

## 3. Robots and llms.txt

`GET /robots.txt` (production build):

```
User-Agent: *
Allow: /
Disallow: /report/
Disallow: /read/
Disallow: /match/
Disallow: /brief/
Disallow: /careers/diagnostic/
Disallow: /careers/status/
Disallow: /studio
Disallow: /admin
Disallow: /access
Disallow: /portal
Disallow: /preview
Disallow: /design
Disallow: /api/
Disallow: /search-index.json

User-Agent: Googlebot
Allow: /

User-Agent: Bingbot
Allow: /

User-Agent: OAI-SearchBot
Allow: /

User-Agent: ChatGPT-User
Allow: /

User-Agent: PerplexityBot
Allow: /

... (Perplexity-User, ClaudeBot, Claude-User, Meta-ExternalAgent, Applebot)
```

`GET /llms.txt` → **200**, `text/plain`, generated from the content modules.

## 4. The new tool

`GET /tools/mvp-cost` → **200**, static.

```
<title>MVP cost calculator: estimate your first release · bpulse</title>
<link rel="canonical" href="https://bpulse.dev/tools/mvp-cost"/>
```

Its share image `/tools/mvp-cost/opengraph-image` is static and unique.

## 5. What was not tested (do not claim)

- **Real-user Core Web Vitals.** No field data exists yet.
- **Lighthouse scores.** Run PageSpeed Insights on the production address.
- **Mobile rendering.** Not screenshotted in this pass.
- **External link integrity.**
- **Image `alt` coverage** on every page.
- **Search Console data.** No access.
- **AI citations.** Only a benchmark template exists; no measurements.

Fill these in with the date and method once production is deployed.