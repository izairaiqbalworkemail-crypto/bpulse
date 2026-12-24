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

The technical work in this run makes each loop cheaper. The loop itself is the
growth. The only durable asset is the evidence, and the only durable metric is a
qualified enquiry.

---

## Days 1–7 · Stabilise and measure

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Verify the deployment and the canonical host | Engineer | Live HTML | A verified URL list | All public URLs 200, one `<h1>`, canonical = URL | Any mismatch |
| Submit the sitemap and verify the property | Owner | Search Console | Property verified | Index coverage report exists | No access — record the blocker |
| Run the technical audit weekly | Engineer | `docs/seo/reports/` | A dated report | Failures = 0 | A new failure appears |
| Establish the analytics baseline | Analyst | Umami events | A baseline table | Organic sessions, enquiries, tool completions | No events — fix tracking first |
| Record the first AI-visibility run | Analyst | `ai-benchmark.csv` | 59 rows with dates | Mentions and citations, per question | No authorised tool — record the blocker |

**Decision criteria:** the loop starts only when the sitemap, the canonical and
the enquiry events are all verified. Without those, publishing is unmeasured.

---

## Days 8–30 · Commercial pages and original resources

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Improve the pages between position 4 and 20 | Content + engineer | GSC queries | Rewritten page | Impressions and CTR | No GSC data — use the audit's thin-page list |
| Publish the cost guide | Content | Published ladder | `/guides/custom-software-development-cost` | Impressions, citations | The claims are not grounded |
| Publish the hiring-in-Pakistan guide | Content | Published prices, contracts | `/guides/hire-developers-in-pakistan` | Impressions, citations | A claim cannot be evidenced |
| Publish the agency-evaluation checklist | Content | The studio's own process | `/guides/evaluate-a-development-agency` | Impressions, enquiries | It reads as self-promotion |
| Wire every guide to one service and one tool | Engineer | Link graph | Internal links | In-degree of commercial pages | A link is decorative |
| One authority action | Founder | `outreach-opportunities.csv` | One pitched article | Replies, published pieces | It requires a claim we cannot evidence |

**Decision criteria:** a page is kept if it answers a question a buyer actually
asks and links to a service. A page is cut if it exists only to rank.

---

## Days 31–60 · Expand what works

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Publish the next two guides from the keyword map | Content | Cluster data | Two guides | Impressions, citations | The cluster has no commercial intent |
| Add a second original resource (the evaluation set template) | Engineer | The studio's method | A downloadable template | Downloads, links | It cannot be used without us |
| Improve the weakest commercial page | Content + designer | GSC + enquiry rate | A rewritten page | Enquiry rate | The change is cosmetic |
| Refresh the studies with architecture and trade-offs | Engineer | Project records | 3 deepened studies | Time on page, citations | The record cannot support the detail |
| One talk or one publication pitch | Founder | `AUTHORITY_PLAN.md` | One submission | Published or declined | It requires a fabricated claim |

**Decision criteria:** expand a cluster only when its first page is earning
impressions. Do not publish into silence.

---

## Days 61–90 · Improve what is close

| Action | Role | Evidence | Deliverable | Measure | Stop if |
|---|---|---|---|---|---|
| Improve pages at position 4–10 | Content | GSC | Rewritten page | Position, CTR | No data — skip |
| Add original evidence to the top three pages | Engineer | Studies, tools | A diagram or a worked example | CTR, citations | The evidence is not first-party |
| Acquire one relevant mention | Founder | `outreach-opportunities.csv` | One placed mention | Referring domains | It is a paid link |
| Review conversion on the top five pages | Analyst + designer | Event data | A changed next step | Enquiry rate | The change adds friction |
| Re-run the AI benchmark | Analyst | `ai-benchmark.csv` | Month-two rows | Mentions, citations | No tool — record the blocker |

**Decision criteria:** a page that is close to the top gets evidence before it
gets more words. A page that is not close gets cut or merged.

---

## Days 91–180 · Strengthen the clusters that work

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

## Weekly review (30 minutes)

1. Search Console: new queries, pages with impressions but no clicks.
2. Umami: organic sessions, enquiries, tool completions.
3. The audit: any new failure.
4. One action for the coming week, written down.

## Monthly review (2 hours)

1. Compare the 28-day and 90-day windows. Seasonality is noted, not explained away.
2. Re-rank the backlog by impressions × CTR × commercial intent.
3. One guide or tool improved; one authority action; one conversion change.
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