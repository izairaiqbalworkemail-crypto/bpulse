# bpulse search plan

Written 24 Dec 2026. Status: **draft for the owner's review.** The page copy in
`src/content/seo-copy.ts` is public-facing wording and should be read by a person
before it goes live.

Read this first:

- **No search volumes, difficulty scores or traffic forecasts appear in this plan.**
  There was no keyword tool. Every keyword theme below is classified by buyer intent
  and by how realistic it is for a new, small site. Confirm real demand in Google
  Search Console (after launch) or a keyword tool before investing in any theme.
- **Nobody can promise a number-one ranking, or clients "without doing anything".**
  The honest expectation is in section 6.
- **The site's own honesty rules are also its search rules.** Most project pages are
  engineering studies. They describe a pattern and do not show that the studio
  delivered for that company. Nothing in this plan asks for a claim the studio
  cannot evidence, and nothing uses review or rating markup, because there are no
  verified reviews.

---

## 1. What is already applied (in code, today)

| Area | File | What changed |
|---|---|---|
| Search copy for every public page | `src/content/seo-copy.ts` | Title, description, heading, opening sentence and FAQ for all 117 sitemap pages. Prices, names and counts are derived from the content modules. **Not yet wired into pages** (see section 4). |
| Copy test | `src/content/seo-copy.test.ts` | Unique titles and descriptions, length limits, every sitemap page covered, no banned claim words, people entries limited to name and role, sitemap and robots rules. |
| Sitemap | `src/app/sitemap.ts` | Real `lastModified` (a written date, `CONTENT_UPDATED` in `src/lib/seo.ts`), priorities by page type, one entry per address, homepage address now matches its canonical, anything robots blocks is filtered out. |
| Robots | `src/app/robots.ts` | Added `/preview`, `/api/` and `/search-index.json` to the blocked list. Private token pages stay blocked; their public landing pages stay open. |
| Metadata defaults | `src/lib/seo.ts` | One canonical form (no query string, fragment or trailing slash), Google snippet and large-image preview allowed, optional Open Graph type, `noIndex` export for private and preview pages, Search Console and Bing verification read from environment variables. |
| Structured data | `src/lib/JsonLd.tsx` | Organization and WebSite now share stable ids and list the published disciplines. Service data now states a price band as a band and can carry the page address. New helpers: `CollectionPageJsonLd`, `ItemListJsonLd`, `WebPageJsonLd`, `ProjectStudyJsonLd`. |

Live on `localhost:3210` now: the new `robots.txt`, the new `sitemap.xml`, the
Organization and WebSite data on every page, the Google preview directives, and
price bands on the capability pages that sell a band.

---

## 2. Keyword strategy

### How buyers search for what bpulse sells

Research on 24 Dec 2026 looked at what ranks for the main terms. Three things stood
out:

1. **Head terms are owned by directories and large vendors.** Searches such as "MVP
   development company", "RAG development services", "software development company
   Pakistan" and "React Native development company" return Clutch, GoodFirms,
   Sortlist and agencies with hundreds of staff, plus "top 10" lists written by the
   agencies they rank. A new site does not win these. A directory listing is the way
   onto those pages (section 5).
2. **Buyers search by situation, price model and stage.** Pages that rank for rescue
   work lead with "audit first, then a price for each fix". Pages that rank for MVP
   work lead with "fixed price", "fixed scope" and "how to choose". bpulse already
   sells exactly this shape, with prices in public, which most competitors hide.
3. **AI buyers search by the technique and the worry.** RAG, LLM integration,
   evaluation and "grounding on our own data" recur, next to governance and
   security. The specific, technical long tail is where a small studio with real
   engineering write-ups can rank.

So the plan is: do not chase head terms; win specific, high-intent phrases where a
published price, a written process and a detailed engineering page are a better
answer than a directory listing.

### Keyword themes, by intent and realism

Intent: **Hire** (ready to hire), **Compare** (choosing between options),
**Research** (learning before a decision).
Realism for a new, small site: **Realistic**, **Stretch** (possible after 6 to 12
months of content and links), **Not yet** (do not target directly).

| Theme | Example searches | Intent | Realism |
|---|---|---|---|
| Code audit with a verdict | code audit service, codebase review before rewrite, keep or rebuild software, second opinion on our code | Hire | Realistic |
| Stalled project rescue | software project rescue, take over unfinished app, developer left project unfinished, finish my app | Hire | Stretch (head) / Realistic (long tail) |
| Fixed-price first release | fixed price MVP development, two week MVP, MVP first release cost | Hire / Compare | Stretch |
| Published pricing | software development pricing, how much does an MVP cost, fixed price vs hourly development | Compare / Research | Realistic for the long tail |
| Free project review | free code review for startups, free technical review of my app idea | Hire | Realistic |
| Paid scoping session | technical consultation for startups, software scoping session, talk to a senior engineer | Hire | Realistic |
| Support after launch | software maintenance retainer, ongoing engineering support, knowledge transfer from agency | Hire | Stretch |
| AI integration into an existing product | add AI to existing product, LLM integration services, AI feature development | Hire | Stretch |
| RAG and LLM engineering | RAG development, retrieval-augmented generation consultant, LLM evaluation, LLM fallback | Hire / Research | Realistic for technical long tail, Not yet for "RAG development company" |
| AI agents with approval | AI agent development, human in the loop agents, agent workflow design | Hire / Research | Stretch |
| Multi-tenant SaaS | multi-tenant SaaS development, tenant isolation, row-level security review | Hire / Research | Realistic for the technical long tail |
| Stack-specific work | Next.js development, React Native app development, Node.js backend, Ruby on Rails developers, Python backend | Hire / Compare | Not yet for "X development company"; Realistic for problem phrases such as "OpenID Connect in an existing Next.js app" |
| Industry work | fintech software development, healthcare software development, marketplace development, identity verification software | Hire / Compare | Not yet for head terms; Realistic for pattern phrases such as "multi-vendor cart inventory sync" |
| Location and offshore | software company in Lahore, software development company Pakistan, offshore development team Pakistan, hire developers Pakistan | Compare | Stretch on site; faster through directory listings and a Google Business Profile |
| Brand | Breakthrough Pulse, bpulse | Hire | Realistic, and the first thing to secure |

Themes deliberately **not** targeted: "best", "top" and "#1" phrases (the studio
cannot evidence them), "HIPAA compliant", "SOC 2" and similar certification phrases
(none is held), and "hire dedicated developers" as a staffing offer (the site sells
fixed scope and a monthly support plan, not staff augmentation; the pricing page
says the studio is the wrong shape above eight people).

### Keyword-to-page map

One primary theme per page. No two pages share a primary theme. The copy for each is
in `src/content/seo-copy.ts`.

**Core pages**

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/` | Product engineering studio for AI, web and mobile | software development for startups; fixed scope, published price; engineering studio Lahore |
| `/work` | Software engineering studies and project library | engineering case studies by technology; by industry; studio projects |
| `/work/[project]` | The pattern in the project's own scope line (for example "visual workflow builder and embeddable React SDK for identity checks") | the project's industry; its technologies; the related service |
| `/missions` | Software engineering services by need | which service do I need; service prices; take over existing code |
| `/industries` | Software engineering by industry (hub) | the six industry names |
| `/technologies` | Technology stack (hub) | the lead technologies by name |
| `/pricing` | Software development pricing, published | fixed price vs hourly; MVP cost; offshore studio pricing in USD |
| `/how-it-works` | How a fixed-scope software project runs | scope lock; handover and IP assignment; change requests |
| `/team` | Engineers by expertise (AI, full stack, cloud, DevOps) | specialist profiles; who would work on my project |
| `/team/[person]` | The person's name and role | their role keywords only |
| `/about` | Independent engineering studio in Lahore, Pakistan | software company Lahore; who runs it; working with a studio in Pakistan |
| `/start` | Start a software project: write a brief | project brief template; get a quote; no-call enquiry |
| `/contact` | Contact the studio | brand; email; Lahore |

**Engagement pages**

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/read` | Free written review of a software project | free second opinion; what is wrong with my project; no sales call |
| `/session` | Technical consultation with a senior engineer | scoping session; written scope and estimate; idea with no code yet |
| `/check` | Code audit: keep, repair or rebuild | codebase review; audit before rewrite; audit code from another team |
| `/first-slice` | Fixed-price first release (MVP) in two weeks | fixed price MVP; prototype to production; first working feature |
| `/second-chair` | Ongoing engineering support after launch | maintenance retainer; knowledge transfer; named engineer on your repository |

**Capability pages (`/missions/[id]`)**

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/missions/ai` | AI integration services for an existing product | AI search and recommendations; model fallback; AI feature development |
| `/missions/agents` | AI agent development with human approval | tool use; context design; agent workflow mapping |
| `/missions/saas` | Multi-tenant SaaS platform development | tenant isolation; roles and permissions; admin tools |
| `/missions/web` | Web application development (React, Next.js) | design systems; frontend architecture; checkout flows |
| `/missions/mobile` | Mobile app development for iOS and Android | cross-platform apps; native integration; device testing |
| `/missions/cloud` | Cloud infrastructure and migration consulting | infrastructure as code; workload design; recovery planning |
| `/missions/devops` | DevOps consulting: CI/CD and release reliability | rollback; regression tests; observability |
| `/missions/security` | Application security review: sign-in and access | authentication; access control; threat modelling |
| `/missions/seo` | Technical SEO for web applications and CMS sites | structured data; indexing; conversion tracking |
| `/missions/integrations` | API development and third-party integrations | event processing; data synchronisation; payment and commerce APIs |
| `/missions/architecture` | Software architecture consulting and discovery | data modelling; system design; discovery sprint |

**Problem pages (`/missions/[slug]`, the six original routes)**

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/missions/ship-the-last-twenty` | Finish a stalled software project and ship it | project rescue; staging works, production does not; repeatable release |
| `/missions/hold-production` | Production stabilisation for recurring incidents | same outage every week; on-call; root cause review |
| `/missions/model-in-the-product` | Move a machine learning model into production | notebook to production; model serving; ML feature in a product |
| `/missions/prove-the-model` | LLM evaluation and guardrails | test AI output quality; evals; hallucination checks |
| `/missions/compliance-grade` | Documented access control and audit foundations | written auth design; audit preparation; migrations that re-run |
| `/missions/keep-the-capability` | Knowledge transfer for a one-person codebase | bus factor; handover from a departing developer; team training |

How the near neighbours are kept apart: `/check` is the audit product,
`/missions/ship-the-last-twenty` is the rescue problem. `/missions/ai` is adding AI
to a product, `/missions/model-in-the-product` is productionising an existing model,
`/missions/prove-the-model` is evaluation, `/technologies/rag` and `/technologies/llms`
are the techniques. `/missions/mobile` is the service, `/technologies/react-native`
is the framework.

**Industry pages**

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/industries/fintech` | Fintech and lending software development | identity checks; lending pages and lead capture; background services |
| `/industries/healthcare` | Healthcare software development and EHR data | patient dashboards; health record integrations; catalog ordering |
| `/industries/commerce` | Marketplace and ecommerce platform development | multi-vendor cart; delivery and fulfilment; listings and search |
| `/industries/compliance` | Identity verification and compliance software | tenant isolation; clearance workflows; secure records |
| `/industries/publishing` | Publishing platforms and content systems | editorial agents; media libraries; subscriptions |
| `/industries/software` | Developer tools, internal tools and infrastructure | browser extensions; sign-in and sessions; object storage |

**Technology pages** (16 today; each is "the technology + development" with its
projects and engineers)

| Page | Primary theme | Secondary themes |
|---|---|---|
| `/technologies/node-js` | Node.js development | Node.js backend; Node.js with React; API services |
| `/technologies/react` | React development | React SDK; React with Next.js; React frontends |
| `/technologies/next-js` | Next.js development | sign-in in Next.js; Next.js with TypeScript; metadata and search |
| `/technologies/postgresql` | PostgreSQL development | data modelling; row-level security; Postgres with Node.js |
| `/technologies/typescript` | TypeScript development | TypeScript with Next.js; browser extensions; typed APIs |
| `/technologies/python` | Python development | Python with LangChain; Flask services; background workers |
| `/technologies/aws` | AWS engineering | serverless backends; AWS Lambda; AWS with Node.js |
| `/technologies/ruby-on-rails` | Ruby on Rails development | Rails with GraphQL; Rails commerce; Rails regression tests |
| `/technologies/firebase` | Firebase development | Firestore; Firebase Auth; Firebase with React |
| `/technologies/react-native` | React Native development | Expo; shared component systems; subscriptions |
| `/technologies/llms` | LLM engineering | model choice; evaluation; fallback |
| `/technologies/rag` | RAG development | retrieval-augmented generation; grounding on your data; retrieval quality |
| `/technologies/docker` | Docker engineers | container workflows; services and workers |
| `/technologies/kubernetes` | Kubernetes engineers | cluster operations; reliability |
| `/technologies/astro` | Astro development | static-first publishing; Astro with Sanity |
| `/technologies/supabase` | Supabase development | Supabase with React Native; auth and data |

Four technology pages (LLMs, RAG, Docker, Kubernetes) have no project page behind
them yet, only specialists' stacks. Their descriptions say so. They will rank poorly
until a real write-up exists (section 5, items 4 and 5).

**Supporting pages** (not search targets; they exist for trust and are kept honest
and indexable): `/products`, `/standard`, `/security`, `/notices`, `/careers`,
`/legal`, `/legal/data`, `/lab`, `/demo`, `/match`, `/direct`, `/direct/[person]`.

---

## 3. Technical audit, by route

Checked with `curl` against `localhost:3210` on 24 Dec 2026: all 117 sitemap
addresses plus a detailed sample of 34.

**What was already right:** every sitemap address returns 200, is indexable, has
exactly one `<h1>`, one title, one description and a canonical pointing at itself.
All structured data parses as valid JSON. No private, token or admin page is in the
sitemap.

### Fixed (in the files this plan owns)

| Where | Problem | Fix |
|---|---|---|
| `robots.txt` | `/preview`, `/api/` and `/search-index.json` were crawlable | Blocked |
| `sitemap.xml` | No `lastmod` on any entry | A written content date |
| `sitemap.xml` | Same priority for a pricing page and a legal page | Priorities by page type |
| `sitemap.xml` | Homepage listed as `https://bpulse.dev/` while its canonical is `https://bpulse.dev` | Both now the same |
| `sitemap.xml` | Nothing stopped a blocked path being added later | Filtered against the robots list, and tested |
| Every page | Organization and WebSite data were not linked to each other, and the organization had no email or list of disciplines | Stable ids, publisher link, email, `knowsAbout` from the published capabilities |
| Every page | No Google preview directives | Full snippet and large image preview allowed |
| Every page | No way to verify the site with Google or Bing | Reads `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` |
| `/missions/ship-the-last-twenty`, `/missions/compliance-grade`, `/missions/keep-the-capability` | A price band produced Service data with no price | Now an AggregateOffer with both ends of the published band |
| Canonicals | A path with a query string or trailing slash would produce a second canonical form | `canonicalUrl()` strips both |
| WebSite data | Checked for a search action | Correctly absent: site search is a dialog with no results address, so none is claimed |

### Needs a page owner (the copy is ready in `seo-copy.ts`)

**Titles that are a label, not a search phrase.** Each should take
`seoCopy[route].title`.

| Route | Current title | Problem |
|---|---|---|
| `/pricing` | Pricing | Generic |
| `/missions` | Capabilities | Generic |
| `/work` | Our work | Generic |
| `/team` | People | Generic |
| `/about` | About | Generic |
| `/contact` | Contact | Generic |
| `/products` | Products | Generic |
| `/industries`, `/technologies` | Industries, Technologies | Generic |
| `/check`, `/session`, `/read`, `/first-slice`, `/second-chair` | The Check, The Session, The Read, The First Slice, Second Chair | Product names nobody searches for |
| `/how-it-works` | How it works | Generic |
| `/standard` | Admission | Does not match the navigation label "The standard" |
| `/careers` | Applying to the standard | Does not say careers or jobs |
| `/demo` | The platform | Does not say it is a sample |
| `/missions/[capability]` | Applied AI, SaaS platforms and so on | Discipline name only, no service phrase |
| `/missions/[slug]` | Ship the last twenty percent and so on | Poetic; no searcher types it |
| `/technologies/[id]` | Next.js engineering | Acceptable; "development" matches searches better |

**Descriptions outside 120 to 158 characters.**

| Too short | Length | Too long | Length |
|---|---|---|---|
| `/missions/[slug]` (the problem line only) | 36 | `/technologies` | 271 |
| `/legal` | 63 | `/read` | 187 |
| `/security` | 66 | `/team/[person]` (sample: aneeb) | 183 |
| `/direct/[person]` | 70 | `/technologies/[id]` (sample: next-js) | 182 |
| `/standard` | 72 | `/industries/[id]` (sample: fintech) | 177 |
| `/work/[project]` (scope line only) | 74 | `/industries` | 171 |
| `/about` | 75 | `/check` | 163 |
| `/contact`, `/direct` | 76 | `/legal/data` | 163 |
| `/match` | 81 | | |
| `/notices` | 86 | | |
| `/pricing` | 89 | | |
| `/missions` | 90 | | |
| `/work` | 96 | | |
| `/careers` | 101 | | |
| `/demo` | 111 | | |
| `/missions/[capability]` | 113 | | |
| `/products` | 119 | | |

Also: `/contact` describes itself as "An intake the platform routes", which is
internal language.

**Headings.**

| Route | Problem |
|---|---|
| `/missions` | Heading order jumps from h1 to h3 |
| `/session` | Heading order jumps from h1 to h3 |
| `/missions/[slug]` | The h1 holds the name and the problem line run together ("Ship the last twenty percentIt looks finished..."). Make the problem line a paragraph. |
| `/demo` | The h1 holds a full paragraph |
| Most commercial pages | The h1 is a slogan with no search phrase ("A written verdict.", "One thing that works.", "Plan your engineering budget."). Either use `seoCopy[route].h1`, or keep the slogan as a visual line and put the `h1` text in the real `<h1>`. One h1 per page either way. |

**Structured data to add** (helpers exist in `src/lib/JsonLd.tsx`).

| Route | Add |
|---|---|
| `/pricing` | `FAQPageJsonLd` (the questions are already on the page) and `BreadcrumbJsonLd` |
| `/`, `/check`, `/session`, `/read`, `/first-slice`, `/second-chair`, `/missions`, `/work`, `/start` | `FAQPageJsonLd` **only after** the questions from `seoCopy[route].faq` are shown on the page. Never emit FAQ data for questions a visitor cannot see. |
| `/work`, `/missions`, `/team`, `/industries`, `/technologies` | `CollectionPageJsonLd` listing what the page shows |
| `/check`, `/session`, `/read`, `/first-slice`, `/second-chair`, `/how-it-works`, `/pricing` | `BreadcrumbJsonLd` |
| Every `ServiceJsonLd` call | Pass `path` and a plain `serviceType` |
| `/second-chair` | Passes the lowest price only, so the data shows one price for a banded service. Pass the published band. |
| `/work/[project]` | Replace the inline CreativeWork with `ProjectStudyJsonLd`. Today a study emits an empty `contributor` list and no publisher. The helper names the studio as publisher of the write-up and as creator only for the studio's own projects. |
| `/about`, `/contact` | `WebPageJsonLd` with `type="AboutPage"` / `"ContactPage"` |
| Anything under `/preview` | `export const metadata = { robots: noIndex }` (import from `@/lib/seo`). Robots already blocks crawling; this covers a preview link that is shared. |

**Decisions for the owner.**

- `/team/[person]` and `/direct/[person]` describe the same person twice. Consider
  making `/direct/[person]` non-indexable and keeping the profile as the one page
  per person. It is at the lowest sitemap priority meanwhile.
- `/demo` and `/lab` are indexable and thin. They are honest and low priority; they
  could be removed from the sitemap without loss.
- Most pages share one social image. Project, capability and person pages have
  their own; the engagement pages (other than `/check`) do not.
- `brand.url` is `https://bpulse.dev`. Whatever domain goes live must match it, and
  the `www` and `http` forms must redirect to it in one hop.
- Not measured here: page speed and Core Web Vitals (a development server says
  nothing useful), image alt text, and mobile rendering. Run PageSpeed Insights on
  the production address after launch.

---

## 4. Roll-out: how page owners wire the copy in

The copy lives in one typed record. A fixed page needs one line:

```tsx
// src/app/pricing/page.tsx
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { FAQPageJsonLd } from "@/lib/JsonLd";

export const metadata = metadataFor("/pricing");

export default function PricingPage() {
  const copy = seoCopy["/pricing"];
  return (
    <>
      <h1>{copy.h1}</h1>
      <p>{copy.intro}</p>
      {/* ...the page... then the questions, visibly, and only then: */}
      {copy.faq && <FAQPageJsonLd items={copy.faq} />}
    </>
  );
}
```

A dynamic page uses the matching function:

```tsx
// src/app/work/[slug]/page.tsx
import { projectSeo } from "@/content/seo-copy";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);
  if (!project) return {};
  const copy = projectSeo(project);
  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/work/${slug}`,
    image: `/work/${slug}/opengraph-image`,
  });
}
```

Available functions: `projectSeo`, `capabilitySeo`, `missionSeo`, `industrySeo`,
`technologySeo`, `personSeo`, `directSeo`, `documentSeo`, plus `seoFor(path)` and
`metadataFor(path)` for any public path.

Order to wire, by value: `/`, `/pricing`, `/check`, `/first-slice`, `/read`,
`/session`, `/second-chair`, `/missions` and its capability pages, `/work` and its
project pages, then the rest.

Rules for whoever wires it:

1. Do not add the brand to a title. The layout appends ` · bpulse`.
2. Show the FAQ on the page before emitting FAQ data.
3. Change wording in `seo-copy.ts`, not in the page, so the test keeps guarding it.
4. When public content changes, move `CONTENT_UPDATED` in `src/lib/seo.ts` to that
   day's date.
5. Run `npx vitest run src/content/seo-copy.test.ts`.

---

## 5. What would earn rankings next

Titles and descriptions make existing pages eligible. Rankings for anything
competitive come from in-depth pages that answer a real question better than what
ranks now, and from other sites linking to them. In priority order, each tied to
evidence the studio already has:

| # | Page or article | Keyword theme | Evidence it rests on |
|---|---|---|---|
| 1 | "Keep, repair or rebuild: how to decide what to do with a codebase that will not ship" | Code audit; project rescue | The Check and its sample reports, which can be read in full |
| 2 | "What a two-week first release should and should not include" | Fixed-price MVP | The First Slice scope and its published price |
| 3 | "Fixed price or hourly: how a software project should be priced, with our numbers" | Software development pricing | The published price ladder and the scope-change rule |
| 4 | "Adding natural-language search to a marketplace: retrieval, evaluation and fallback" | AI integration; RAG | The myUsta study and the Applied AI practice. Gives `/technologies/rag` and `/technologies/llms` the substance they lack. |
| 5 | "How to tell whether an LLM feature is right: a practical evaluation checklist" | LLM evaluation | The "prove the model" route and its acceptance criteria |
| 6 | "Tenant isolation in a multi-tenant SaaS: a row-level security checklist" | Multi-tenant SaaS | The compliance workspace study |
| 7 | "Adding OpenID Connect to an existing Next.js application without breaking sessions" | Next.js; application security | The sign-in and sessions study |
| 8 | "Working with an engineering studio in Pakistan from the US or EU: contracts, data transfer, payment and IP" | Offshore; Pakistan; Lahore | `/legal/data`, the pricing questions on EU paperwork, IP assignment and access revocation at handover |
| 9 | "Migrating a mobile app to a shared component system" | React Native | The Dubizzle Motors study (as a pattern, not a client claim) |

Notes:

- These need a home. There is no articles or guides section today. A page owner
  would add one (for example `/guides/[slug]`), with the engineer's name on each
  piece. A named author with a public profile is worth more than anonymous copy.
- Each should be written by the engineer in that field, be specific enough that
  another engineer would bookmark it, and link to the one service page it supports.
- Nine good pages, not ninety thin ones. Do not generate a page per city, per
  "X development company in Y" phrase or per keyword variant. Those are doorway
  pages; Google demotes them and they would break the site's own honesty rules.
- **The single largest lever is outside this list:** turn studies into real case
  studies. One project page that can truthfully say "we built this, here is what
  changed", with the company's written permission, outweighs every item above. The
  current state document already lists this as waiting on permission.

---

## 6. What has to happen outside the code

1. **Google Search Console.** Add `bpulse.dev` as a domain property (a DNS record),
   or set `GOOGLE_SITE_VERIFICATION` and verify by tag. Submit
   `https://bpulse.dev/sitemap.xml`. This is also where real search demand shows up:
   check the Performance report monthly and adjust section 2 to what people actually
   type.
2. **Bing Webmaster Tools.** Import from Search Console or set
   `BING_SITE_VERIFICATION`. Bing also feeds several AI assistants' web results.
3. **Google Business Profile** for the Lahore address. It needs a real, verifiable
   address or a service-area setup, real opening hours and a phone number. This is
   the main route to "software company in Lahore" searches.
4. **Directory listings: Clutch and GoodFirms** first. These sites hold the first
   page for most "company" searches, so a profile there is how the studio appears
   for head terms at all. Fill them with the same facts as the site. Reviews there
   must come from real clients through the directory's own verification. Until then
   the profile simply has none.
5. **LinkedIn company page**, linked to the founders' and engineers' own profiles.
   Then add the confirmed profile addresses to the Organization data as `sameAs`
   (a small change in `src/config/brand.ts` and `src/lib/JsonLd.tsx`; it was left
   out because no company profile address is confirmed).
6. **Consistent facts everywhere:** the same name (Breakthrough Pulse), address,
   email and description on every profile.
7. **Earning links.** Realistic sources for a small studio: engineers publishing the
   section 5 articles and sharing them where engineers read; talks and meetups in
   Lahore; open-source work under a studio GitHub organisation; membership listings
   in Pakistani industry bodies where the studio is genuinely a member; being quoted
   as a source. Do not buy links or trade them in bulk.
8. **Measure enquiries, not rankings.** The site already records analytics events.
   The number that matters is briefs and messages from search visitors.
9. **Before launch:** confirm the launch-offer dates, confirm external publication
   permission for the named studies and their images, and run PageSpeed Insights on
   the production address.

### An honest expectation

- A new domain usually takes **three to six months** to rank for anything beyond its
  own name, and **six to twelve months** of steady publishing and link earning
  before search brings regular enquiries. Some sites take longer. Some never get
  there on a given theme.
- **No one can guarantee a ranking**, and anyone who promises "number one on Google"
  is selling something else. Rankings depend on competitors, on Google's changes and
  on whether other sites choose to link to this one.
- **Search does not replace selling.** For the first year, expect most clients to
  come from direct outreach, referrals, directories and the founders' own networks.
  Search is the channel that compounds if the work in sections 5 and 6 is kept up.
- What this site has that most competitors do not: prices in public, a written
  process, and a refusal to overclaim. Those convert visitors who do arrive. They do
  not by themselves create the visitors.

---

## 7. Research sources

Pages looked at to see what ranks and how sellers describe the offer. Most are
vendor marketing; their figures were not used.

- MVP and startup development: [RaftLabs](https://www.raftlabs.com/blog/top-mvp-development-companies), [Leanware](https://leanware.co/insights/fixed-price-vs-milestone-based-contracts-mvp), [DEV Community](https://dev.to/wevek/fixed-cost-mvp-vs-hourly-development-55ao), [Unicrew](https://unicrew.com/blog/how-to-choose-mvp-development-company/)
- Project rescue and code audit: [Fora Soft](https://www.forasoft.com/services/software-project-rescue), [Onix](https://onix-systems.com/software-project-rescue-services), [Syndicode](https://syndicode.com/blog/how-to-software-project-rescue/), [Innowise](https://innowise.com/services/software-project-rescue/)
- RAG and LLM services: [N-iX](https://www.n-ix.com/rag-development-services/), [ITRex](https://itrexgroup.com/services/rag-as-a-service/), [SCAND](https://scand.com/services/rag-development/), [Azumo](https://azumo.com/artificial-intelligence/ai-services/retrieval-augmented-generation)
- Pakistan and directories: [Clutch Pakistan developers](https://clutch.co/pk/developers), [GoodFirms Punjab](https://www.goodfirms.co/directory/state/top-software-development-companies/punjab-pakistan), [GoodFirms Lahore](https://www.goodfirms.co/companies/web-development-agency/lahore)
- Stack agencies: [Clutch React Native](https://clutch.co/developers/react-native), [Sortlist React Native](https://www.sortlist.com/s/react-native-development/san-francisco-ca-us)
- Industry pages: [ScienceSoft healthcare](https://www.scnsoft.com/healthcare/hipaa-compliance), [MindInventory](https://www.mindinventory.com/hipaa-compliant-software-development/)
