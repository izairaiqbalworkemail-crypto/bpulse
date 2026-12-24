> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 06 · Content strategy

**Date:** 24 Dec 2026
**Problem:** the site has no editorial hub. Every high-intent informational
query in `03-KEYWORD-MASTER.csv` marked `gap` has no page.
**Rule:** nine good pages, not ninety thin ones. Every article serves one
reader and one intent, and links to the one service it supports.

---

## 1. The proposed hub

`/guides` — an index of long-form engineering and business notes, each with a
named author from `/team`, a publication date and a "last updated" date. Each
guide is a real page with:

- the question in the `<h1>`, answered in the first paragraph;
- a decision framework or checklist the reader can use;
- original examples from the studio's own work, labelled as studies;
- a link to the one service page it supports;
- `Article` / `BlogPosting` JSON-LD with `author`, `datePublished`,
  `dateModified` and `publisher` (the Organization `@id`);
- a share image from `social-card.tsx`.

Do not add a `/blog` with a category taxonomy. One hub, one URL shape
(`/guides/{slug}`), no tags, no archives.

## 2. Topic shortlist (20 researched, publish the best 9–12)

| # | Title | Intent | Evidence it rests on | Target | Priority |
|---|---|---|---|---|---|
| 1 | Keep, repair or rebuild: how to decide what to do with a codebase that will not ship | problem / informational | The Check and its sample reports | `/guides/keep-repair-rebuild` → `/check` | **P1** |
| 2 | How much an MVP actually costs, and what moves the number | informational | The published ladder, the calculator, real scope bands | `/guides/mvp-cost` → `/tools/mvp-cost` | **P1** |
| 3 | What a two-week first release should and should not include | commercial | The First Slice scope | `/guides/two-week-first-release` → `/first-slice` | **P1** |
| 4 | Fixed price or hourly: how a software project should be priced | comparison | The published ladder and the scope-change rule | `/guides/fixed-price-vs-hourly` → `/pricing` | **P1** |
| 5 | Adding natural-language search to a marketplace: retrieval, evaluation and fallback | technology | The myUsta study, `/technologies/rag` | `/guides/marketplace-search-rag` → `/missions/ai` | **P1** |
| 6 | How to tell whether an LLM feature is right: an evaluation checklist | problem | "Prove the model" | `/guides/llm-evaluation-checklist` → `/missions/prove-the-model` | **P1** |
| 7 | Tenant isolation in a multi-tenant SaaS: a row-level security checklist | technology | The compliance workspace study | `/guides/tenant-isolation-checklist` → `/missions/saas` | **P2** |
| 8 | Adding OpenID Connect to an existing Next.js app without breaking sessions | technology | The sign-in study | `/guides/openid-connect-nextjs` → `/missions/security` | **P2** |
| 9 | Working with an engineering studio in Pakistan from the US or EU: contracts, data, payment, IP | geo / comparison | `/legal/data`, the pricing questions | `/guides/studio-in-pakistan` → `/legal/data` | **P1** |
| 10 | How to recover a failed software project | problem | The rescue and handover pages | `/guides/recover-a-failed-project` → `/missions/ship-the-last-twenty` | **P2** |
| 11 | How to evaluate a technical proposal | problem | The studio's own scoping method | `/guides/evaluate-a-proposal` → `/session` | **P2** |
| 12 | How to estimate a software timeline | informational | The fixed-scope process | `/guides/estimate-a-timeline` → `/how-it-works` | **P2** |
| 13 | When a business actually needs an AI agent | problem | The agents capability | `/guides/when-you-need-an-agent` → `/missions/agents` | **P2** |
| 14 | How to reduce software maintenance cost | problem | Second Chair, the audit | `/guides/reduce-maintenance-cost` → `/second-chair` | **P2** |
| 15 | What founders should know before hiring developers | informational | The studio's hiring standard | `/guides/founders-hiring-developers` → `/start` | **P3** |
| 16 | Agency versus an in-house engineering team | comparison | `/notices` | `/guides/agency-vs-in-house` → `/notices` | **P3** |
| 17 | How to automate repetitive business workflows | problem | Integrations capability | `/guides/automate-workflows` → `/missions/integrations` | **P3** |
| 18 | Migrating a mobile app to a shared component system | technology | The Dubizzle Motors study | `/guides/shared-component-system` → `/missions/mobile` | **P3** |
| 19 | How to evaluate an engineering team's code quality | problem | The five gates, the audit | `/guides/evaluate-code-quality` → `/check` | **P2** |
| 20 | Build versus buy: a decision framework | comparison | The scoping session | `/guides/build-vs-buy` → `/session` | **P3** |

## 3. Content standards

- **Answer first.** The first paragraph answers the title's question.
- **One reader.** Name who this is for in the first 50 words.
- **Show the method.** A checklist, a table or a decision tree the reader can reuse.
- **Cite the studio's own evidence.** Link to the study, the sample report or
  the published price. Never invent a client result or a percentage.
- **Say what it does not cover.** A short "limits" section.
- **Link once, to the one service.** Not a footer of links.
- **Date it.** `datePublished` and `dateModified`; move `CONTENT_UPDATED`.
- **A named author.** A `/team/{id}` profile. Anonymous copy is worth less.
- **Length follows the question.** No word-count target. Cut anything that does
  not help the reader decide.

## 4. Authoring and review

- Written by the engineer in that field, or written with them and reviewed.
- The author's `/team/{id}` page must exist and be linked from the article.
- A second engineer reads it before publication. The standard's gates are the model.
- Published under `/guides/{slug}`; the index lists every published guide.

## 5. Measurement

Per guide: indexed (GSC), impressions, clicks, average position, and — the number
that matters — **briefs and messages from that guide's visitors**. The analytics
already record `PAGE` and the enquiry events; add a UTM or a `surface` prop on the
guide's CTA. Do not add a second analytics tool.

## 6. What not to publish

- A page per keyword variant, city or "X vs Y" that repeats the same text.
- Anything with a fabricated statistic, award or client result.
- Listicles of other companies.
- Content older than the prices it quotes.