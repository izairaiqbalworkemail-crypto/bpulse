# ROADMAP 365

**Date:** 25 Dec 2026
**Rule:** a stage ends when its exit condition is met, not when the calendar says
so. Do not delete a page because it failed to rank in 90 days; investigate
indexing, usefulness, competition and intent first.

---

## Stage 0 — Stop losing customers (days 0–7)

| Task | Owner | Exit condition |
|---|---|---|
| Verify the sending domain in Resend | owner | a test enquiry arrives in the inbox |
| Create a database and run `pnpm db:migrate` | owner | `stored: "database"` on a test enquiry |
| Restore Redis | owner | the claim returns `{ok:true,first:true}` |
| Turn analytics on | owner | a visit appears in Umami |
| Verify Search Console, submit the sitemap | owner | impressions data exists |
| Set the Ads id and label | owner | one conversion recorded |

**Exit:** a labelled test enquiry is stored, emailed, visible in the admin inbox
and counted once.

---

## Stage 1 — First consistent organic enquiries (days 8–60)

- Publish the recovery page and two recovery studies (`ORIGINAL-RESEARCH.md`).
- Improve the two existing tools; measure completion, not traffic.
- Complete the eligible directory profiles (Clutch, GoodFirms, TechBehemoths,
  Sortlist) with verified facts.
- Turn on analytics and read the first four weeks of real data.
- Run the AI benchmark once in an authorised answer engine.

**Exit:** at least one enquiry that came from organic search or a directory, and
a working weekly scorecard.

---

## Stage 2 — Repeatable qualified opportunities (days 61–120)

- Deepen the winning commercial clusters; expand existing pages before creating
  new ones.
- Publish the first original research piece with a reproducible method.
- Submit individualised editorial pitches (no mass outreach).
- Integrate enquiries into Relay so source and outcome are recorded.
- Start the client review and permission workflow.

**Exit:** a repeatable path from search to a qualified opportunity, and at least
one approved case study in progress.

---

## Stage 3 — Reliable monthly customer acquisition (days 121–200)

- Double down on the two clusters that produce enquiries.
- Improve the free-tool → `/read` → `/session` conversion with evidence.
- Publish the second research piece.
- Build founder-led distribution that fits the founder's real work.
- Measure lead quality, not lead count.

**Exit:** a stable month of qualified enquiries with a known source mix.

---

## Stage 4 — Consistent profitable delivery (days 201–280)

- Review delivery economics: contract value, delivery hours, support load.
- Raise the share of fixed-scope and monthly support work.
- Turn completed work into approved evidence.
- Expand into the second market only if Stage 3 held in the first.

**Exit:** delivery capacity and inbound demand are balanced, and revenue per
engagement is rising.

---

## Stage 5 — Category leadership (days 281–365)

- Own one commercial cluster outright.
- Publish the research that others cite.
- Grow product-led acquisition: the tools, and at most one self-serve product.
- Establish referral and repeat-client systems.

**Exit:** the studio is the first name in its wedge, and inbound no longer
depends on the founder's personal network.

---

## Beyond 365 — scalable product-led acquisition

Only when the studio engine is proven and capacity-bound. See
`GROWTH-ECONOMICS.md`.

---

## Standing rules

- **Weekly:** `WEEKLY-SCORECARD.md`, 30 minutes.
- **Monthly:** the AI benchmark in an authorised answer engine.
- **Quarterly:** re-read `MARKET-INTELLIGENCE.md` and challenge the market
  choice.
- **Never:** paid ads, bought links, purchased reviews, doorway pages, or a
  number that cannot be sourced.