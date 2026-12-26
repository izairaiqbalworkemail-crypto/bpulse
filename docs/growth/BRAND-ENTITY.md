# BRAND ENTITY

**Date:** 26 Dec 2026
**Question:** how does a credible engineering company become a recognisable
entity, and what does bpulse actually have?

---

## 1. What an entity is, in practice

Search engines and answer engines do not rank pages; they resolve **entities**.
An entity is consistent when the same name, the same description, the same
people, the same products and the same evidence appear everywhere. Inconsistency
is the thing that makes a company hard to cite.

The chain bpulse needs to be legible:

```
Breakthrough Pulse → founder → engineering team → products → research → services → evidence
```

If any link is missing or contradicts another, the entity is weaker than the work.

---

## 2. What bpulse has

| Asset | State | Evidence |
|---|---|---|
| Name and mark | consistent; one drawing drives every asset | `src/lib/mark.ts` |
| Site identity | canonical `www.bpulse.dev`, one hop from apex | live |
| Structured data | Organization, WebSite, Person, ProfilePage, Article, SoftwareApplication, WebApplication; registry in `src/content/entities.ts` | Mission 006 branch; production still `616c386` until deploy |
| Entity registry | people, products, services, projects, guides, tools | `ENTITY-REGISTRY.md` |
| Services | a plain-language hub with seven lines | `/services` |
| Prices | one published ladder, identical for everyone | `src/content/ladder.ts` |
| Products | Relay, Clipdesk and the two free tools | `/products`, `/tools/*` |
| Research | an evaluation set and the guides | `/resources` |
| People | team profiles | `/team/*` |
| Evidence | engineering studies, labelled as studies | `/work/*` |

## 3. What bpulse does not have

| Gap | Why it matters | Action |
|---|---|---|
| No named-client outcome case study | every large competitor has them | ask one past client for written permission |
| No third-party analyst or award recognition | procurement shortlists on it | do not manufacture; earn it slowly |
| No consistent GitHub organization presence | engineering credibility | one org name, real repositories, real readmes |
| No verified external profile set | entity resolution needs them | complete the shortlist in `DIRECTORY-STATUS.md` |
| No founder byline on most technical work | people are citable, companies less so | named author on every guide and study |
| No public research identity | answer engines cite original research | `ORIGINAL-RESEARCH.md` |

---

## 4. Naming discipline

- **Breakthrough Pulse** is the legal and trading name. **bpulse** is the short
  form. Use both consistently: full name on first mention, `bpulse` after.
- Never let a similar-name company own the entity. Check that the LinkedIn page,
  the GitHub org and the directories all point at `https://www.bpulse.dev`.
- Do not create a second brand for a service line. `/services` is one hub.

---

## 5. The honesty rule

`/notices` commits bpulse not to claim things it cannot evidence. That is a
brand asset, not a limitation: it is the reason a buyer should trust the pages
that do make claims.

Never add:
- a client that has not signed a permission,
- a rating that was not read from the platform,
- an award that was not received,
- a year of operation that cannot be evidenced,
- a statistic that was not measured.

---

## 6. Wikipedia and Wikidata

Eligibility is real but not manufactured. Do not create a promotional entry, do
not pay for one, and do not attempt to invent notability. Wikidata can hold a
consistent entity record once independent, reliable coverage exists. Until then,
leave it alone.

---

## 7. Google Business Profile

Permitted **only** if the business genuinely meets the in-person customer-contact
requirement. Do not use a fake office or a residential address to obtain local
rankings. If the requirement is not met, do not create the profile.