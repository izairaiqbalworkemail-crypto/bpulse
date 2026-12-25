# 180-day growth system

**Start:** 25 Dec 2026
**Principle:** this is a publishing and measurement loop, not a forecast. No
number below is a predicted ranking, traffic figure or lead count. Every period
names what is done, what is measured, and what would make us stop.

---

## The loop

```
one honest resource → it answers a real question → it ranks (weeks, not days)
→ it earns a link or a citation → the domain gains authority
→ the next page ranks faster → a visitor becomes a brief
→ the brief becomes a case study (with permission) → the case study earns the next link
```

The loop only becomes measurable when two things are live: **Search Console**
(queries and impressions) and **Umami** (sessions and enquiries). Until then the
work is still useful, but it is not measured, and no result is claimed.

---

## Days 1–7 · Stabilise and measure

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Verify the deployment and the canonical host | Engineer | Live HTML | A verified URL list | All public URLs 200, one `<h1>`, canonical = URL | Any mismatch |
| Verify Search Console and submit the sitemap | Owner | Search Console | Property verified | Index coverage report exists | No access — record the blocker |
| Set the Umami env vars and rebuild | Owner | Umami | A baseline table | Organic sessions, enquiries, tool completions | No events — fix tracking first |
| Verify Bing Webmaster | Owner | Bing | Property verified | Index coverage | No access — record the blocker |
| Record the first AI-visibility run | Analyst | `AI-SEARCH-BENCHMARK.csv` | Rows with dates | Mentions and citations, per question | No authorised tool — record the blocker |

**Status at 25 Dec 2026:** deployment and canonical verified (129/129). Search
Console, Bing and Umami are **owner blockers**. One partial search-results pass
is recorded in `AI-SEARCH-BENCHMARK.csv`; answer-engine runs remain unmeasured.

**Decision criteria:** the loop starts only when the sitemap, the canonical and
the enquiry events are all verified. Without those, publishing is unmeasured.

---

## Days 8–30 · Expand the pages that already win

The commercial hub, both tools and eight guides are published. This period is
**consolidation, not page count**.

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Expand the cost guide with fixed-vs-hourly, mobile and AI cost | Content | Published ladder | One stronger guide | Impressions, citations | A claim cannot be evidenced |
| Publish a redacted sample verdict on `/check` | Engineer | `check-reports.ts` | A sample report | `/check` → `/start` rate | The sample exposes a client |
| Add the recovery section to `keep-repair-rebuild` | Content | The audit's verdicts | One section | Enquiries naming the query | It reads as a rescue guarantee |
| Add the studio/time-zone/contract section to the hiring guide | Content | `/legal/data`, UTC+5 | One section | Impressions, US/UK enquiries | It duplicates the legal page |
| Add "what we build with it" to the Next.js and React pages | Engineer | `/work` records | Two paragraphs | Impressions, in-degree | It becomes a framework advert |
| One authority action | Founder | `AUTHORITY-OPPORTUNITIES.csv` | One pitched article | Replies, published pieces | It requires a claim we cannot evidence |

**Decision criteria:** a page is kept if it answers a question a buyer actually
asks and links to a service. A page is cut if it exists only to rank.

---

## Days 31–60 · Improve what is close

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Improve pages at position 4–10 | Content | GSC queries | Rewritten page | Position, CTR | No data — skip |
| Add original evidence to the top three pages | Engineer | Studies, tools | A diagram or a worked example | CTR, citations | The evidence is not first-party |
| Absorb the remaining merged topics | Content | `PUBLISHING-BACKLOG.md` | Sections, not pages | Impressions | It duplicates a winner |
| Acquire one relevant mention | Founder | `AUTHORITY-OPPORTUNITIES.csv` | One placed mention | Referring domains | It is a paid link |
| Review conversion on the top five pages | Analyst + designer | Event data | A changed next step | Enquiry rate | The change adds friction |
| Re-run the AI benchmark | Analyst | `AI-SEARCH-BENCHMARK.csv` | Month-two rows | Mentions, citations | No tool — record the blocker |

**Decision criteria:** a page that is close to the top gets evidence before it
gets more words. A page that is not close gets cut or merged.

---

## Days 61–90 · Deepen the clusters that convert

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Deepen the winning cluster | Content + engineer | GSC, citations | 2–3 more resources | Impressions, enquiries | The cluster stops converting |
| Refresh the dated resources | Content | Publication dates | Updated pages | Freshness, CTR | The update is cosmetic |
| Expand into the next proven market | Strategy | GSC geography | One page or one guide | Impressions, enquiries | There is no honest service there |
| Turn delivered work into case studies | Founder | Client permission | One case study | Enquiries, links | Permission is refused |
| Re-run the technical audit and the AI benchmark | Engineer + analyst | Reports | A dated comparison | Failures, mentions | Either regresses |

**Decision criteria:** at this point the site should be measured, not guessed.
If a cluster is not earning enquiries after 90 days, it is cut.

---

## Days 91–180 · Keep only what earns attention

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Cut or merge pages with no impressions after two cycles | Content | GSC | Fewer, stronger pages | Impressions per page | The cut removes a converting page |
| Refresh the top five pages with new evidence | Engineer | Studies, tools | Updated pages | CTR, enquiries | The update is cosmetic |
| Add one original resource the category lacks | Engineer | The studio's method | A template or a worked example | Downloads, links | It cannot be used without us |
| Review pricing and the ladder against real enquiries | Founder | Enquiry data | A written decision | Enquiry-to-scope rate | The change is guesswork |
| Re-run the full audit and the AI benchmark | Engineer + analyst | Reports | A dated comparison | Failures, mentions | Either regresses |

---

## Weekly review (30 minutes)

Use `GROWTH-OPS.md`. In short:

1. Search Console: new queries, pages with impressions but no clicks.
2. Umami: organic sessions, enquiries, tool completions.
3. The audit: any new failure.
4. One action for the coming week, written down.

## Monthly review (2 hours)

1. Compare the 28-day and 90-day windows. Seasonality is noted, not explained away.
2. Re-rank the backlog by impressions × CTR × commercial intent.
3. One guide or page improved; one authority action; one conversion change.
4. Re-run the AI benchmark on the same day.
5. Update `CONTENT_UPDATED` only if public content actually changed.

## Quarterly

Re-run the full audit, re-read the keyword map against real query data, and
delete what does not deserve to exist.

---

## What this plan does not promise

No ranking, no traffic figure, no lead count. The plan moves the factors that
are measurable and leaves the outcome to the evidence. Anyone who promises a
number is selling something.