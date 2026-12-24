# DIRECTORY-PREP · verified facts and profiles to prepare

**Status:** preparation only. Nothing has been published, registered or sent.
**Rule:** a directory field is filled only from a fact below. If a field is not
here, leave it blank.

---

## 1. Verified company facts

| Field | Value | Source |
|---|---|---|
| Trading name | bpulse | `src/config/brand.ts` |
| Legal name | Breakthrough Pulse | `src/config/brand.ts` |
| Website | `https://www.bpulse.dev` | live, 25 Dec 2026 |
| Email | `contact@bpulse.dev` | `src/config/brand.ts` |
| City / region / country | Lahore, Punjab, Pakistan | `src/config/brand.ts` |
| What it does | Independent engineering studio: AI features, web and mobile products, code audits, a two-week first release, monthly support | `/services` |
| Published price floor | The Read is free; The Session $400; The Check $1,500; The First Slice $7,500 | `/pricing`, `src/content/ladder.ts` |
| Engagement model | Fixed scope, agreed in writing before code; monthly support after launch | `/pricing`, `/how-it-works` |
| Languages | English | site copy |
| Time zone | Pakistan Standard Time (UTC+5) | Lahore |

## 2. Facts that do not exist yet — leave blank

- Street address (only the city is published).
- Phone number.
- Opening hours.
- Founding year.
- Number of employees.
- Client names or logos.
- Awards, rankings, ratings, review counts.
- LinkedIn, GitHub organisation, Clutch or GoodFirms URLs (a LinkedIn page
  appears in search results; ownership is not confirmed).
- Revenue, project count, retention rate, CSAT.

If a directory requires one of these, either supply it from a real source or do
not claim the profile. A wrong NAP field is worse than no profile.

---

## 3. Profiles to prepare, in order

| Priority | Profile | What to fill | Why |
|---|---|---|---|
| P1 | **Google Business Profile** | Name, website, email, service area Lahore, services, hours if real | "software development company Lahore" and local pack |
| P1 | **Clutch** | Name, website, location, services, min project size, hourly rate only if real | The buyer set for offshore agencies is here |
| P1 | **LinkedIn company page** | Name, tagline, description, website, logo, cover | The `sameAs` link and the founder's network |
| P2 | **GoodFirms** | Same facts as Clutch | Secondary directory traffic |
| P2 | **Sortlist** | Same facts; project budget range | EU/UK buyer set |
| P2 | **TechBehemoths** | Same facts | Secondary |
| P3 | **GitHub organisation** | One org, the Clipdesk repo moved or linked, a README | OSS credibility |
| P3 | **Product Hunt** | Relay and Clipdesk, with real status | Product discovery, not agency leads |

## 4. Copy to reuse (no superlatives)

**One line:** "Independent engineering studio in Lahore building AI, web and
mobile products, with published fixed prices."

**Short:** "bpulse is an independent engineering studio in Lahore. It builds AI
features, web and mobile products, and sells fixed-scope work: a free written
read, a $400 scoping session, a $1,500 five-day code audit, a $7,500 two-week
first release, and fixed-scope builds agreed in writing."

**Services list:** AI integration and agents; web applications; mobile
applications; SaaS platforms; cloud and DevOps; security; integrations;
technical audits and rescue.

**Do not write:** "award-winning", "top developer", "best in Lahore", "1,500
clients", "100% success", "cheapest", "no. 1", or any review that is not from a
real client through that directory's own process.

## 5. Before publishing a profile

1. Check the facts above against the live site.
2. Use the same name, website and email everywhere (NAP consistency).
3. Do not paste a keyword-stuffed description.
4. Do not invite reviews from people who did not use the studio.
5. Record the profile URL in `src/lib/JsonLd.tsx` → `sameAs` only after it is
   live, then run `pnpm test && pnpm build && pnpm seo:audit`.

## 6. What to expect

A directory profile can earn a "company" search and a referral. It will not
produce a page-one ranking by itself, and no date is promised. Measure it by
referrals in Umami and by enquiries that name the directory.