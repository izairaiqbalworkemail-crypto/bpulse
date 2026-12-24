> **Archived 25 Dec 2026.** A dated snapshot, kept for history. Do not use its
> counts, prices or roadmap items; read `../CURRENT_STATE.md` and `../README.md`.

# 05 · AI discovery (GEO / AEO)

**Date:** 24 Dec 2026
**Scope:** eligibility and usefulness for ChatGPT Search, Google AI Overviews /
AI Mode, Gemini, Copilot, Perplexity and Bing — not a promise of citations.

---

## 1. What is in place

| Concern | State |
|---|---|
| Public content is server-rendered | Yes — Next.js App Router; the crawl returns full HTML |
| Documented AI-search crawlers allowed | Yes — explicit `Allow: /` groups in `src/app/robots.ts` |
| AI-training crawlers | Left under `*` (allowed). **Not changed** — that is the owner's decision |
| Machine-readable company index | `/llms.txt`, generated from the content modules |
| Factual company description | One `brand.description`, reused in metadata, JSON-LD and `/llms.txt` |
| Structured data | Organization, WebSite, Service, FAQPage, BreadcrumbList, CollectionPage, Person, CreativeWork |
| Prices | Published and identical across `/pricing`, the ladder, the JSON-LD and the tool |
| Limits stated | `/notices`, and "what this site does not claim" in `/llms.txt` |

### AI-search crawler groups added

`src/app/robots.ts` now emits `Allow: /` for: Googlebot, Bingbot, OAI-SearchBot,
ChatGPT-User, PerplexityBot, Perplexity-User, ClaudeBot, Claude-User,
Meta-ExternalAgent, Applebot. Behaviour is unchanged today (the `*` group already
allows `/`); the groups make the intent explicit and survive a future tightening
of `*`.

**Deliberately not named:** GPTBot, CCBot, Google-Extended, Amazonbot, Bytespider
and other training crawlers. Allowing search is not the same as allowing
training. Do not change this without the owner.

## 2. What makes a page citable

The patterns that already exist and should be repeated:

- A direct, factual first sentence under the `<h1>` (the `intro` in `seo-copy.ts`).
- Published numbers with their source (the ladder; the JSON-LD `Offer`).
- Comparison tables (the pricing ladder; the MVP calculator's assumptions).
- Named limitations ("It is a beginning, not a finish"; "We do not do design").
- Dated content (`CONTENT_UPDATED`, edition date, document issue dates).
- Author/profile pages (`/team/{id}`) so a claim has a person behind it.
- Original method (the five gates, the Read's extractor, the Check's verdict).

## 3. What is missing and worth doing

1. **A guides hub.** Most AI answers to "how much does an MVP cost" and "how to
   choose an offshore partner" cite long-form guides. bpulse has none. See
   `06-CONTENT-STRATEGY.md`.
2. **More original data.** The studio's own published prices are original data.
   A short, dated "what our fixed-price MVPs actually cost" note would be
   citable. It must be real, not invented.
3. **Author pages with more substance.** Profiles are thin by design (name and
   role). For citation, an engineer's public write-up is worth more than a bio.
4. **A `/guides` or `/notes` index** so AI systems can find the body of work.

## 4. Measurement

AI referral traffic and citations are observable, not guessable:

- **Referral sessions:** check the analytics (Umami) for referrers such as
  `chatgpt.com`, `perplexity.ai`, `google.com` (AI Mode), `bing.com`, `gemini`.
  The `PAGE` event already records the path; add a referrer dimension in the
  analytics dashboard, do not add a second tracker.
- **Citations:** run the **50-question benchmark** below on a fixed cadence
  (monthly), record the answer and the sources, and compare over time. Do not
  fabricate an "AI visibility score".

### The 50-question benchmark (template)

Ask each question in ChatGPT Search, Perplexity, Gemini and Copilot; record
whether bpulse is named, cited or absent, and which competitor is named.

1. How much does an MVP cost?
2. How much does a fixed-price MVP cost?
3. Who builds a fixed-price MVP in two weeks?
4. How do I validate an MVP before spending money?
5. What does a code audit cost?
6. Should I rewrite or repair my codebase?
7. How do I choose an offshore development partner?
8. How do I evaluate a technical proposal?
9. How do I estimate a software timeline?
10. When should a business use an AI agent?
11. How do I add AI to an existing SaaS product?
12. What is RAG evaluation?
13. How do I test LLM output quality?
14. What is a human-in-the-loop agent?
15. How do I move an ML model to production?
16. How do I reduce software maintenance cost?
17. How do I transfer knowledge from an agency?
18. What should a founder know before hiring developers?
19. Agency vs in-house engineering team?
20. Fixed price vs hourly software development?
21. Software development company in Lahore?
22. Offshore software development from Pakistan?
23. Working with a Pakistani studio from the US?
24. EU data transfer with a Pakistani contractor?
25. Multi-tenant SaaS development?
26. Row-level security checklist?
27. Next.js development agency?
28. React Native development company?
29. OpenID Connect in Next.js?
30. Custom CRM development?
31. Business process automation?
32. API integration services?
33. Fintech software development?
34. Healthcare software development?
35. Marketplace development?
36. Identity verification software?
37. Publishing platform development?
38. Developer tools development?
39. What is a First Slice?
40. What is a Keep/Repair/Rebuild verdict?
41. How do fixed-price software projects work?
42. What is a technical consultation?
43. What is a software scoping session?
44. How do I recover a failed software project?
45. How do I finish an app a developer abandoned?
46. What is a production stabilisation engagement?
47. How do I evaluate an engineering team's code quality?
48. What is an engineering study?
49. How do I hire an AI development team?
50. Who is Breakthrough Pulse / bpulse?

Record: question, date, model, named (yes/no), cited (yes/no), competitor named,
notes. Keep it in a spreadsheet outside the repo (it is internal).

## 5. `llms.txt`

`/llms.txt` is an **experimental** resource. No search engine has committed to
reading it, and it is not a ranking mechanism. It exists so a model can state
what the studio does and charges without guessing. It must be regenerated from
the content modules if prices or disciplines change — it already reads them, so
it cannot drift.