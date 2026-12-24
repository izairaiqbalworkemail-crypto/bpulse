# Content gaps

**Date:** 25 December 2026.
**Evidence base:** `COMPETITOR_RESEARCH.md` (same folder), all fetches run 25 Dec 2026.
**No volumes, difficulties or ranking positions are asserted.** Every priority is an
estimate based on buyer intent and competitive density as observed on 25 Dec 2026.

**Conventions**
- *Target URL* — the path this content should live at. `[new]` = does not exist in the
  sitemap today (verified against `src/lib/seo.ts` `staticPublicRoutes` and
  `src/content/guides.ts`). `[expand]` = exists; this is additional content on it.
- *Buyer query* — the literal query the page is written to answer. Not a keyword-volume claim.
- *Why bpulse* — what bpulse can say that the incumbent cannot.

**bpulse's ladder, for reference:** Read free · Session $400 · Check $1,500 (5 days) ·
First Slice $7,500 (2 weeks) · Close $18,000–$95,000 · Standing $900–$6,000/mo ·
Second Chair $2,400/mo · Capability Audit $4,000.

---

## Gap 1 — "what a fixed-price software project actually costs from Pakistan"

- **Target URL:** `/guides/pakistan-fixed-price` [new] — or extend `/guides/mvp-cost`
  [expand] if a new guide is not wanted.
- **Buyer query:** *fixed price software development pakistan* / *how much does a software
  project cost from pakistan* / *pakistan software development rates 2026*
- **Evidence:** No Pakistani competitor found publishes a fixed project band. Every
  Clutch-listed Lahore/Karachi firm publishes an **hourly** band ($25–$49/hr for Devsinc,
  InvoZone, CodeNinja, GoodCore, AB Ark; $50–$99 for Arbisoft) and a minimum project size
  ($5,000–$50,000+). innovation-insight.com publishes $25–$49/hr and $4,000–$6,600/month.
  zeebrains.com publishes $15–$35/hr. sysvoy.com publishes $20–$45/hr. algovortex.co
  publishes $22–$70/hr by seniority. **Not one publishes a fixed end-to-end price.**
- **Why bpulse:** bpulse publishes a fixed band — $18,000–$95,000 for a full project,
  with $7,500 for a first slice — which few of the firms checked publish. The page can show the arithmetic:
  what $18,000 buys in Lahore versus what the same $18,000 buys at $100/hr in London or
  New York, and what it does *not* buy. That is a page few of the Pakistani firms checked
  can write, because most publish hourly bands, not a fixed project price.
- **Priority:** High. **Impact estimate:** one of the few pages where bpulse holds a
  first-party fact the firms checked do not publish.

---

## Gap 2 — "how to read a Clutch / GoodFirms / DesignRush listing"

- **Target URL:** `/guides/how-to-read-an-agency-listing` [new]
- **Buyer query:** *are clutch reviews trustworthy* / *clutch vs goodfirms* /
  *how to choose a software agency* / *are agency directories biased*
- **Evidence:** abark.tech's own "Top 10 Custom Software Development Companies in
  Pakistan" guide states, in its own words: *"Neither platform's order is neutral: Clutch
  says it may earn a fee for some placements, and DesignRush places sponsored listings
  above organic ones."* It also discloses that it includes itself at #5 and calls that
  "an editorial choice, not a Clutch or DesignRush rank." Clutch's Pakistan developer list
  shows rating, hourly band, minimum project size and team band — all **self-reported by
  the vendor**. No page found explains what those fields actually mean or how they are
  verified.
- **Why bpulse:** bpulse is a small studio with no directory presence worth naming. It can
  write this page without flattering itself, and it can say plainly what a rating, a review
  count, a team band and a "minimum project size" each tell you and do not. The honest
  conclusion — "a directory listing tells you a vendor is real and has been paid; it does
  not tell you they can do your job" — is only credible from a vendor that is not on the
  directory.
- **Priority:** High. **Impact estimate:** weak directly, strong as a citation magnet and
  as a trust page linked from `/about` and `/notices`.

---

## Gap 3 — "what an offshore engagement from Pakistan actually looks like"

- **Target URL:** `/guides/working-with-a-pakistan-studio` [new] — or extend
  `/guides/keep-repair-rebuild`? No: keep it separate.
- **Buyer query:** *offshore software development pakistan risks* / *working with a
  pakistani development team* / *pakistan time zone overlap uk* / *is pakistan safe for
  software outsourcing*
- **Evidence:** The offshore-risk cluster (odesa.co, talentdock.co.uk, makeitsimple.co.uk,
  hirewithnear.com, maddevs.io, decode.agency, inductusgcc.com, technologyrivers.com,
  tateeda.com) is written by vendors in the UK, US and EU explaining risk to buyers.
  `inductusgcc.com` makes the sharpest observation: *"Time zone differences are blamed for
  most offshore communication failures. They are a contributing factor, but rarely the
  root cause."* `islamabadwebdeveloper.com/guides/offshore-software-development-risks` is
  the only page found that quantifies it: Pakistan is **UTC+5 all year, 4–5 hours overlap
  with the UK, 5–6 with Central Europe, and none with any US time zone**.
  `decode.agency` says offshore introduces *"legal complexity around IP ownership,
  particularly when working with partners in jurisdictions with weaker IP enforcement"* —
  and then leaves it there.
- **Why bpulse:** bpulse is *inside* the risk. It can state the zero US overlap without
  softening it, and it can then describe the mechanism it actually uses to work around it.
  It already has `/legal/data`, `/security` and `/notices`. This page joins them into one
  answer: jurisdiction, IP assignment, data transfer, overlap windows, and what a buyer
  should insist on in a contract. No Pakistani studio found has written it.
- **Priority:** High. **Impact estimate:** the highest-trust page available to bpulse; it
  converts a fear into a process.

---

## Gap 4 — "code audit: what keep, repair or rebuild means in practice"

- **Target URL:** `/guides/keep-repair-rebuild` [expand] — already exists; add the
  worked-example and the price-anchor section.
- **Buyer query:** *code audit cost* / *should i rebuild or refactor* / *audit before
  rewrite* / *code audit fixed price*
- **Evidence:** The audit product exists but the price is almost always withheld:
  BolderApps **$5,000 fixed**; Yarvixo **from $2,500 fixed**; Aivora Studios, Brocoders,
  ace8.io and AZ Consulting all say "fixed price" with **no figure**; ValueCoders and
  Softjourn publish no price and give a duration instead (Softjourn: "1 to 4 weeks
  depending on the size of the codebase"). `gun.io/blog/resources/code-audit/` is a pure
  thought-leadership article with no product. **bpulse's The Check at $1,500 fixed for
  five business days is the lowest fixed audit price among the firms checked in this research.**
- **Why bpulse:** bpulse can publish the verdict format itself — a sample report, the three
  possible verdicts, and what each one triggers. `/check-reports.ts` already exists in the
  codebase, so there is likely real material to draw on. The page should show the actual
  shape of a report, not describe it.
- **Priority:** High. **Impact estimate:** a lower published fixed price than the firms
  checked, with a shorter commitment.

---

## Gap 5 — "what a first release is for, and why two weeks"

- **Target URL:** `/guides/first-release-not-mvp` [new] — or extend `/first-slice` [expand]
- **Buyer query:** *mvp vs prototype vs poc* / *what is a first release* / *how small can
  a first version be* / *fixed price mvp 2 weeks*
- **Evidence:** The MVP-cost guide space is crowded with ranges and calculators:
  `mvpdevelopment.company`, `mvpfy.co`, `asyncforge.com`, `techtek.io`,
  `digitalheroesco.com`, `uniqueside.io`, `solvspot.com`, `aytechsol.com`, `perimattic.com`
  — **ten calculator pages in one search**, all returning ranges. The productised tier
  publishes tiers but not definitions: HouseofMVPs sells Validate $3,999 / Launch $7,499 /
  Scale from $14,999; Shipkit sells from $14,900 / from $24,900. None of the pages checked defines
  *what is in a first release* well enough that a buyer can scope their own.
- **Why bpulse:** bpulse sells exactly one working thing in two weeks for $7,500, which is
  *inside* the incumbent band (HouseofMVPs $7,499/14 days; above Gigabit's $3,990 floor;
  below Shipkit's $14,900). It cannot win on price, so it should win on definition: a page
  that tells a buyer how to choose the one thing, and warns them that a first release is
  not a finished product. That is honest, and it is the opposite of what the tier sells.
- **Priority:** High. **Impact estimate:** medium directly; high as a differentiator
  against the productised tier.

---

## Gap 6 — "how to test whether an LLM feature actually works"

- **Target URL:** `/guides/llm-evaluation` [expand] — already exists.
- **Buyer query:** *how to evaluate an llm feature* / *rag evaluation* / *llm fallback
  strategy* / *how to test an ai agent before production*
- **Evidence:** "AI development" pages from Appinventiv, Simform, tkxel, 10Pearls,
  Intellectsoft and ScienceSoft are all generic capability pages. Appinventiv runs a whole
  `/inventivai` AI knowledge hub; Simform runs eight named accelerators (PexAI, TrueMorph,
  NeuVantage, Data360, ThoughtMesh, MedNoteDX, CodeTools, ShopSavvy). **None of the pages
  fetched describes an evaluation set, a fallback path, or a way to prove the model works.**
  The closest technical content found was 10Pearls' "Know Your Agent (KYA)" and "Risk of AI
  Sycophancy in Agentic AI" blog posts (Dec 2026) — adjacent, not the same.
- **Why bpulse:** bpulse already has `/guides/llm-evaluation`, `/missions/prove-the-model`
  and `/missions/model-in-the-product`. The gap is not the topic, it is depth: real
  evaluation sets, the cost of being wrong per feature, and the human path when the model
  is unsure. `src/content/guides.ts` already contains the line *"Every feature needs a
  fallback. If the model is unsure, say so and offer the human path. A feature that guesses
  is worse than a form."* That sentence is more useful than most competitor pages.
- **Priority:** High. **Impact estimate:** low search volume, very high buyer quality and
  few dedicated pages found.

---

## Gap 7 — "what to do when the agency you hired has already built it"

- **Target URL:** `/check` [expand] with a new `/guides/taking-over-an-inherited-codebase`
  [new]
- **Buyer query:** *another agency built my app badly* / *take over a software project from
  another vendor* / *inherit a codebase* / *vendor handover checklist*
- **Evidence:** The audit competitors (BolderApps, Yarvixo, Aivora, ace8, Brocoders,
  ValueCoders, Softjourn, AZ Consulting) all sell the audit but **none of the pages fetched
  covers the handover itself** — repository access, credential transfer, documentation
  state, what to do when the previous vendor will not cooperate. `decode.agency` mentions
  "vendor lock-in" as a risk in one line. bpulse's `/notices` and `/direct` suggest it has
  opinions here.
- **Why bpulse:** this is a service bpulse is structurally positioned to sell, because it
  does not need to be the original builder. A handover checklist is a genuinely useful
  artefact that can be published in full without giving away the audit.
- **Priority:** Medium-High. **Impact estimate:** low volume, very high intent, and it
  feeds The Check directly.

---

## Gap 8 — "how to choose between an in-house team, a freelancer, an offshore studio and a productised MVP shop"

- **Target URL:** `/guides/hire-options` [new]
- **Buyer query:** *agency vs freelancer vs in-house* / *should i hire a development agency
  or freelancers* / *fixed price vs hourly development*
- **Evidence:** HouseofMVPs publishes exactly this comparison — *Agency / Freelancer /
  No-Code / HouseofMVPs* with a timeline and price row — on `/mvp-development` and
  `/saas-mvp-cost`. Intellectsoft publishes an hourly-rate-by-region table (US $150–250,
  Western Europe $100–180, Eastern Europe $50–95, LATAM $45–85, India/SEA $25–60) and a
  project-cost-by-type table (AI PoC $15K–50K, custom ML $40K–150K, LLM app $50K–200K,
  enterprise AI platform $150K–600K+, single-skill augmentation $8K–20K/mo). **Pakistan is
  absent from Intellectsoft's region table** — that is the gap.
- **Why bpulse:** bpulse can add the fifth column that nobody includes: a small fixed-price
  studio in Pakistan, with its real price band, and an honest account of what it is good
  for (a defined scope, a first release, an audit) and what it is not (a 40-person delivery
  programme, 24/7 cover, US business hours). The `dee.agency` article
  (`/articles/fixed-price-vs-hourly-for-an-mvp/`) already frames fixed-vs-hourly as the
  buyer's real question.
- **Priority:** Medium-High. **Impact estimate:** medium volume, high buyer sophistication.

---

## Gap 9 — "what to do about the AI in the product we already shipped"

- **Target URL:** `/missions/model-in-the-product` [expand]
- **Buyer query:** *our ai feature is inaccurate* / *llm feature hallucinating in
  production* / *fix an ai feature that does not work*
- **Evidence:** This is a gap in the *service* pages, not the article pages. 10Pearls'
  Dec 2026 blog has "Risk of AI Sycophancy in Agentic AI" and "Technical Debt Security
  Risks: Why AI Raises the Stakes" — both about risk in the abstract. tkxel sells "AI
  Workflow Automation" and "AI Agents" with outcome metrics (60% response-time cut) but no
  remediation path. None of the pages checked sells "your shipped AI feature is wrong; come and fix it".
- **Why bpulse:** `/missions/model-in-the-product` and `/missions/prove-the-model` already
  exist. The gap is a service page that names the failure mode and the price of fixing it
  ($400 Session, or $1,500 Check). This is a high-intent query with almost no competition
  because most vendors are still selling the build, not the repair.
- **Priority:** Medium-High. **Impact estimate:** low volume, very high conversion intent.

---

## Gap 10 — "how much an AI feature costs, stated plainly"

- **Target URL:** `/tools/mvp-cost` [expand] with an AI branch; or `/guides/ai-feature-cost` [new]
- **Buyer query:** *how much does an ai feature cost* / *rag app cost* / *ai agent
  development cost*
- **Evidence:** Intellectsoft publishes an AI-specific cost table (PoC $15K–50K; custom ML
  + integration $40K–150K; LLM/gen-AI app $50K–200K; enterprise AI platform $150K–600K+).
  Appinventiv publishes `/blog/ai-development-cost/` and `/guide/healthcare-app-development-cost/`.
  HouseofMVPs publishes AI tiers (agents from $1,500, AI MVP from $7,499, AI integration
  from $4,999). **These are the only three AI-cost sources found, and they span a 40x
  range** ($1,500 agent to $600K platform). bpulse's AI work starts at $400 (Session) and
  $7,500 (First Slice).
- **Why bpulse:** bpulse can be the low end of that range *and* say so. A page that
  publishes what an AI feature costs at $7,500 and what it costs at $200,000, and what the
  difference actually is, is more useful than either extreme.
- **Priority:** Medium. **Impact estimate:** medium volume; the risk is that the answer
  looks cheap, so the page must be explicit about what the cheap end does not include.

---

## Gap 11 — "the fixed-price contract: what is actually in writing"

- **Target URL:** `/how-it-works` [expand] or `/standard` [expand]
- **Buyer query:** *fixed price software contract what to look for* / *scope creep
  protection* / *fixed price vs time and materials contract*
- **Evidence:** Arbisoft's contact form asks for a budget bracket and offers an NDA before
  the discovery call — but publishes no contract terms. HouseofMVPs publishes payment terms
  explicitly ("50% on signed SOW, 50% on delivery via Stripe, ACH, or wire") and a
  guarantee ("overruns are our cost"). VentureDive publishes an engagement-model *name*
  ("Fixed Cost Project") with no terms. Intellectsoft says an estimate arrives in 3–5 days.
  **None of the pages checked publishes the shape of the fixed-price SOW itself.**
- **Why bpulse:** bpulse's entire positioning is "fixed scope, agreed in writing before any
  code". Showing what that writing contains — acceptance criteria, an explicit out-of-scope
  list, how a change becomes a written quote, who carries overruns — is the single most
  differentiating artefact available, because it is procedural rather than promotional.
- **Priority:** Medium-High. **Impact estimate:** low volume, high conversion impact, and
  it directly supports `/pricing` and `/how-it-works`.

---

## Gap 12 — "PSEB, IT exports and what 'registered in Pakistan' means for a foreign buyer"

- **Target URL:** `/guides/pakistan-it-exports` [new] — or `/about` [expand]
- **Buyer query:** *pseb registered software companies* / *pakistan it exports 2026* /
  *is pakistan a safe outsourcing destination*
- **Evidence:** PSEB's "600,000 IT professionals" figure is repeated by
  innovation-insight.com and several buyer's guides. Systems Limited (founded 1977, PSX:
  SYS, Rs 53.44bn revenue 2023) and NETSOL (Nasdaq: NTWK, ~1,460 employees, CMMI Level 5)
  are the two publicly listed proofs that Pakistani software companies can be large and
  audited. **No page found connects the two** — the industry statistic and the listed
  companies — into an argument a foreign buyer can act on.
- **Why bpulse:** bpulse can write the honest version: the industry is real and long-lived,
  the largest firms are publicly listed and audited, the small-studio end is where the
  hourly-rate race happens, and here is what to check regardless of where the vendor sits.
  That is a page a vendor with no awards to sell is uniquely able to write.
- **Priority:** Medium. **Impact estimate:** low volume, high trust value, useful for
  procurement-facing buyers.

---

## Summary table

| # | Target URL | Buyer query (core) | Priority | Impact estimate | Competitor can copy? |
|---|---|---|---|---|---|
| 1 | `/guides/pakistan-fixed-price` [new] | fixed price software development pakistan | High | High | **No** — no Pakistani firm has a fixed band |
| 2 | `/guides/how-to-read-an-agency-listing` [new] | are clutch reviews trustworthy | High | Medium | No — requires not being on the directory |
| 3 | `/guides/working-with-a-pakistan-studio` [new] | offshore software development pakistan risks | High | High | No — requires being in Pakistan |
| 4 | `/guides/keep-repair-rebuild` [expand] | code audit cost | High | High | Yes, but not at $1,500 |
| 5 | `/guides/first-release-not-mvp` [new] | mvp vs prototype vs poc | High | Medium | Yes — definition, not price |
| 6 | `/guides/llm-evaluation` [expand] | how to evaluate an llm feature | High | Medium | Yes — but few pages do |
| 7 | `/guides/taking-over-an-inherited-codebase` [new] | take over a project from another vendor | Med-High | Medium | Yes |
| 8 | `/guides/hire-options` [new] | agency vs freelancer vs in-house | Med-High | Medium | Yes |
| 9 | `/missions/model-in-the-product` [expand] | our ai feature is inaccurate | Med-High | Medium | Yes |
| 10 | `/tools/mvp-cost` [expand] | how much does an ai feature cost | Medium | Medium | Yes |
| 11 | `/how-it-works` / `/standard` [expand] | fixed price contract what to look for | Med-High | High | Yes — but it is their process |
| 12 | `/guides/pakistan-it-exports` [new] | pseb registered software companies | Medium | Low-Medium | No — needs listed-company context |

**Do not build:** another MVP-cost calculator. Ten already rank in one search, and all of
them return ranges. bpulse's existing `/tools/mvp-cost` should be *sharpened*, not
replaced, and the differentiator is that it ends in a published fixed price.

**Do not build:** "top 10 software companies in Pakistan", city pages, or any
"X development company in Y" doorway. Saturated, and bpulse cannot evidence the claims.