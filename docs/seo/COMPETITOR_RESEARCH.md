# Competitor research — live web, evidence-backed

**Date of research:** 25 December 2026 (all fetches and searches below were run on this date).
**Researcher:** subagent, working for the bpulse SEO engagement.
**Method:** live web search + live page fetches. No ranking positions and no traffic
numbers are claimed anywhere in this file. Where a number comes from a third party
(Clutch, a competitor's own blog, an aggregator), it is labelled as such. Where a page
could not be fetched, that is stated.

**bpulse's own published ladder** (`src/content/ladder.ts`, read 25 Dec 2026):
The Read **free** · The Session **$400** · The Check **$1,500** (5 days) ·
The First Slice **$7,500** (2 weeks) · The Close **$18,000–$95,000** fixed ·
Standing **$900–$6,000/mo** · Second Chair **$2,400/mo** · Capability Audit **$4,000**.

---

## 0. Fetch log — what was actually retrieved

| Target | Result |
|---|---|
| `https://thoughtbot.com/` | **fetched, full page** |
| `https://thoughtbot.com/hire-us` | **fetched, full page** |
| `https://www.netguru.com/` | **fetched, full page** |
| `https://www.10pearls.com/` | **fetched, full page** |
| `https://www.arbisoft.com/` | **fetched, full page** |
| `https://venturedive.com/` | **fetched, full page** |
| `https://tkxel.com/` | **fetched, full page** |
| `https://simform.com/` | **fetched, full page** |
| `https://www.appinventiv.com/` | **fetched, full page** |
| `https://www.toptal.com/` | **fetched, full page** |
| `https://www.houseofmvps.com/pricing` (+ 5 related pages) | **fetched via search index, page bodies returned** |
| `https://shipkit.us/pricing` (+ 8 related pages) | **fetched via search index, page bodies returned** |
| `https://netsoltech.com/llms.txt`, `netsolpk.com/why-netsol`, Wikipedia | **fetched via search index, page bodies returned** |
| `https://www.sciencesoft.net/` | **FAILED — request timed out, twice.** Detail below is from Clutch search snippets only. |
| `https://www.bairesdev.com/` | **FAILED — HTTP 403** (bot-blocked). Detail below is from Clutch/search snippets only. |
| `https://www.epam.com/` | **FAILED — HTTP 403** (bot-blocked). **No verified detail captured.** |
| `https://clutch.co/pk/developers` | **FAILED — HTTP 403.** Clutch figures below come from third-party pages that quote Clutch, not from Clutch directly. |
| `https://www.toptal.com/developers/hire-developers` | **FAILED — HTTP 404.** The live Toptal homepage was fetched instead. |

Everything else in the table is marked either `fetched` or `search snippet (page not fetched)`.

---

## 1. Competitor table (30 verified entries)

"Verified" means the fact was visible on a page body or snippet retrieved on 25 Dec 2026.

### 1.1 Premium networks and global enterprise

| # | Domain | High-value page | Positioning / target buyer | Publishes pricing? | Content assets | Case studies | Team transparency | Geography | Conversion path | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | toptal.com | `/` | "Top 3% of freelance talent"; buyers who want pre-vetted individuals by the hour/month, not a project | **No rate card.** Homepage sells "Hire Top Talent"; third-party sources report a $79/mo subscription + $500 refundable deposit and $60–$200+/hr (not verified on toptal.com) | Talent blog by discipline, `/insights`, `/why`, `/top-3-percent`, publications | Client logos (Bridgestone, Motorola, Salesforce); individual talent profiles with "Previously at Apple/Google" | Individual profiles public; no studio team page | Global distributed network | `/hire` form → "talk to an industry expert", "average time to match under 24 hours", trial period | fetched |
| 2 | thoughtbot.com | `/`, `/hire-us` | Senior product studio for "high-stakes and regulated environments"; healthcare, fintech, insurance | **No prices published.** No pricing page linked from `/hire-us` | Blog, `/playbook`, Design Sprint Guide, tech-leadership resources, open source, podcast, Twitch/YouTube, `llms.txt` | **Named clients with metrics:** CloseKnit Health (10x release speed), HBR, Postmates, MoMA, DigitalOcean, Planned Parenthood, Kickstarter, Disney, Merck | Team headshots on home; `/our-company` | Americas, Europe, West Asia, Africa; US + UK phone numbers | `/hire-us` → a 5-minute qualifying form, no price anchor | fetched |
| 3 | netguru.com | `/` | "AI-native software delivery"; enterprise + composable commerce | **No prices published.** CTA is `/estimate-project` | Blog, resources, Silk design system, AI product discovery tool, podcast | **Named clients with metrics:** Delivery Hero, Vinted GO, OLX/Otodom (21% conversion), Żabka, UBS, Metro Brazil, IKEA, VW, Careem | Author bylines on blog posts (e.g. Tomasz Grynkiewicz, Robert Scholz) | Poland HQ (Poznań), worldwide | `/estimate-project` → "Get in touch" | fetched |
| 4 | 10pearls.com | `/` | "AI-Native Global Digital Engineering Partner"; enterprise digital transformation | **No prices published.** Budget is *asked*, not given | Blog, `/news-insights`, AI whitepapers, `/ai-solutions` (Flow, Sure, Drive, Guard), ValuePath framework | **Named clients:** PayPal, Verizon, Coca-Cola, TransUnion, Elevance Health, Vodafone, AARP, Exelon. Metrics: 80% order fall-out reduction, $1.7M+ billing saved | `/about` with people section; 1,400+ team claimed | **4 continents.** Explicitly lists **Karachi, Lahore, Islamabad** alongside Washington DC, Chicago, London, San José, Medellín, Lima, Riyadh | `/get-in-touch` → "hop on a discovery call" | fetched |
| 5 | arbisoft.com | `/` | "Engineering software solutions since 2007"; enterprise modernisation + AI | **No prices published.** Budget bracket *asked* in the form: `<$50k`, `$50k–100k`, `$100k–200k`, `$200k–500k`, `>$500k` | Blog, **whitepapers**, **executive briefs**, podcasts, `/how-we-work` | **Named clients:** edX/Open edX (3,000+ PRs), KAYAK, Careem, Insurify, World Bank, MIT, HyperJar, Indeed, Alfred, Travly | `/about/leadership`, named client testimonials with titles (Ed Zarecor/edX, Paul English/Kayak) | Lahore HQ + Karachi + Islamabad; Plano TX, Berlin, Riyadh, Doha | Discovery call → expert input → proposal; **NDA offered before the call** | fetched |
| 6 | venturedive.com | `/` | Data/AI + digital transformation; **MENA-heavy** | **No prices published.** Engagement models listed by *name only*: "Fixed Cost Project", "Teams as a Service" | Blog, case studies, podcasts, news | **Named clients with metrics:** Careem (50M+ customers), Simplifi (99.93% card issuance reduction), Vital Pakistan Trust (51% under-5 mortality reduction), Roland Berger, RTA, Unilever, Souqalmal | Named BD head on contact block; regional site variants | Pakistan + KSA + MEA + NA + APAC (`/ksa`, `/mea`, `/na`, `/apac`) | Contact → discovery call → NDA → delivery plan | fetched |
| 7 | tkxel.com | `/` | "AI-native technology partner for growing businesses" | **No prices published.** CTA `/contact-us` | Blog, **white papers**, **webinars**, **podcast**, resources hub | **Named clients with metrics:** Signal (25% faster lead-to-close, 35% fewer missed opportunities), Tenexity, CCOF (50% faster discovery), Canvs (10x scalability), BBJ Latavola (60% response-time cut), GreenGro (50% support reduction) | Named speakers on podcasts (Benjamin Linares, Adeel Arshad); 4.9/5 on Clutch quoted | 18+ years, 1,000+ professionals, 150+ AI staff; US-facing | `/contact-us` | fetched |
| 8 | simform.com | `/` | "AI-native engineering for digital products & enterprise" | **No prices published.** CTA "Book a Consultation Call" | Blog, **ebooks**, whitepaper, podcast, webinar, **8 named AI accelerators** (PexAI, TrueMorph, NeuVantage, Data360, ThoughtMesh, MedNoteDX, CodeTools, ShopSavvy) | **Named clients:** Cisco, Twilio, VMware, Bank of America, Mitsubishi, Fujifilm, Hyundai Glovis, Red Bull, Bon Appetit, Pentair, Goruck. Metrics: 80% data accuracy, 70% quote-time cut, 20x search speed | Author bylines (Hiren Dhaduk) | US + India | Book a consultation call | fetched |
| 9 | appinventiv.com | `/` | Mobile-first product engineering + AI; very large service/industry page farm | **No prices published.** CTA "Schedule Free Consultations" | Blog, **guides**, press releases, `/inventivai` AI knowledge hub, FAQ, compliances | **Named clients with metrics:** KFC (50% of orders via native app, 22% conversion up), Adidas (2M+ downloads), IKEA, Domino's (23% conversion), Americana, Flynas, Honda, Dr. Reddy's | `/core-team` page | India + US + UAE; OpenAI "Select Partner" and Anthropic "Preferred Services Partner" badges | Schedule free consultation | fetched |
| 10 | intellectsoft.net | `/` | Enterprise custom software + AI | **No prices on own site** (per third-party check). Clutch-listed: **min project $50,000+**, **$50–$99/hr**, 50–249 staff | Blog (incl. self-published "Top 10 …" listicles), case studies | Claims 35 Fortune 1000 companies; names Eurostar, EY, Harley-Davidson, LSE, Universal Pictures | Not verified on own site | Miami FL HQ +3; delivery in Eastern Europe, LATAM, India; London presence | Contact → 3-day email → optional NDA → estimate in 3–5 days | search snippet (site not fetched) |
| 11 | sciencesoft.net | `/` | IT consulting since 1989; enterprise | **No prices on own site** (per third-party check). Clutch-listed: **min project $5,000+**, **$50–$99/hr**, 250–999 staff | Pricing-models guide at `scnsoft.com/about/how-we-work/pricing-models` | Not captured | Not captured | McKinney TX; Ukraine/Poland delivery | Contact for quote | search snippet (site **not fetched** — timed out) |
| 12 | bairesdev.com | `/`, `/staff-augmentation/` | Nearshore staff augmentation from LATAM | **No public rate card.** Claims engineers "run 30–50% less than the fully loaded cost of a local hire". Clutch-listed: **min $50,000+**, **$50–$99/hr**, 1,000–9,999 staff | Blog (`/blog/staff-augmentation/`) | Not captured | Not captured | LATAM nearshore + US | Staff augmentation enquiry | search snippet (site **not fetched** — 403) |
| 13 | epam.com | — | Global IT services giant | Not captured | Not captured | Not captured | Not captured | Global | Not captured | **not fetched (403)** |
| 14 | netsoltech.com / netsolpk.com | `/products/transcend` | **Product company, not a services studio.** Asset-finance & automotive-retail software (Transcend platform) | N/A — licence product | `llms.txt` (machine-readable), product/solution/service pages | Claims 350+ implementations, 200+ customers, $500B+ assets managed | Nasdaq-listed (NTWK); ~1,460 employees FY2025 | Lahore (IT Village) + Encino CA, London, Sydney, Beijing, Shanghai, Bangkok, Jakarta | Sales enquiry | fetched (via search index) |
| 15 | systemsltd.com | — | **Pakistan's largest IT company.** Founded 1977, PSX-listed (SYS), Rs 53.44bn revenue (2023) | Not published | Corporate/annual-report material | Subsidiaries Techvista, Systems Arabia, Systems Misr, NdcTech | Public-company disclosure | Lahore HQ; North America, Middle East, Africa | Corporate enquiry | search snippet (Wikipedia + LinkedIn + Clutch quote) |
| 16 | devsinc.com | — | Lahore software + product development, 1,000–9,999 staff | Clutch-listed: **min $10,000+**, **$25–$49/hr**; typical project $50k–$199,999 | Not captured | Not captured | 28 verified Clutch reviews at 5.0 | Lahore (Ghazi Road), San Jose CA, Dubai, London, Riyadh | Contact | search snippet (site not fetched) |

### 1.2 Pakistani mid-tier and the "software house" category

| # | Domain | High-value page | Positioning | Publishes pricing? | Notes | Source |
|---|---|---|---|---|---|---|
| 17 | invozone (Clutch profile) | — | Custom software + AI engineering; **Toronto HQ, Lahore dev centre** | Clutch-listed: **min $10,000–$49,999**, **$25–$49/hr** | 58 verified Clutch reviews | search snippet |
| 18 | codeninja (Clutch profile) | — | AI, blockchain, web apps | Clutch-listed: **min $25,000+**, **$25–$49/hr**, 250–999 staff | Lahore | search snippet |
| 19 | goodcore (Clutch profile) | — | Custom software | Listed at **$25–$49/hr** in a third-party guide | — | search snippet (AB Ark guide, 4 Dec 2026) |
| 20 | abark.tech | `/top-pakistan-custom-software-development-companies/` | Publishes a "Top 10 Custom Software Development Companies in Pakistan" guide — **and discloses it includes itself at #5** | No | Its own disclosure is unusually honest for this category: "That position is an editorial choice, not a Clutch or DesignRush rank." States Clutch/DesignRush are not neutral. | fetched via search index |
| 21 | codecreatives.com **and** code-creatives.com | `/`, `/services`, `/industries` | Laravel/eCommerce web apps; "we work with founders and operational teams" | **No published prices** | Two near-identical domains for the same studio. No pricing page on either. | search snippet |
| 22 | burhanisolutions.com.pk | `/`, `/faq`, `/point-of-sale`, `/advance-accounting` | Desktop-style business software (POS, accounting) for Pakistani firms | **No published prices** | "used since 15+ years by more than 20 clients". Product-led, not project-led. | search snippet |
| 23 | innovation-insight.com | `/software-development-company-pakistan`, `/offshore-software-development` | Lahore + Sialkot; "senior and lead engineers" for US/EU | **Yes — hourly.** Publishes **$25–$49/hr**, **$4,000–$6,600/month** | One of the few Pakistani studios publishing a rate band publicly. Cites PSEB's 600,000 IT professionals figure and UTC+5 overlap. | search snippet |
| 24 | codeflamme.com | `/software-development-company-pakistan` | Lahore; "senior-only teams, NDA-first conversations, full IP transfer, direct communication with the engineers" | Not captured | Positioning is close to bpulse's on trust/IP, but no published fixed price seen. | search snippet |
| 25 | vexosoft.com | `/blogs/vexosoft-top-software-development-company-in-pakistan…` | Islamabad; serves UK/EU/ME/NA | Not captured | Uses a self-serving listicle on its own blog to rank for the category term. | search snippet |
| 26 | hatechnologies.net | `/software-development-company-pakistan` | Islamabad; CMMI Level 2; "16 years", "1,500 clients", "9 countries" | Not captured | Claim-heavy page. | search snippet |
| 27 | software.clickmasters.pk | `/blog/custom-software-development` | "Over eight years"; US/EU/ME | Not captured | — | search snippet |
| 28 | nextinnovationstech.com | `/software-development-company-pakistan` | PSEB-registered; custom web/mobile/AI/enterprise | Not captured | — | search snippet |
| 29 | fistasolutions.com, zeebrains.com, devzent.com, thinkdexsystems.com, riggt.com | each `/blog/…software-development-company-pakistan` | All publish a **buyer's guide / checklist** for the same query | No | The "software development company Pakistan" query is dominated by agency-authored checklists. zeebrains quotes **$15–$35/hr** for Pakistan vs $100–$150 UK. | search snippet |
| 30 | zeebrains.com / devzent.com / islamabadwebdeveloper.com | offshore + Pakistan guides | Rate + timezone guidance | No | islamabadwebdeveloper.com states Pakistan is UTC+5, **4–5h overlap with UK, 5–6h with Central Europe, none with US** — the most honest timezone statement found. | search snippet |

### 1.3 Productised fixed-price tier (bpulse's direct price band)

| # | Domain | Published price | Timeline | Notes | Source |
|---|---|---|---|---|---|
| 31 | houseofmvps.com | **$3,999 POC (7 days)** · **$7,499 MVP (14 days)** · from **$14,999** Scale · AI agents from $1,500 · mobile from $5,999 · internal tools from $4,999 | 7–28 days | Publishes a **research page of other agencies' published prices** (`/research/mvp-agency-published-prices-2026`) and comparison pages (`/compare/houseofmvps-vs-webscension`, `/compare/houseofmvps-vs-bairesdev`). Claims 50+ MVPs, $10M+ raised by clients. 50% on SOW, 50% on delivery. | fetched |
| 32 | shipkit.us | **from $14,900** production MVP (4–6 weeks) · **from $24,900** custom platform (6–9 weeks) · **$490** codebase review | 4–9 weeks | San Diego studio; "pricing is set by scope, not by postcode". Sells a cheap codebase review as an entry product. | fetched |
| 33 | buildmvpf.t / BuildMVPFast | **from $1,999** + **$999/mo** support | 14 days (claim) | Cited inside HouseofMVPs' research page, not fetched directly. | search snippet (secondary) |
| 34 | webscension | **$2,997** MVP | ~2 weeks | Guarantee: "first paying customer within 90 days or a full refund". Cited inside HouseofMVPs' comparison page, not fetched directly. | search snippet (secondary) |
| 35 | minidev.pro | **$5,000 (14 days)** / from **$10,000** | 14–30 days | Publishes an MVP cost calculator + blog. (Figures from the earlier SEO plan; **not re-verified today.**) | unverified today |
| 36 | paralect | $2,900 (14 days) claimed in the earlier plan | — | **The live domain is now a growth-marketing agency** (search result for paralect.com on 25 Dec 2026 describes ads/cold email/SEO). **Do not cite the old figure.** | search snippet |

### 1.4 Code-audit competitors (directly comparable to The Check at $1,500)

| # | Domain | Page | Published price | Notes | Source |
|---|---|---|---|---|---|
| 37 | bolderapps.com | `/offers/code-audit` | **$5,000 fixed** | "ends with an order of work, not a list of problems"; every finding confirmed | search snippet |
| 38 | yarvixo.com | `/code-audit` | **from $2,500 fixed** | Contrasts audit vs code review explicitly | search snippet |
| 39 | aivorastudios.com | `/rescue-audit` | Fixed price, **figure not published** | "what is broken, what is salvageable, and what…" | search snippet |
| 40 | ace8.io | `/code-audit` | Fixed price, **quote on request** | "legacy and AI-built code"; gives a date before you commit | search snippet |
| 41 | brocoders.com | `/services/software-code-audit` | Fixed price, **figure not published** | "what can be kept and what has to be rebuilt with the cost of each" | search snippet |
| 42 | valuecoders.com | `/solutions/codebase-assessment` | Not published | "ranked findings, the evidence for each, and an estimated cost for each way of fixing them" | search snippet |
| 43 | softjourn.com | `/code-audit-services` | Not published | "1 to 4 weeks depending on the size of the codebase" | search snippet |
| 44 | azconsulting.services | `/code-audit/` | Fixed price per codebase, **figure not published** | Priced per codebase, not per hour | search snippet |
| 45 | gun.io | `/blog/resources/code-audit/` | **Not a product** — thought-leadership article | Shows the *informational* side of the query is winnable by a good article. | search snippet |

### 1.5 MVP-cost calculator / tool competitors (bpulse's `/tools/mvp-cost`)

| # | Domain | Page | Source |
|---|---|---|---|
| 46 | mvpdevelopment.company | `/tools/mvp-cost-calculator` | search snippet |
| 47 | mvpfy.co | `/mvp-cost-calculator` | search snippet |
| 48 | asyncforge.com | `/tools/mvp-cost-calculator` | search snippet |
| 49 | techtek.io | `/tools/mvp-cost-estimator/` | search snippet |
| 50 | digitalheroesco.com | `/tools/mvp-cost-calculator` | search snippet |
| 51 | uniqueside.io | `/tools/mvp-cost-calculator` | search snippet |
| 52 | solvspot.com | `/tools/saas-mvp-cost-calculator` | search snippet |
| 53 | aytechsol.com | `/blog/saas-mvp-cost-calculator` (UK pricing angle) | search snippet |
| 54 | perimattic.com | `/mvp-development-cost/` | search snippet |

**Ten calculator pages surfaced in one search.** This is a saturated sub-niche.

---

## 2. Which competitor pages rank for commercially valuable queries, and why buyers might prefer them

**Not measured.** No ranking positions and no traffic were measured for this research. The
observations below are qualitative inferences from what the pages themselves say and from
search-result composition, and are marked as inferences.

### 2.1 Queries where the incumbent is a marketplace or a directory, not a studio

- **"hire AI developers", "hire dedicated developers"** → Toptal, Arc.dev, Turing, Andela.
  Buyer intent is *a person*, not a project. Toptal wins on the credibility of its
  screening claim ("top 3%") and on individual talent profiles showing "Previously at
  Apple". bpulse should not compete here — it does not sell staff.
- **"top software development companies in Pakistan"** → **TheManifest**, **GoodFirms**,
  **Clutch**, **DesignRush**, plus **agency-authored "top 10" listicles** (abark.tech,
  centangle.com, vexosoft.com). Directory listings win because buyers are doing a
  shortlist, and the directories supply ratings and review counts. Note the conflict of
  interest: abark.tech's own guide includes itself and says so; Clutch says it may earn
  a fee for placements; DesignRush places sponsored listings above organic ones.

### 2.2 Queries where a studio page is the incumbent

- **"MVP development company" / "how much does an MVP cost"** → a mix of productised
  studios (HouseofMVPs, Shipkit) and cost-guide content. This is the only cluster where
  bpulse's published $7,500 sits *directly inside* the incumbent band. HouseofMVPs at
  $7,499 for 14 days is the closest direct competitor on price; Shipkit at $14,900 is
  above it.
- **"software development company in Pakistan"** → a dense field of Pakistani studios
  publishing the same three things: an hourly rate band, a team count, and Clutch/GoodFirms
  badges. See §3.

### 2.3 Why a buyer might prefer an incumbent

1. **Named logos and metrics.** Netguru (IKEA, VW, Delivery Hero), 10Pearls (PayPal,
   Verizon), tkxel (Signal, Canvs), Simform (Cisco, Bank of America), Appinventiv (KFC,
   Adidas, IKEA). bpulse's work pages are engineering studies, not named-client outcome
   stories. This is the single largest credibility gap.
2. **Scale signals.** "1,400+ team", "2000+ projects delivered", "18+ years", "CMMI Level 3",
   "ISO 27001". A buyer whose procurement team requires a vendor of a certain size cannot
   shortlist a small studio regardless of quality.
3. **Awards and analyst recognition.** Everest Group PEAK Matrix, G2 Grid, Forrester,
   Gartner, Inc. 5000, Deloitte Fast 50. These are third-party artefacts bpulse cannot
   manufacture.
4. **Free/cheap entry without a price conversation.** thoughtbot, Netguru and 10Pearls all
   convert through a form or a "discovery call" with **no price anchor** — the buyer does
   not have to admit a budget. bpulse's free Read is the equivalent, and it is stronger
   because it returns a written answer rather than a call.
5. **A calculator.** Ten MVP-cost calculators rank. If the buyer's first step is a number,
   a calculator is a low-cost way to be in the result set.

---

## 3. The "software development company Pakistan" / "hire developers in Pakistan" / "offshore development" set specifically

### 3.1 What the top results actually say

The results for "software development company Pakistan" fall into four groups:

**(a) Pakistani studios' own category pages.** innovation-insight.com, codeflamme.com,
hatechnologies.net, nextinnovationstech.com, vexosoft.com (on its own blog),
software.clickmasters.pk, virtuenetz.pk, mobilunity.com (a non-Pakistani vendor writing
about Pakistan). Common shape: hero claim, service list, tech stack, client count, city.

**(b) Agency-authored buyer's guides.** fistasolutions.com, zeebrains.com, devzent.com,
thinkdexsystems.com, riggt.com, bitsbuffer.com, abark.tech, centangle.com. These are
checklist articles: "how to choose a software development company in Pakistan".

**(c) Aggregators.** TheManifest (which lists Pakistan firms by count, page 43 of the
results), GoodFirms, Clutch, DesignRush, revenuebase.ai, topdevelopers.co, techbehemoths.

**(d) Rate guides published by vendors in *other* countries.** sysvoy.com,
codeninety.com, algovortex.co, rtechnologiespk.com, fuorix.com, timelinedigi.com,
devprovider.com. These are the pages that actually publish Pakistan rate bands.

### 3.2 The rate picture (third-party, dated 25 Dec 2026, not measured by us)

- **$25–$49/hr** is the dominant Clutch band for Lahore/Karachi firms: Devsinc, InvoZone,
  CodeNinja, GoodCore, AB Ark (per abark.tech's 4 Dec 2026 guide, which states "nine of
  the ten firms charge $25–$49 per hour on Clutch; Arbisoft is $50–$99").
- **$50–$99/hr**: Arbisoft (same source), Intellectsoft, ScienceSoft, BairesDev.
- **Freelance/agency Pakistan bands published by vendors elsewhere:** $20–$45/hr
  (sysvoy.com), $22–$35 mid / $32–$50 senior / $45–$70 lead (algovortex.co), $15–$35
  (zeebrains.com), $8–$15 junior / $15–$22 mid agency (rtechnologiespk.com).
- **Minimum project sizes:** $5,000+ (ScienceSoft), $10,000+ (Devsinc, InvoZone),
  $25,000+ (CodeNinja, AB Ark), $50,000+ (Intellectsoft, BairesDev).
- **Monthly equivalents:** innovation-insight publishes **$4,000–$6,600/month**;
  algovortex publishes **$3,200–$7,200/month**.

### 3.3 Where this set is weak

1. **The firms checked publish hourly bands; few publish a fixed price.** Of the
   Pakistani firms checked, only innovation-insight publishes a rate at all, and it is
   hourly. **None of the Pakistani firms checked publishes a fixed project band.** bpulse's
   $18,000–$95,000 Close band is unusual within that sample.
2. **The category pages are interchangeable.** Read three "software development company
   Pakistan" pages and they say the same things: English-speaking, PSEB-registered,
   US/EU/Gulf clients, web + mobile + AI. There is no page that answers the question a
   real buyer has — "what will this cost me, and what am I actually buying?"
3. **The timezone claim is usually unstated or flattering.** Most pages say "flexible
   hours" or "overlap available". Only islamabadwebdeveloper.com states plainly that
   Pakistan shares **no overlap with any US time zone**, and quantifies 4–5h with the UK
   and 5–6h with Central Europe. That is the honest version and it is rare.
4. **None of the firms checked addresses the IP/data-transfer/Pakistan-jurisdiction question head-on**
   as a *product page*. It appears as a bullet in blog risk articles (odesa.co,
   talentdock.co.uk, decode.agency) and as a checkbox on Pakistani studio pages ("full IP
   transfer", "NDA"). bpulse has `/legal/data` and `/security`.
5. **None of the firms checked publishes a "what we are bad at" page.** bpulse has `/notices`.
   Searches for the Pakistani set returned nothing comparable.
6. **The directory layer is conflicted and the studios know it.** abark.tech states
   plainly that Clutch may earn a fee and DesignRush places sponsored listings above
   organic. That admission is an opening: a page that explains how to read a directory
   listing is more useful than another listing.

### 3.4 The offshore-risk article cluster

`odesa.co/offshore-development-risks`, `talentdock.co.uk/blog/offshore-development-risks`,
`makeitsimple.co.uk`, `hirewithnear.com`, `maddevs.io`, `decode.agency`,
`inductusgcc.com`, `technologyrivers.com`, `tateeda.com`, and
`islamabadwebdeveloper.com/guides/offshore-software-development-risks`.

Common content: time zones, communication, IP, hidden costs, vendor lock-in. The
`inductusgcc.com` article makes the sharpest point: *"Time zone differences are blamed for
most offshore communication failures. They are a contributing factor, but rarely the root
cause."* bpulse's honest-offshore angle is stronger than any of these because it is
written by someone *inside* the risk.

---

## 4. Genuine gaps where bpulse can be more useful

| Gap | Evidence it exists | bpulse asset that fills it |
|---|---|---|
| **Fixed price published for a full project, by a Pakistani studio** | None of the Pakistani firms checked publishes a fixed band. Clutch bands are hourly; minimums are $5k–$50k+ | `/pricing`, `/how-it-works` — $18,000–$95,000 |
| **A fixed-verdict audit at a low price** | BolderApps $5,000; Yarvixo from $2,500; Aivora/Brocoders/ace8/AZ publish no figure; ValueCoders/Softjourn publish no figure. **bpulse publishes $1,500 fixed: the lowest fixed audit price among the firms checked, not a market-wide claim.** | `/check` |
| **Honest Pakistan-timezone / jurisdiction guidance written from inside Pakistan** | Only islamabadwebdeveloper.com states the US overlap is zero. Risk articles are written by non-Pakistani vendors | `/legal/data`, `/security`, `/about` |
| **A "what we are bad at" page** | None of the firms checked has one | `/notices` |
| **A published rate/price for AI work specifically** | Appinventiv, Simform, tkxel, 10Pearls all sell AI with no price; HouseofMVPs publishes AI tiers but is a general MVP studio | `/pricing`, `/missions/ai` |
| **Named-client outcome case studies** | Every large competitor has them; bpulse's work pages are engineering studies | `/work/*` — this is the gap bpulse *cannot* close with content alone. It needs client permission. |
| **A calculator that ends in a fixed price, not a range** | All ten calculators found return ranges | `/tools/mvp-cost` |

---

## 5. What not to do

- Do not chase "hire AI developers" or "hire dedicated developers". Those queries are
  owned by marketplaces and sell people, not projects.
- Do not build a "top 10 software companies in Pakistan" listicle. It is saturated, and
  the ones that rank either include themselves (abark) or are directories.
- Do not copy the claim style of this category: "award-winning", "1,500 clients",
  "16 years", "9 countries". bpulse cannot evidence any of them, and `/notices` commits
  it not to.
- Do not treat the paralect $2,900 figure as live — the domain now sells marketing
  services.
- Do not cite Clutch figures as measured fact. They are self-reported by vendors to a
  directory that says it may earn a fee for placements.

---

## 6. Explicit unknowns

- **No traffic, ranking or keyword-volume data was measured.** Nothing in this file should
  be read as a search-volume or position claim.
- **EPAM, BairesDev, ScienceSoft, Clutch Pakistan pages were not fetched** (403/timeout).
  Details on those are from third-party snippets and are weaker.
- **None of the firms checked disclosed actual conversion rates, contract values or client counts;
  verified** beyond what the competitor's own page states.
- **Pakistani studios' pricing is almost entirely unpublished.** The rate bands above are
  third-party, self-reported to directories.