# PUBLISHING-BACKLOG · consolidated and prioritised

**Rule:** one winner per query. Most of this backlog is **expanding an existing
page**, not creating a new one. A proposed URL that duplicates a live page is
listed under "merged", not built.

**Priority basis:** commercial importance from `KEYWORD-INTELLIGENCE.csv`, then whether
the page already exists, then whether the claim can be evidenced. No volume or
difficulty score is used, because none was measured.

---

## 1. Next 30 days (P1)

| # | Query cluster | Winner page | Action | Evidence to use | Measure |
|---|---|---|---|---|---|
| 1 | custom software development cost, mobile app cost, AI agent cost, outsourcing rates | `/guides/custom-software-development-cost` | Add three sections: fixed price vs hourly; mobile app cost; AI feature cost. Keep the existing ladder table as the anchor | `ladder.ts`, `/tools/mvp-cost`, the published bands | Impressions, citations, `/tools/mvp-cost` clicks |
| 2 | code audit, codebase health check, code review, software quality assurance | `/check` | Publish a redacted sample verdict and a short "what a health check covers" section. Clarify this is an audit, not QA staffing | `check-reports.ts`, the three verdicts | `/check` → `/start` rate |
| 3 | developer left, take over unfinished project, project rescue | `/guides/keep-repair-rebuild` | Add a "recovering a project someone else left" section and link `/check` and `/missions/ship-the-last-twenty` | The audit's three verdicts; no invented recovery rate | Enquiries naming the query |
| 4 | work with a Pakistani studio from the US, outsource to Pakistan, nearshore vs offshore | `/guides/hire-developers-in-pakistan` | Add "a studio, not a hire" and "time zones and contracts" sections. `/legal/data` stays the contract and data-transfer page | `/legal/data`, the published prices, the honest UTC+5 facts | Impressions, enquiries from US/UK |
| 5 | nextjs development company, react development company | `/technologies/next-js`, `/technologies/react` | Add a "what we build with it" paragraph and three linked studies; keep the framework claim factual | `/work`, `/team` | Impressions, in-degree |
| 6 | saas development company, multi-tenant saas | `/services#saas-platforms`, `/missions/saas` | Add a tenancy-boundary section to the mission page; no new guide | `/work/tenant-isolation`, Relay's row-level security | Enquiries, citations |

**Done in this order. Do not start a new page until the previous one is live and
linked.**

---

## 2. Days 31–90 (P2)

| # | Query cluster | Winner page | Action | Why not a new page |
|---|---|---|---|---|
| 7 | product validation, mvp validation, validate app idea | `/guides/product-discovery-sprint` | Add a validation section; `/read` is the free first step | The discovery guide already owns the cluster |
| 8 | technical due diligence | `/guides/technical-due-diligence` (live) | Link it from `/check` and `/work`; no rewrite | Already published |
| 9 | legacy application modernization | `/missions/keep-the-capability` | Add a modernization section | The mission already owns "keep the capability" |
| 10 | native vs cross-platform | `/missions/mobile` | Add a decision table: what changes, what it costs, when to choose each | A guide would compete with the mission page |
| 11 | mobile app development company | `/services#mobile-applications` | Strengthen the section with the mobile capabilities and a real mobile study, if one exists | The service line already owns the head term |
| 12 | ai integration services, ai agent development | `/services#ai-automation`, `/services#ai-applications` | Add one worked example from an existing study; keep the two pages distinct | Two pages already own the two intents |
| 13 | software house lahore, pakistan software house | `/about` | Add the verified city facts and the services list; no location pages | One page, no doorway pages |
| 14 | software project rescue, failing project | `/missions/ship-the-last-twenty` | Link the recovery section from #3; keep the mission as the service page | Avoids a duplicate rescue page |

---

## 3. Merged proposals (do not build)

These appeared in the keyword map as new URLs. They are absorbed instead.

| Proposed URL | Merged into | Reason |
|---|---|---|
| `/guides/mvp-cost` | `/tools/mvp-cost` + `/guides/custom-software-development-cost` | The tool is the calculator; the cost guide is the explanation |
| `/guides/fixed-price-vs-hourly` | `/guides/custom-software-development-cost` | Same buyer question, same ladder |
| `/guides/ai-feature-cost` | `/guides/custom-software-development-cost` | One cost page, one table |
| `/guides/product-validation` | `/guides/product-discovery-sprint` | Validation is a phase of discovery |
| `/guides/recover-a-failed-project` | `/guides/keep-repair-rebuild` | The audit's verdicts already answer it |
| `/guides/legacy-modernization` | `/missions/keep-the-capability` | The mission is the service page |
| `/guides/evaluate-code-quality` | `/check` | The audit is the product |
| `/guides/tenant-isolation-checklist` | `/missions/saas` | A checklist is a section, not a page |
| `/guides/nearshore-vs-offshore` | `/guides/hire-developers-in-pakistan` | Same time-zone and contract question |
| `/guides/studio-in-pakistan` | `/guides/hire-developers-in-pakistan` + `/legal/data` | The guide answers hiring; the legal page answers contracts |

---

## 4. Deliberately not published

| Query | Why |
|---|---|
| hire dedicated developers, staff augmentation, dedicated team | Not the business model; banned by the copy test |
| hire developers hourly | The studio sells fixed scope |
| best / top / #1 software company | No verified reviews, rankings or awards |
| a page per city or country | Doorway pages; no local delivery evidence |
| AI-readiness quiz, ROI calculator | Would need invented benchmarks |
| a second cost calculator | One tool, one method |

---

## 5. Before any page is published

1. It answers one query and links to one service and one tool.
2. The claims are in `ladder.ts`, a project record, or a published document.
3. `pnpm test` passes (unique title/description, 120–158 chars, 3–4 FAQs, no
   banned claims).
4. `pnpm build` and `pnpm seo:audit` pass.
5. The page is added to `staticPublicRoutes` if it is fixed, and to the sitemap
   if it is dynamic.
6. Its `lastmod` is the date the content changed, not the deploy date.