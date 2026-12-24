> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 10 · 90-day roadmap

**Start:** after the current `main` is deployed and the host is fixed.
**Assumption:** search is a compounding channel; the first enquiries still come
from direct outreach and directories.

---

## Phase 0 · Deploy and verify (days 1–3) — owner

1. Deploy `main` to production.
2. Fix the primary host so the served host matches `brand.url` (item 1 in
   `12-REMAINING-ACTIONS.md`).
3. Verify GSC (DNS) and Bing; submit the sitemap.
4. Re-run the crawl against the live address and paste the result into
   `09-TEST-RESULTS.md`.
5. Run PageSpeed Insights on `/`, `/pricing`, `/check`, `/work`, `/tools/mvp-cost`.

**Exit:** the live site is the repository, and GSC shows the sitemap.

## Phase 1 · Baseline and critical fixes (days 4–10)

- Fill the analytics baseline (`08-ANALYTICS.md`).
- Confirm robots, sitemap and canonicals on the live host.
- Fix any live-only issue the crawl finds.
- Add the Google Business Profile and LinkedIn page; add the LinkedIn URL to
  the Organization `sameAs`.

**Exit:** a written baseline exists.

## Phase 2 · Improve the revenue pages (days 11–25)

- `/pricing`: make the six engagements and the "when not to hire us" line
  impossible to miss.
- `/check`: put a sample report above the fold; the audit is the most
  distinctive product.
- `/first-slice`: state the fixed scope and the fixed price in the first screen.
- `/read`: reduce the friction to five questions; confirm the one-business-day
  promise is real.
- `/tools/mvp-cost`: link it from `/pricing` and `/first-slice` (the footer
  already links it).

**Exit:** every commercial page has one clear next step above the fold.

## Phase 3 · The guides hub (days 26–55)

- Build `/guides` and `/guides/{slug}` with `Article` JSON-LD and named authors.
- Publish the P1 guides in `06-CONTENT-STRATEGY.md` (items 1–6, 9).
- Each links to the one service it supports.

**Exit:** 6–8 guides published, indexed, each with a named author.

## Phase 4 · AI discovery (days 30–60)

- Add the 50-question benchmark and run it once.
- Keep `/llms.txt` in sync (it reads the content modules; verify).
- Add referrer reporting for AI engines in Umami.
- Write the citable "what our fixed-price MVPs actually cost" note from real data.

**Exit:** a dated benchmark and the first AI-referral readings.

## Phase 5 · Authority (days 45–90)

- Claim Clutch, GoodFirms, Sortlist, TechBehemoths with real facts.
- Publish the studio's open source; write the READMEs.
- Give one talk (Lahore meetup or a university).
- Pitch the P1 guides to two publications.
- Add a Google Business Profile if not done in Phase 1.

**Exit:** profiles live, one talk given, two pitches sent.

## Phase 6 · Measure and decide (day 90)

- Compare the baseline to day 90: indexed pages, non-branded impressions,
  organic leads, AI referrals, referring domains.
- Decide the next quarter from the data, not from vanity metrics.

## What not to do in 90 days

- Do not build a page per city or per keyword variant.
- Do not buy links or reviews.
- Do not chase "best/top" head terms.
- Do not add a second analytics tool.
- Do not publish a guide that quotes a price or result the studio cannot evidence.