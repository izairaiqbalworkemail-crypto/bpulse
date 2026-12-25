# bpulse keyword intelligence map

**Date:** 25 Dec 2026
**Site:** bpulse.dev (Breakthrough Pulse), Lahore, Pakistan
**Machine-readable companion:** `docs/seo/KEYWORD-INTELLIGENCE.csv` (75 data rows, 10 clusters, ~800 recorded query variations)
**Status:** research only. Nothing under `src/` was changed.

---

## 1. What this is, and what it is not

This is a map of how buyers phrase the things bpulse sells, grouped by intent, with an honest
record of which pages currently rank and what kind of page they are.

**No search volumes, keyword difficulty scores, competitor traffic or rankings were invented.**
No keyword tool with an API key was available. Every query variation in this file was observed
from one of two live sources:

1. **Google autocomplete** (`suggestqueries.google.com`, the same endpoint Google's own search box
   uses), queried with ~180 seed phrases. This is what real people type; the engine completes it.
2. **Live web search result pages**, read for what actually ranks and how the ranking pages describe
   the offer. Observations are quoted or summarised in the `competition_evidence` column.

Where a field would need a measurement that was not taken, it says **not measured** or is left
empty. Nothing here predicts traffic.

Two consequences worth stating plainly:

- **Autocomplete shows phrasing, not demand.** "ai automation agency in multan" appearing in the
  suggestions proves someone typed it, not how many people type it. Treat the lists as a
  vocabulary of buyer language, not a demand ranking.
- **Result pages show who ranks today, not who will rank.** A page that ranks now may be there
  because of links, age or directory authority that a new studio cannot match quickly.

---

## 2. The ten clusters at a glance

| # | Cluster | Primary query | Intent | Stage | Market | Existing URL | Proposed URL | Importance | Confidence |
|---|---|---|---|---|---|---|---|---|---|
| A | AI engineering and automation | ai integration services | commercial | consideration | US, UK, UAE, AU, CA, global | `/missions/ai` | none | high | high |
| B | SaaS and MVP development | saas development company | commercial | decision | US, UK, UAE, AU, CA, global | `/missions/saas` | none | high | high |
| C | Web application development | custom web app development | commercial | decision | US, UK, UAE, AU, CA, global | `/missions/web` | none | high | high |
| D | Mobile application development | mobile app development company | commercial | decision | US, UK, UAE, AU, CA, PK, global | `/missions/mobile` | none | high | high |
| E | Team augmentation and hiring | hire dedicated software developers | transactional | decision | US, UK, UAE, AU, CA, global | `/team` | none | **low** | high |
| F | Offshore software development | offshore software development company | commercial | decision | US, UK, UAE, AU, CA, PK, global | `/about` | `/guides/studio-in-pakistan` | high | medium |
| G | Modernization and rescue | software project rescue | commercial | decision | US, UK, UAE, AU, CA, global | `/missions/ship-the-last-twenty` | none | high | high |
| H | Product discovery and validation | product discovery sprint | informational | awareness | US, UK, UAE, AU, CA, global | `/missions/architecture` | `/guides/product-discovery-sprint` | medium | high |
| I | Software costs and budgeting | custom software development cost | informational | awareness | US, UK, UAE, AU, CA, global | `/pricing` | `/guides/custom-software-development-cost` | high | high |
| J | Engineering quality and recovery | code review services | commercial | decision | US, UK, UAE, AU, CA, global | `/check` | none | high | high |

**Proposed new URLs (five, one per intent — not one per keyword):**

| Proposed URL | Serves | Why a new page is justified |
|---|---|---|
| `/guides/custom-software-development-cost` | Cluster I, and the cost questions in B, C, D | The single largest commercial-information cluster. No bpulse page answers the general cost question with numbers and sources; `/tools/mvp-cost` answers only the MVP case. |
| `/guides/studio-in-pakistan` | Cluster F, E | The least contested high-intent phrasing found anywhere in the research, and the one place bpulse's published SCCs, IP assignment and data page are a real differentiator. |
| `/guides/product-discovery-sprint` | Cluster H | Merges product discovery, technical discovery and validation into one reader and one page. The observed gap is *technical* discovery, which `/session` sells but no page explains. |
| `/guides/technical-due-diligence` | Cluster G | A different buyer (investor or acquirer) from the founder rescue buyer. Observed market pricing is $5,000–$150,000 with no fixed-price offer. |
| `/guides/legacy-modernization` | Cluster G | bpulse has no legacy page and the cluster is real, but the competitors are enterprise-scale. A guide is the honest first move; a service page is not yet justified. |

Also proposed, and already present in `docs/seo/archive/06-CONTENT-STRATEGY.md`:
`/guides/keep-repair-rebuild` (live), `/guides/mvp-cost` (live), `/guides/llm-evaluation` (live),
`/guides/fixed-price-vs-hourly`, `/guides/recover-a-failed-project`,
`/guides/tenant-isolation-checklist`, `/guides/evaluate-code-quality`,
`/guides/native-vs-cross-platform`, `/guides/ai-feature-cost`, `/guides/nearshore-vs-offshore`.

**The deliberate absences matter more than the proposals.** No page is proposed for
"ai automation agency", "hire dedicated developers", "staff augmentation", "flutter development
company", "software house lahore", "pakistan software house", or any geo variant. Reasons are in
sections 5 and 6.

---

## 3. What the live search observations showed

These are the findings that change strategy, not just vocabulary.

### 3.1 The audit market has already converged on a fixed price

Cluster G is the most instructive. Page 1 for code-audit and rescue terms is no longer generic
agency marketing. It is vendors who publish the price and the verdict:

| Vendor | Published offer |
|---|---|
| Pixel and Oak | from $1,500, 3–7 days, keep/fix/rebuild verdict |
| Heartwood | fixed $2,500, 2–3 weeks, keep-or-rebuild verdict |
| Aetherio | from €1,500, report in 2 weeks |
| Sigli | fixed-price audit, then fixed-price phases |
| The Gnar | free code read |
| Yarify | free audit by a senior engineer |

bpulse's `/check` is $1,500 with sample reports readable before purchase and the fee credited
against a build. **That is directly comparable to the best pages ranking, and it is stated in the
same terms.** This is the strongest existing asset on the site relative to observed competition.

### 3.2 Published MVP prices are rare, and buyers know it

The pages ranking for "how much does an mvp cost" are price-index articles, and they agree on one
fact: most agencies publish nothing.

- Rocketech's MVP Price Index: median starting price $13,234 across 71 agencies that show a price;
  57% of 95 agencies state no price.
- HouseofMVPs: 41% of 51 agencies published a price; median lowest published price $9,000.
- ProjectCostEstimator: $20,100–$157,850 depending on freelancer or agency.
- Tantito: US agency $25,000–$150,000; offshore $10,000–$40,000; fixed-price AI-native studio
  $3,500–$14,999.

bpulse publishes a full ladder ($0 free review, $400 session, $1,500 audit, $7,500 first release,
$18,000–$95,000 fixed project, $900–$6,000/month support). **The entire ranking layer exists because
that information is missing from vendor sites.** This is the clearest structural opportunity.

### 3.3 AI buyers search by technique and by worry, not by company

Observed AI phrasing splits three ways:

- **Buyer intent:** `ai integration services for enterprises`, `rag development services`,
  `chatgpt integration services`, `custom ai development company in usa`, `ai agent development
  company`.
- **Technique and worry:** `rag development cost`, `openai integration cost`, `human in the loop
  agents`, `rag as a service`, `openai integration with node js`.
- **Learner and job intent (not buyers):** `ai automation course free`, `ai implementation jobs`,
  `ai consulting jobs`, `ai agent development course`, `ai agent development roadmap`.

The technique-and-worry layer is where a small studio with real engineering write-ups can rank.
The company layer is directories and large agencies. The learner layer is noise for bpulse.

### 3.4 The offshore conversation is about risk, not price

For cluster F, the ranking Pakistani firms (CoreLogic, AIM Digital, Leading Folks, DEVSYNX, AAQSOLS,
Level 8, NUMVOX, AS Soft, Digimatic, Sigi, Softzee, Techanzy, OCTEK) all lead with location, team
size, time-zone overlap and a $20–$25/hour starting rate. **Almost none of them publishes contracts,
IP assignment, data-transfer terms or what happens at handover.** bpulse publishes all four
(`/legal/data`, the pricing FAQ, `/how-it-works`).

The observed rate context: Pakistani agencies advertise $20–$50/hour; dedicated developers
$1,500–$5,000/month; senior freelancers $20–$45/hour (Arc.dev 2026); Clutch lists 15 of 21
first-page Pakistan firms at $25–$49/hour. bpulse's fixed prices sit inside these expectations.

### 3.5 Frameworks, not services, drive the web and mobile searches

For clusters C and D, the ranking pages are framework pages (`nextjs development company`,
`react native development company`) and comparison lists, not generic "web app development company"
pages. The generic head term is owned by firms with hundreds of staff and Clutch review counts.

This means bpulse's `/technologies/*` pages carry more search weight than a new service page would.
It also exposes a real gap: `/technologies/flutter` does not exist and there is no Flutter project
in the library, so bpulse cannot honestly answer the Flutter query. The honest answer is
`/missions/mobile` plus "the framework is chosen after scoping".

### 3.6 Two new segments appeared in the observations

- **Reviewing AI-generated code.** Fively names "post-vibe coding code review" as a service, and
  the autocomplete now returns `codebase audit skill`, `code audit prompt`, `claude codebase audit`.
  Buyers with an app built by an AI coding tool are a real, new audience for `/check`.
- **AI feature cost.** The autocomplete returns `ai agent development cost`, `ai app development
  cost`, `rag development cost`, `openai integration cost`, but almost no page answers with
  numbers. A short section in the cost guide is enough; a separate page is not.

---

## 4. Conversational buyer questions (36)

These are the natural-language forms a founder, CTO or investor actually asks. They are the
best candidates for FAQ blocks, guide titles and voice/AI-search answers. Each is mapped to the
page that should answer it.

**Choosing and evaluating a partner**

1. Which company can build my SaaS product? → `/missions/saas`
2. How do I evaluate a software development agency? → `/guides/evaluate-code-quality`, `/standard`
3. Should I hire developers or an agency? → `/notices`, `/pricing`
4. What should I ask a software agency before signing? → `/how-it-works`
5. How do I know if a fixed price is realistic? → `/pricing`, `/how-it-works`
6. Can a small studio really deliver a production SaaS? → `/about`, `/work`
7. How do I know if an agency has done work like mine? → `/work`, `/match`
8. Do I need a dedicated team or a fixed-scope build? → `/pricing`, `/notices`
9. How do I choose between a code audit and a project rescue? → `/check`, `/missions/ship-the-last-twenty`
10. Who should run technical due diligence on a startup we are investing in? → `/guides/technical-due-diligence`

**Cost and budget**

11. How much does it cost to build an MVP? → `/tools/mvp-cost`, `/guides/mvp-cost`
12. How long does it take to build an MVP? → `/first-slice`
13. How much does a custom software project cost? → `/guides/custom-software-development-cost`
14. How much should a software project budget be? → `/guides/custom-software-development-cost`
15. How much does it cost to hire developers in Pakistan? → `/pricing`, `/about`
16. Fixed price or hourly: which is better for an MVP? → `/guides/fixed-price-vs-hourly`
17. How do I get a reliable software estimate? → `/session`
18. How much does technical due diligence cost? → `/guides/technical-due-diligence`

**Rescue and quality**

19. Who can take over an unfinished software project? → `/missions/keep-the-capability`
20. My developer left and the app is unfinished. What do I do first? → `/guides/recover-a-failed-project`
21. How do I know if my codebase is worth fixing? → `/check`, `/guides/keep-repair-rebuild`
22. Should we rewrite our app or refactor it? → `/guides/keep-repair-rebuild`
23. Who can audit our code before we raise a round? → `/check`
24. Can you finish an app built by an AI coding tool? → `/check`
25. How do I reduce software maintenance costs after launch? → `/second-chair`

**AI**

26. Can you add AI to our existing product? → `/missions/ai`
27. Do we need an AI agent or is a workflow enough? → `/missions/agents`
28. How do I ground an AI assistant in our own documents? → `/technologies/rag`
29. How do I test whether an LLM feature actually works? → `/missions/prove-the-model`, `/guides/llm-evaluation`

**Discovery and validation**

30. How do I validate my app idea before spending money? → `/read`, `/guides/product-validation`
31. What is a product discovery sprint and do I need one? → `/guides/product-discovery-sprint`
32. What happens after I send a project brief? → `/start`

**Platform and location**

33. Should I build a mobile app or a web app? → `/guides/native-vs-cross-platform`
34. React Native or Flutter for a startup? → `/missions/mobile`
35. Is it safe to outsource software development to Pakistan? → `/guides/studio-in-pakistan`
36. How do contracts, IP and data transfer work with an overseas studio? → `/legal/data`

---

## 5. Cannibalisation analysis

These are the places where two or more bpulse pages compete for the same intent. Each entry says
what to do: **differentiate**, **merge**, **canonical** or **leave**.

### 5.1 AI: six pages for one intent family

`/missions/ai`, `/missions/agents`, `/missions/model-in-the-product`, `/missions/prove-the-model`,
`/technologies/rag`, `/technologies/llms` all answer "AI" queries.

- **Verdict: differentiate, with a hard rule.** `/missions/ai` = add AI to an existing product.
  `/missions/agents` = agents that act with human approval. `/missions/model-in-the-product` =
  productionise a model that already exists. `/missions/prove-the-model` = evaluation.
  `/technologies/rag` and `/technologies/llms` = the techniques, with projects and people.
- **Risk:** "ai agent development" and "ai integration services" overlap heavily. The observed
  buyer phrase for the first is `ai agent development services`; for the second,
  `ai integration services`. Keep the titles on those exact phrases and do not let both pages
  describe "AI features".
- **Action:** one primary theme per page (already the rule in `docs/SEO-PLAN.md`). Add a
  "which one do I need" line on `/missions` so a reader is routed, not left to guess.

### 5.2 Rescue: four pages for the same problem

`/check` (audit product), `/missions/ship-the-last-twenty` (finish a stalled build),
`/missions/keep-the-capability` (inherit from a departed developer), `/read` (free review).

- **Verdict: differentiate.** The observed market separates them too: the audit vendors
  (Pixel and Oak, Heartwood, Sigli) sell the audit; the rescue vendors (Airdev, Maven, Kredosys)
  sell the takeover; the checklists (ceobee.dev, taiphamsolutions) cover the departure.
- **Risk:** "take over unfinished software project" could land on any of the four. The observed
  first step in every ranking page is "secure access, then audit", which is `/check`.
- **Action:** make `/check` the canonical entry for the audit phrase, and have
  `/missions/ship-the-last-twenty` and `/missions/keep-the-capability` link to it as the first step.
  Do not merge: they are three different situations and three different buyers.

### 5.3 MVP cost: four pages, one question

`/pricing`, `/tools/mvp-cost`, `/guides/mvp-cost`, `/first-slice`.

- **Verdict: differentiate by job, and pick one winner for the phrase.**
  `/guides/mvp-cost` is the informational answer (target "how much does an mvp cost").
  `/tools/mvp-cost` is the interactive answer (target "mvp cost calculator").
  `/pricing` is the full ladder (target "software development pricing").
  `/first-slice` is the product (target "fixed price mvp development").
- **Risk:** the guide and the calculator both answer "how much". The observed ranking pages are
  guides, not calculators, so the guide should be the primary target for the question and the
  calculator the conversion step inside it.
- **Action:** canonicalise the question to `/guides/mvp-cost`, link to `/tools/mvp-cost` and
  `/first-slice`. Do not create a second cost page for SaaS, web or mobile — those belong as rows
  in `/guides/custom-software-development-cost`.

### 5.4 Web: service, framework and cost

`/missions/web`, `/technologies/next-js`, `/technologies/react`, and the cost guide.

- **Verdict: differentiate.** `/missions/web` is the service ("custom web app development").
  `/technologies/next-js` is the framework ("nextjs development company"). `/technologies/react`
  is the component layer ("react development company").
- **Risk:** "nextjs development company" and "custom web app development" are close enough that
  both pages could target both. The observed result sets are framework-led, so the technology page
  should own the framework phrase.
- **Action:** leave as is, but make `/missions/web` link to the two technology pages and keep the
  framework phrase out of its title.

### 5.5 Mobile: service, framework and platform choice

`/missions/mobile`, `/technologies/react-native`, and the absent Flutter page.

- **Verdict: differentiate; do not create the Flutter page.**
  `/missions/mobile` owns "mobile app development company". `/technologies/react-native` owns
  "react native development company". There is no `/technologies/flutter` and no Flutter project,
  so a Flutter page would be a claim bpulse cannot evidence.
- **Risk:** "flutter development company" is a real commercial query (observed: chennai,
  ahmedabad, coimbatore, rajkot, bangalore, delhi variants). bpulse will not rank for it, and that
  is the correct outcome.
- **Action:** `/missions/mobile` should say plainly that the framework is chosen after scoping and
  that React Native is used where a shared web/mobile codebase helps.

### 5.6 Location: about, legal/data, contact, and the guides

`/about`, `/legal/data`, `/contact`, and the proposed `/guides/studio-in-pakistan`.

- **Verdict: differentiate.** `/about` = who the studio is and where ("software company in
  Lahore"). `/legal/data` = where data goes and what paperwork it needs. `/contact` = the way in.
  The guide = the whole "working with a studio in Pakistan" question.
- **Risk:** "software development company pakistan" could land on `/about`, `/contact` or the
  guide. The observed ranking layer is directories and firm homepages, so none of these will win
  the head term quickly.
- **Action:** canonicalise the head term to `/about`, and make the guide the target for the risk
  and contract questions. Add `sameAs` and a Google Business Profile for the Lahore address, as
  `docs/SEO-PLAN.md` section 6 already recommends.

### 5.7 Hiring: team, direct and second-chair

`/team`, `/direct`, `/second-chair`.

- **Verdict: leave, and be explicit.** `/team` is the profile index. `/direct` is the enquiry by
  specialist. `/second-chair` is the named engineer on your repository.
- **Risk:** "hire developers" queries will land on `/team` and read as a staffing offer, which
  bpulse does not make.
- **Action:** `/team` already says "by fixed scope, not by the hour" in its description. Keep it.
  Do not add a hiring page.

### 5.8 Guides versus services

Every proposed guide sits next to a service page.

- **Verdict: one link each, not a link block.** A guide answers the question and links to the one
  service it supports (`docs/seo/archive/04-SEARCH-ARCHITECTURE.md` section 5 already sets this rule).
- **Risk:** a guide and its service page can compete if the guide repeats the service copy.
- **Action:** the guide carries the method, the checklist and the sources; the service page carries
  the price, the scope and the enquiry. Different jobs, no shared sentences.

### 5.9 New: `/services` versus `/missions` versus `/technologies`

A `/services` hub was added to the repo during this research (buyer-language service lines, each
with an anchor: `#ai-applications`, `#ai-automation`, `#web-applications`, `#mobile-applications`,
`#saas-platforms`, `#mvp-first-release`, `#rescue-audit`). It is now the best match for the head
commercial phrases in clusters A, B, C, D and G, and the CSV's `existing_url` points there.

- **Verdict: differentiate by layer, and decide one winner per phrase.**
  `/services` = the buyer's words and the price it starts at. `/missions/*` = the discipline and the
  detail. `/technologies/*` = the framework. `/work/*` = the pattern.
- **Risk:** this is now the largest cannibalisation surface on the site. "AI automation agency",
  "custom web app development", "mobile app development company" and "software project rescue" could
  each land on `/services#…`, a `/missions/*` page, or a `/technologies/*` page. Three pages
  describing the same service is exactly the doorway pattern the site's own plan forbids.
- **Action:** pick one winner per phrase before wiring titles. The recommendation:
  `/services#…` owns the buyer-language head phrase (it is the most convertible and the most
  complete), `/missions/*` owns the discipline phrase, `/technologies/*` owns the framework phrase.
  Keep each `/services` line to the buyer's words, the scope, the boundary and the price, and let it
  link down rather than repeat the detail.
- **Do not** create a `/services/ai` page per line. One hub with anchors, as built.

### 5.10 No action needed

`/industries/*` versus `/work/*` and `/missions/*` are already separated by the content model
(industry page = the field, project page = the pattern, capability page = the service). Leave them.

---

## 6. Queries to avoid

**Brand only (secure, but not research)**

- `breakthrough pulse`, `bpulse`, `bpulse.dev` — target the homepage; no content investment.

**Job-seeker and learner intent (not buyers)**

- `software house lahore jobs`, `software house lahore internship`, `software house lahore
  internship for freshers`, `mobile app developer jobs in lahore`, `web app developer salary`,
  `web app developer roadmap`, `software developer pakistan salary`
- `ai automation course free`, `ai automation course free with certificate`, `ai implementation
  jobs`, `ai consulting jobs`, `ai agent development course`, `ai agent development roadmap`,
  `agentic ai development tutorial`, `llm development course`
- `software quality assurance jobs in lahore`, `software quality assurance jobs in karachi`,
  `software quality assurance interview questions`, `product validation engineer cadence salary`

**Wrong meaning (a different product entirely)**

- `software rescue motorola`, `software rescuepro deluxe`, `rescuezilla software` — PC recovery tools
- `nearshore vs offshore fishing`, `nearshore vs offshore energy` — geography
- `technical audit in garment industry`, `technical audit seo`, `technical due diligence of
  commercial property`, `technical due diligence in construction`, `technical scoping checklist emb`,
  `technical scoping denr` — construction, land and apparel
- `software audit` used for statutory or licence audit — bpulse audits code and security, not
  financial records or licences. Say so on `/check`.
- `product validation` in the pharmaceutical and manufacturing sense, and `product validation
  engineer` as a job title

**Gaming and consumer noise**

- `build mvp ragnarok`, `mvp+ hypixel`, `mvp+ ea`, `mvp haircut sports clips`, `how much does an
  mvp cost at sports clips`, `how much does mvp membership cost`

**Claims bpulse cannot honestly make**

- `best`, `top`, `#1`, `award-winning` software development company — no verified reviews, no awards
- `hipaa compliant software development`, `soc 2`, `iso 27001`, `pci dss` — none is held
- `hire dedicated developers`, `staff augmentation services`, `dedicated development team`,
  `outstaffing` — bpulse sells fixed scope, not seats, and the pricing page says so
- `flutter development company` — no Flutter page and no Flutter project
- `software house lahore` as a head term — no local citations yet; the route is a Google Business
  Profile, not a page

**Low commercial value**

- `software project budget template excel`, `software project budget example pdf` — template
  downloads
- `custom software development icon`, `custom software development company logo` — design intent
- `code quality check tools`, `codebase audit prompt`, `code audit skill claude` — engineers
  looking for a tool, not a partner
- `software project failures examples`, `list of failed software projects`, `failed project
  crossword clue` — news and academic, not buyers

---

## 7. The five highest-value opportunities

1. **`/guides/custom-software-development-cost`** — the largest commercial-information cluster, and
   the observed ranking layer exists only because vendors do not publish numbers. bpulse does.
2. **`/guides/studio-in-pakistan`** — the least contested high-intent phrasing found, and the one
   place bpulse's published SCCs, IP assignment and data page beat every Pakistani competitor.
3. **Rewrite `/check` around the observed fixed-price audit market** — four vendors now publish
   $1,500–$2,500 audits and two give them away; bpulse's $1,500 with readable sample reports is
   already the same shape and should be stated in exactly those terms.
4. **`/guides/product-discovery-sprint`** — the observed gap is technical discovery (architecture,
   integrations, risk), which `/session` sells at $400 but no page explains.
5. **`/guides/technical-due-diligence`** — a distinct investor/acquirer buyer, an observed
   $5,000–$150,000 market with no fixed-price offer, and a natural upgrade path from `/check`.

---

## 8. Method and limitations

**Method**

1. Inspected the repo to establish what exists: `src/app` routes, `src/content/seo-copy.ts`
   (titles, descriptions, H1s and FAQs for every public page), `src/content/guides.ts`,
   `src/content/capabilities.ts`, `src/content/missions.ts`, `src/content/knowledge.ts`,
   `src/content/services.ts`, `src/content/ladder.ts`, `src/lib/seo.ts` (`staticPublicRoutes`),
   `src/app/sitemap.ts`, and the existing SEO set in `docs/seo/`. Note that `src/content/services.ts`
   and `src/app/services/` appeared in the working tree during this research; the map was updated to
   reference the `/services#…` anchors as the buyer-language entry point.
2. Queried Google autocomplete with ~180 seed phrases across the ten clusters and recorded the
   returned suggestions verbatim as query variations.
3. Ran live web searches for the head term of each cluster and read the ranking pages, recording
   the page type (agency service page, directory, price index, guide, checklist, tool) and, where
   the page states one, the published price.
4. Classified each cluster by intent, buying stage, market, existing URL, proposed URL, competition
   evidence, commercial importance, confidence and conversion opportunity.
5. Wrote the machine-readable map (`KEYWORD-INTELLIGENCE.csv`) and this summary.

**Limitations — read before acting**

- **No volumes, difficulty or traffic.** None was measured. Every commercial-importance and
  confidence rating is a judgement from observed phrasing and observed competition, not a metric.
- **Autocomplete is a vocabulary source, not a demand source.** It reflects what has been typed
  enough to be suggested, biased by locale and by the seed phrase used.
- **Search observations are a single point in time** (25 Dec 2026), from a Pakistan-based network
  with no personalisation. Result sets vary by country, device and history.
- **No Search Console data.** bpulse has no impressions, clicks or positions yet. The first real
  demand signal will come from GSC after launch; this map should be corrected against it.
- **No backlink or authority analysis.** "Who ranks" is recorded, but not why. Directory authority
  and review counts are visible on the pages; link profiles were not measured.
- **Competitor prices are quoted as published** by those vendors on the day of research. They are
  not verified and may have changed.
- **No claim in this file is a forecast.** Nothing here predicts rankings, traffic or revenue.

**How to keep it honest**

- Add a `measured` column or a companion file once GSC has data, and replace the judgement ratings
  with real impressions and positions.
- Re-run the autocomplete sweep quarterly; AI-related phrasing is changing fastest.
- Do not add a row for a query that was not observed somewhere. If it is not in this file's
  sources, it does not belong in the map.