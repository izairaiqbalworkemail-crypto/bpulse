# CURRENT_STATE · resume from here

**Last updated:** 25 Dec 2026
**If context is lost, read this file first, then `EXECUTION.md`.**

---

## 1. Where things stand

| Area | State |
|---|---|
| Baseline | verified: 242 tests, clean typecheck/lint/build, 122/122 local crawl |
| After this run | **253 tests**, 128/128 local crawl, 0 broken links/assets, 0 schema failures |
| Canonical host | `https://www.bpulse.dev`, apex redirects in one hop |
| Live deployment | `f7921c0` (previous run); this run is pending deploy |
| Research | competitor, keyword and authority passes complete |
| Implementation | complete; deploy is the next action |

## 2. What changed

- **`/services`** — the missing plain-language commercial hub, 7 service lines.
- **Breadcrumbs** — one `Trail` component; 15 visible trails; no one-item lists.
- **Thin hubs** — `/industries`, `/legal`, `/demo` enriched with real sections.
- **`/tools/build-vs-buy`** — the second free tool, with tests.
- **Four guides** — cost, hiring in Pakistan, evaluating an agency, discovery.
- **Per-route `lastmod`** — the sitemap no longer shares one date.
- **`scripts/seo.mjs` + CI** — the technical checks are now a regression gate.
- **WebP project covers** — `/work` LCP 4.5 s → 3.1 s on mobile throttling.

## 3. The plan, in order

1. **Commit and push** the working tree.
2. **Deploy** to Vercel and alias to `www.bpulse.dev`.
3. **Live verify**: canonical, sitemap count, new routes, robots, a live sample.
4. **Owner actions** (cannot be done from here): Search Console, Bing, Umami env,
   Google Business Profile, Clutch/GoodFirms, client permission for case studies.
5. **Then** the 180-day loop in `ROADMAP-180.md`.

## 4. Constraints that will bite

- `src/content/seo-copy.test.ts` requires **unique titles and descriptions**,
  **120–158 char descriptions**, **3–4 FAQs** on the commercial pages, **no
  banned claims**, **no internal voice words** ("signals", "the record", "rung",
  "closed", "standing", "deployment", "trace", "arrived", "admitted").
- It also bans **"dedicated developers" / "staff augmentation" / "hire developers
  hourly"** on every page.
- Every fixed public route needs an `opengraph-image.tsx` of its own, and
  `socialImagePath` must return a unique image per page.
- `staticPublicRoutes` drives the sitemap, the SEO copy map and the tests. Add a
  route there and everywhere downstream.
- `pnpm test` is the gate; `pnpm build` is the second gate; `pnpm seo:audit` is
  the third.

## 5. Next exact action

```bash
git add -A
git commit -m "..."
git push origin main
vercel deploy --prod --yes
```

Then run `pnpm seo:audit` against the live host and paste the result into
`RESULTS.md`.