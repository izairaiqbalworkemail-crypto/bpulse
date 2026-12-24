> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 04 · Search architecture

**Date:** 24 Dec 2026
**Rule:** one primary theme per page. No two pages target the same intent.
The full keyword map is `03-KEYWORD-MASTER.csv`.

---

## 1. The architecture

```
/                         product engineering studio (AI, web, mobile)
├── /missions             services by need            → /missions/{11 capabilities}
│   └── /missions/{6 problem services}                rescue, production, models, evals, compliance, handover
├── /work                 engineering studies + studio projects → /work/{29}
├── /industries           by industry                 → /industries/{6}
├── /technologies         by stack                    → /technologies/{16}
├── /team                 people                      → /team/{11}
├── /direct               enquiry by specialist       → /direct/{11}
├── /pricing              published prices            → /check /session /read /first-slice /second-chair
├── /tools/mvp-cost       free MVP cost calculator
├── /lab                  the review method in the browser
├── /how-it-works         the fixed-scope process
├── /standard             who is vetted, and how
├── /about  /contact  /careers  /security  /notices
└── /legal  /legal/data
```

Every public URL is reachable from the homepage, the nav, the footer or a
listing page in at most two clicks. There is no orphan: the tool is linked from
the footer and the search index; every project, person, capability, industry
and technology is listed by its parent.

## 2. Primary theme per core page

| Page | Primary theme | Do not let it drift into |
|---|---|---|
| `/` | Product engineering studio for AI, web and mobile | a generic agency homepage |
| `/missions` | Services organised by need | a list of technologies |
| `/work` | Engineering studies and studio projects | client case studies (most are studies) |
| `/pricing` | Published software development prices | a sales page |
| `/check` | Code audit: keep, repair or rebuild in five days | the rescue problem page |
| `/session` | Technical consultation with a senior engineer | the free read |
| `/read` | Free written review of a project | the paid session |
| `/first-slice` | Fixed-price first release (MVP) in two weeks | a full build |
| `/second-chair` | Ongoing engineering support after launch | staff augmentation |
| `/how-it-works` | How a fixed-scope project runs | a blog post |
| `/team` | Engineers by expertise | a staff-augmentation pitch |
| `/about` | Independent engineering studio in Lahore | a company history |
| `/start` | Start a project with a six-question brief | a contact form |
| `/tools/mvp-cost` | MVP cost calculator | a quote generator |

## 3. Near neighbours kept apart

- `/check` (the audit product) vs `/missions/ship-the-last-twenty` (the rescue
  problem). The product is bought; the problem page explains it.
- `/missions/ai` (add AI to a product) vs `/missions/model-in-the-product`
  (productionise an existing model) vs `/missions/prove-the-model` (evaluate)
  vs `/technologies/rag` and `/technologies/llms` (the techniques).
- `/missions/mobile` (the service) vs `/technologies/react-native` (the framework).
- `/read` (free) vs `/session` (paid, 90 minutes) vs `/check` (paid, 5 days).
- `/tools/mvp-cost` (a calculator) vs `/pricing` (the published ladder) vs
  `/first-slice` (the product it points at).

## 4. Canonical and indexation policy

- One canonical form: `brand.url` + path, no query, no fragment, no trailing
  slash. `canonicalUrl()` enforces it.
- Every public page: `index, follow`, canonical to itself, one `<h1>`.
- Private routes: `noindex, nofollow` **and** a robots disallow. Robots is not
  access control — the real control is the auth proxy in `src/proxy.ts`.
- The sitemap lists only public routes and is filtered against the robots list
  by `isDisallowed()`, and the test enforces it.
- `lastModified` is a written date (`CONTENT_UPDATED`), not the request time.
  Move it only when public content actually changes.

## 5. Internal linking rules

| From | To |
|---|---|
| Article / guide | the one service page it supports |
| Service (`/missions/*`) | related studies, the industry page, the specialists |
| Study (`/work/*`) | the service, the industry, the credited people |
| Person (`/team/*`) | their stack, their credited studies |
| Tool | the published prices, the product it recommends, the free read |
| Pricing | every engagement and the way in (`/start`, `/read`) |
| Every page | the footer, which carries the commercial routes |

Do not add repeated link blocks. Do not link a page to itself. Do not create a
link farm of near-identical pages to pass authority.

## 6. What is deliberately not built

- No `/services/...` duplicates of `/missions/...`. The mission list already
  owns those intents.
- No `/expertise/...` duplicates of `/technologies/...` or `/missions/...`.
- No city pages, no "X development company in Y" pages, no doorway pages.
- No `/guides` yet — see `06-CONTENT-STRATEGY.md` for the proposal.