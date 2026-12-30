# ENTITY REGISTRY

**Date:** 27 Dec 2026
**Source of truth in code:** `src/content/entities.ts`, which reads the public
content modules. This file is the human record of that registry.
**Rule:** a `sameAs` URL is listed only when it is already published on the
person or brand record, or when a live fetch matched that entity. Unverified
candidates stay in the notes, never in structured data.

Stable `@id` pattern:

| Kind | `@id` |
|---|---|
| Organization | `https://www.bpulse.dev/#organization` |
| WebSite | `https://www.bpulse.dev/#website` |
| Person | `https://www.bpulse.dev/team/{id}#person` |
| ProfilePage | `https://www.bpulse.dev/team/{id}#profile` |
| Product | `https://www.bpulse.dev/products#{slug}` |
| Project | `https://www.bpulse.dev/work/{id}#project` |
| Service | `https://www.bpulse.dev/services#{id}` |
| Guide | `https://www.bpulse.dev/guides/{slug}#article` |
| Tool | `https://www.bpulse.dev/tools/{slug}#app` |

---

## 1. Organization and website

| Field | Value | Evidence |
|---|---|---|
| Legal / trading name | Breakthrough Pulse | `src/config/brand.ts` |
| Short name | bpulse | brand config |
| Canonical URL | `https://www.bpulse.dev` | live host; apex 308s to www |
| Email | `contact@bpulse.dev` | brand config |
| Location | Lahore, Punjab, Pakistan | brand config |
| Published `sameAs` | `https://www.linkedin.com/company/breakthroughpulse/` | Existing company profile. LinkedIn blocked the live check (HTTP 999). The current website field is unknown. |
| Founder | Aneeb Iqbal | affiliation `Studio founder`; only person with `worksFor` the organization |
| Employee in Organization schema | Aneeb Iqbal only | other directory profiles are not published as employees |
| Owned brands | Relay, Kept, Clipdesk, Perkly | `src/content/products.ts` |

Not added to Organization `sameAs`:

- Clutch `https://clutch.co/profile/breakthrough-pulse` — live and unreviewed, but the fetched page did not confirm `www.bpulse.dev` as the website, and it publishes hourly rates and staff augmentation that the site refuses.
- The Manifest `https://themanifest.com/company/breakthrough-pulse` — live listing; website URL not confirmed in the fetched page.
- GitHub `https://github.com/bpulse` — unrelated.
- Historical Notion and Vercel addresses are excluded from the organization profiles.

---

## 2. People

Eleven public profiles. Titles below are the current site roles. They already
include the full published name in page titles (`{name}: {role}`). No title was
rewritten from an unverified LinkedIn claim.

| Id | Name | Site role | Affiliation | Photograph | Published sameAs | Authored guides |
|---|---|---|---|---|---|---|
| aneeb | Aneeb Iqbal | Founder · Principal Engineer | Studio founder | `/team/aneeb.jpg` | [LinkedIn](https://www.linkedin.com/in/aneebiqbal), [GitHub](https://github.com/aneebiqbal), [StartUPulse](https://joinstartupulse.com/founders/aneeb-iqbal) | keep-repair-rebuild, mvp-cost, custom-software-development-cost, hire-developers-in-pakistan, evaluate-a-development-agency, technical-due-diligence |
| zaira | Zaira Iqbal | SaaS & AI Full Stack Engineer | Studio network | pending | none published | — |
| fizza | Fizza Iqbal | Independent AI Product Engineer & Software Architect | Independent practice | `/team/fizza.jpg` | none published | product-discovery-sprint |
| mehak | Mehak Seedat | Solution Architect | Past association | pending | none published | — |
| najiullah | NajiUllah | AI & Machine Learning | Past association | `/team/najiullah.webp` | none published | — |
| hassan | Hassan Saulat | Cloud infrastructure & DevOps | Proposed collaboration | `/team/hassan.jpg` | none published | llm-evaluation |
| kamran | Kamran Virk | Site Reliability Engineer | Studio network | pending | LinkedIn `kamranv1rk` | — |
| aleena | Aleena Saman | Full Stack & AI Developer | Professional network | pending | LinkedIn `aleena-sanam` | — |
| moiz | Moiz | Full Stack Engineer | Professional network | `/team/moiz.webp` | none published | — |
| hamza | Hamza Khan | Backend Engineer · Risk Coordination | Professional network | `/team/hamza.jpg` | none published | — |
| madiha | Madiha Irfan | SEO & Digital Marketing Specialist | Pulse Growth | `/team/madiha.webp` | none published | — |

`worksFor` is emitted only for Aneeb. Independent practice, past association,
proposed collaboration, studio network and professional network are not
employment.

Missing portraits: Zaira, Mehak, Kamran, Aleena. Initials now expose
`role="img"` and an accessible name that says the photograph is not published.
Do not invent a face or a surname. Moiz has no published surname.

### Founder and organization link audit, 27 Dec 2026

- The approved StartUPulse URL returned HTTP 200 without a redirect. Its canonical URL matched the requested address. The page named Aneeb Iqbal, his role at Breakthrough Pulse and the LinkedIn handle `aneebiqbal`.
- The profile belongs only to Aneeb's Person, reused in `ProfilePage.mainEntity` and `Organization.founder`. Organization `sameAs` stays limited to the company LinkedIn page. No membership or verification status is asserted.
- [Aneeb's GitHub record](https://api.github.com/users/aneebiqbal) matched his name and company. The website field still pointed to `https://bpulse-five.vercel.app/`. The old host and `www.bpulse.dev` served the same Vercel deployment. A permanent redirect in `next.config.ts` preserves paths and queries. Updating the field itself requires Aneeb's account.
- The [site repository](https://github.com/izairaiqbalworkemail-crypto/bpulse) also linked to the old Vercel address. Its homepage was changed to `https://www.bpulse.dev` and read back through the GitHub API.
- LinkedIn returned HTTP 999 for both the founder and company. Historical website fields conflict. Clutch and The Manifest returned HTTP 403. Check those website fields against `https://www.bpulse.dev` with the respective account owners.

### Unverified profile candidates — owner must confirm before publishing

These URLs appeared in search. They are **not** in `sameAs`.

| Person | Candidate | Why it is not published |
|---|---|---|
| Fizza Iqbal | `https://www.linkedin.com/in/fizzaiq` | Site affiliation is independent practice; owner has not published this URL |
| Mehak Seedat | `https://www.linkedin.com/in/mehak-seedat` | Past association; LinkedIn currently shows other employers |
| Hassan Saulat | `https://www.linkedin.com/in/hassan-saulat-5747353b6` | Search result claims current Senior DevOps at Breakthrough Pulse; site says Proposed collaboration |
| NajiUllah | `https://www.linkedin.com/in/najiullah-rao` | Search result claims current AI Systems Engineer; site name and Past association do not match without owner confirmation. A different Naji Ullah (`naji-ullah-code`, `naji.codes`) also appears |
| Madiha Irfan | `https://www.linkedin.com/in/madihairfann` | Posts Breakthrough Pulse hiring; site does not publish a LinkedIn URL |
| Zaira Iqbal | `https://www.linkedin.com/in/zaira-iqbal-8a5669105` | iOS engineer who engaged with studio posts; identity with the studio profile is not confirmed |
| Kamran Virk | GitHub `kamranv1rk` mentioned on LinkedIn | Not fetched and matched in this run |
| Aleena Saman | published LinkedIn is `aleena-sanam` | Full-name search for Aleena Saman does not return that profile |

---

## 3. Products and tools

| Entity | Class | Canonical product URL on www | Live product host | Notes |
|---|---|---|---|---|
| Relay | company-owned | `/products/relay`, `/work/relay` | `https://relay.bpulse.dev/` | Generally available, free plan. Product-site Organization schema names the org Relay and `sameAs` `github.com/relay` and `linkedin.com/company/relay`, which are unrelated. Relay's "Studio" feature is a workspace, not the company website |
| Kept | company-owned | `/products/kept`, `/work/kept` | `https://kept.bpulse.dev/` | Early access. The product site states it is free for the first 30 organisations. |
| Clipdesk | company-owned | `/products/clipdesk`, `/work/clipdesk` | `https://clipdesk.bpulse.dev/` | Public beta, MIT. Signed-out `/` is the public landing page and the canonical product URL. `/landing` stays reachable and canonicalises to `/`. App, auth and admin routes stay disallowed. Name collides with clipdesk.gg, clipdesk.tech, clipdesk.app and the npm package `clipdesk`. Code: `https://github.com/aneebiqbal/dare-engine` (live, homepage clipdesk.bpulse.dev) |
| Perkly | company-owned | `/products/perkly`, `/work/perkly` | `https://perkly.bpulse.dev/` | Early access. Marketing site live on 30 December 2026. `/api/health` returned 503 because the database was unavailable. The extension is not on the Chrome Web Store. Payments and withdrawals are not open. |
| Breakthrough Pulse website | company-owned studio project | `/work/breakthrough-pulse` | this site | The company site, not a third product |
| MVP cost calculator | company-owned tool | `/tools/mvp-cost` | this site | WebApplication |
| Build vs buy | company-owned tool | `/tools/build-vs-buy` | this site | WebApplication |

`https://github.com/aneebiqbal/bpule.relay` is still cited by the search index
and returned HTTP 404 on 26 Dec 2026. It is not a `sameAs`.

---

## 4. Services

Published on `/services`. Each line has `@id` `https://www.bpulse.dev/services#{id}`.

1. AI application development
2. AI workflow automation
3. Custom web application development
4. Mobile application development
5. SaaS and product platforms
6. MVP and first-release development
7. Software rescue, audits and modernization

---

## 5. Projects

Classification used by the registry:

- `studio` → company-owned
- `practice` → engineering study
- `experience` → client work

Public register on 30 Dec 2026: five studio projects (Relay, Kept, Clipdesk,
Perkly and the Breakthrough Pulse website) and engineering studies. No public
project currently uses `kind: "experience"`. Studies stay labelled as studies.
Client names that appear on study pages are the study subjects already
published; they are not claimed as current retained clients.

Studio-owned:

- relay
- clipdesk
- breakthrough-pulse

Engineering studies: deepidv, sully, olx-mall, dubizzle-motors, fullscript,
magaloop, myusta, wearmeout, boolerize, tenant-isolation, knowledge-architecture,
editorial-agents, sba504, indoor-navigation, review-integration, sign-in,
background-workers, asset-library, visual-discovery, mythos-archive, clearance,
evidero, third-app, noti, minio, nexacare, enquiry-path, measurement-path.

---

## 6. Relationships encoded in structured data

| Relationship | How it is stated |
|---|---|
| Founder | Organization.founder → Aneeb Person `@id` |
| Employee | Organization.employee → Aneeb only |
| worksFor | Person.worksFor only for Aneeb |
| Publisher | WebSite, Article, CreativeWork, SoftwareApplication, WebApplication → Organization `@id` |
| Author of a guide | Article.author → Person `@id` of `guide.authorId` |
| Product owner / author | SoftwareApplication.author → credited person `@id` (Aneeb on Relay and Clipdesk) |
| Product publisher / creator | Organization `@id` |
| Study publisher | Organization, never creator, unless the project is studio-owned |
| Contributors | CreativeWork.contributor only when `project.contributions` names the person |

---

## 7. What this registry refuses

- Invented employment, photographs, surnames, reviews, awards or rankings
- Unverified LinkedIn, GitHub or directory URLs in `sameAs`
- Treating Clipdesk name collisions as the studio product
- Treating Relay product-site `sameAs` as verified
- Thin person or product pages created only to chase a query
