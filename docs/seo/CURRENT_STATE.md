# CURRENT_STATE · resume from here

**Last updated:** 26 Dec 2026 — Mission 006 entity work is recorded in
[`MISSION-006.md`](./MISSION-006.md). Production SHA observed that day:
`616c386`.
**If context is lost, read this file first, then `README.md`.**

> **The growth mission now lives in [`docs/growth/`](../growth/).** Read
> `docs/growth/CURRENT-STATE.md` for the verified business state and
> `docs/growth/OWNER-BLOCKERS.md` for the exact owner actions. The single most
> important fact: **production intake is broken — the database project and the
> Redis instance are deleted and the Resend domain is unverified, so enquiries
> are not being received.** Served code is `dc1475e`.

---

## 1. Where things stand

| Area | State |
|---|---|
| Production | `50e61cd` (last served-code commit), deployed and aliased to `https://www.bpulse.dev` |
| Live audit | **129/129 URLs → 200, 0 failures** (25 Dec 2026) |
| Repository | clean, level with `origin/main` |
| Tests | **269 passing**, typecheck clean, lint clean, build succeeds |
| Canonical host | `https://www.bpulse.dev`; apex redirects in one hop |
| Research | competitor, keyword and authority passes complete; claims reconciled |
| Measurement | **not live** — `NEXT_PUBLIC_ANALYTICS_DISABLED=1` in production, so no sessions or events are recorded |
| IndexNow | key live; submission script, committed state and log, deploy wrapper and daily workflow |
| Google Ads | `/thank-you` live and excluded; single-use claim live; **tag inert and claim 503 until the DB/Redis env and Ads id are fixed** |
| Search Console / Bing | **not verified** — owner action |
| AI visibility | instrument complete; one partial search pass recorded, answer-engine runs still unmeasured |

## 2. What changed in the activation run

- **Production verified against source.** The deployed chunks contain the
  `tool.completed` event added in `9ff29bb`; the live audit returns 129/129.
- **Research reconciled.** One current document set; the old numbered files are
  in `archive/`. Competitor, pricing and exclusivity claims are bounded to the
  firms and dates checked, or removed.
- **Crawler policy corrected.** `robots.txt` now names search and user-fetch
  agents accurately (`Claude-SearchBot` added; `ClaudeBot` no longer labelled a
  search agent). Training crawlers are still left to `*`; no permission changed.
- **Three case studies deepened** — Relay, Clipdesk and the studio site — with
  architecture decisions, written contributions and verified outcomes. No metric
  was invented.
- **`/work` LCP fix.** The first hero cover was `loading="lazy"`; it is now eager
  with `fetchpriority="high"`, and the project hero uses the same rule.
- **Intake log leak fixed.** A missing Resend key no longer logs the whole
  submission (name, email, brief) to server logs.
- **Conversion journey audited.** Every path reaches one enquiry form; duplicate
  posts are deduplicated by `requestId`; the read endpoint returns the original
  token on a retry; admin APIs return 404 without a session.
- **IndexNow integrated.** The key file is public, `scripts/indexnow.mjs`
  submits new/changed/deleted public URLs by content hash, and `pnpm deploy:prod`
  runs it after a successful deploy. State and logs are committed; a daily
  workflow is the safety net. First run submitted 129 unique URLs, the second
  run submitted **0**. See `INDEXNOW.md`.
- **Google Ads conversion tracking added.** `/thank-you` confirms a successful
  project enquiry; the claim is single-use per submission and fails closed.
  The tag loads only on that page and only when the Ads id and label are set.
  The page, exclusions and local flow are verified; the live conversion is
  blocked by stale `DATABASE_URL` / `UPSTASH_REDIS_REST_URL` and the missing
  Ads id. See `ADS-TRACKING.md`.

## 3. The plan, in order

1. **Owner: fix the stale production env** — `DATABASE_URL` and
   `UPSTASH_REDIS_REST_URL` point at deleted hosts. Until they resolve, the
   contact form cannot write to the database and the Ads claim returns 503.
2. **Owner: set the Google Ads id and label**, then redeploy, so `/thank-you`
   can count a real conversion.
3. **Owner: verify Search Console** (domain property) and submit the sitemap.
4. **Owner: set the Umami env vars** and rebuild, so the measurement loop has data.
5. **Owner: verify Bing** and claim the directory profiles with the verified facts.
6. **Run the publishing backlog** in `PUBLISHING-BACKLOG.md` — expand existing pages
   before creating new ones.
7. **Run the AI benchmark** monthly once an authorised answer engine is available.
8. **Weekly:** `GROWTH-OPS.md`, 30 minutes.

## 4. Constraints that will bite

- `src/content/seo-copy.test.ts` requires **unique titles and descriptions**,
  **120–158 char descriptions**, **3–4 FAQs** on the commercial pages, **no
  banned claims**, and **no internal voice words** ("signals", "the record",
  "rung", "closed", "standing", "deployment", "trace", "arrived", "admitted").
- It also bans **"dedicated developers" / "staff augmentation" / "hire developers
  hourly"** on every page.
- Every fixed public route needs its own `opengraph-image.tsx`, and
  `socialImagePath` must return a unique image per page.
- `staticPublicRoutes` drives the sitemap, the SEO copy map and the tests. Add a
  route there and everywhere downstream.
- `NEXT_PUBLIC_*` values are inlined at build time. Setting Umami vars in the
  Vercel UI alone is not enough; the project must be rebuilt.
- `pnpm test` is the gate; `pnpm build` is the second gate; `pnpm seo:audit` is
  the third.

## 5. Next exact action

```bash
git add -A
git commit -m "..."
git push origin main
pnpm deploy:prod          # deploy, then submit IndexNow changes
node scripts/seo.mjs audit --base=https://www.bpulse.dev --write=false
```

Then paste the result into `RESULTS.md`.