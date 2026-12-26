# MISSION GLOBAL 006 — Entity Authority & Search Visibility

**Date:** 26 Dec 2026
**Production SHA at the start and end of this run:** `616c386`
**Branch:** `mission/006-entity-authority`
**Production host:** `https://www.bpulse.dev`

This work is on the branch. It is not claimed as live until it is merged and
deployed. Rankings and search volumes below are never invented. Search evidence
comes from the authorised search tool, not from Google Search Console.

---

## 1. Audit of previous SEO work

Read before any change: `docs/PULSE_CURRENT_STATE.md` §0, `docs/seo/CURRENT_STATE.md`,
`docs/growth/SEARCH-BASELINE.md`, `docs/growth/BRAND-ENTITY.md`, `docs/seo/INDEXNOW.md`.

Already live on production `616c386`:

- Canonical host `www.bpulse.dev`; apex 308
- Organization + WebSite JSON-LD, founder, LinkedIn company `sameAs`
- ProfilePage on team routes
- IndexNow key file `200`
- robots.txt names Googlebot and Bingbot and allows `/`
- Sitemap with 131 URLs
- Person titles already `{Full name}: {role}`
- Redirects `/founder` and `/work-with/aneeb` toward `/team/aneeb`

Gaps found in the audit:

- No canonical entity registry
- Non-founder profiles could be read as employees
- No SoftwareApplication on www for Relay or Clipdesk
- Relay product site Organization `sameAs` points at unrelated Relay properties
- Clipdesk marketing URL, robots and competing names are unresolved
- Production sitemap has no image entries
- Search Console and Bing are unverified
- No genuine published videos on www, so no VideoObject
- `www.bpulse.dev` is poorly surfaced against LinkedIn, Clutch and a stale Notion page

---

## 2. What this branch implements

P0

- `src/content/entities.ts` registry and tests
- Interconnected Organization, WebSite, Person, ProfilePage, Article, CreativeWork, SoftwareApplication, WebApplication
- Stable `@id`s and verified `sameAs` only
- `worksFor` only for the founder

P1

- Aneeb GitHub added after a live fetch of `https://github.com/aneebiqbal`
- Profile JSON-LD carries biography, image when published, and verified profiles
- Missing-photo initials are accessible
- Project cover default alt text

P2

- `/products` and `/work/relay`, `/work/clipdesk` emit SoftwareApplication with studio publisher
- Product class: company-owned vs engineering study vs client work
- Studio website project is not treated as Relay's Studio workspace

P3

- Local sitemap now lists 167 image URLs (portraits, product captures, share images)
- No VideoObject: www has no genuine published video
- Navigation already links Work, Services, People, Pricing, About, Products, Guides, tools
- IndexNow already live; no new key
- Googlebot and Bingbot fetched production home with 200

P4 / P5

- `docs/growth/QUERY-REGISTRY.csv` — 100 queries, 41 measured
- `docs/growth/ENTITY-REGISTRY.md`
- `docs/growth/EDITORIAL-AUTHORITY.md`
- Weekly scorecard visibility rows

Design was preserved. Before/after screenshots are in
`docs/screenshots/mission-006/` (gitignored). Layout of home, team, profiles,
products and product studies is unchanged except Aneeb's existing "elsewhere"
row now also shows the verified GitHub link.

---

## 3. Technical validation

Local, after the branch changes, 26 Dec 2026:

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| `eslint src` | clean |
| `vitest run` | 287 tests, 41 files, pass |
| Home JSON-LD | Organization, WebSite, WebPage |
| `/team/aneeb` | ProfilePage; sameAs LinkedIn + GitHub; worksFor organization |
| `/team/fizza` | ProfilePage; worksFor absent; no unpublished sameAs |
| `/products` | CollectionPage, two SoftwareApplication, one BreadcrumbList |
| `/work/relay`, `/work/clipdesk` | CreativeWork + SoftwareApplication |
| `/guides/mvp-cost` | Article |
| `/tools/mvp-cost` | WebApplication |
| Local sitemap | 131 locs, 167 image tags |
| Production sitemap | 131 locs, **0** image tags — image work is not deployed |
| Production robots | Googlebot and Bingbot allowed |
| Production IndexNow key | 200 |
| Production Googlebot / Bingbot home | 200 / 200 |
| `google-site-verification` / `msvalidate.01` | absent on production HTML |
| VideoObject on www | absent, correctly |

Product domains, live fetch 26 Dec 2026:

| Host | Finding |
|---|---|
| relay.bpulse.dev | 200; canonical self; Organization name Relay; false sameAs |
| clipdesk.bpulse.dev `/` | 200 app shell; no canonical; robots Disallow `/` |
| clipdesk.bpulse.dev `/landing` | 200; canonical `/landing`; index,follow; sitemap lists landing, not `/` |

`next build` was not run locally because the dev server is using `.next`.

Rich Results Test and Search Console URL inspection were not available.

---

## 4. Search baseline

See `docs/growth/SEARCH-BASELINE.md` and `docs/growth/QUERY-REGISTRY.csv`.

Headline, authorised search tool, 26 Dec 2026:

- Brand queries surface LinkedIn, Clutch and Notion. `www.bpulse.dev` was absent from the recorded first results.
- `site:bpulse.dev` and `site:www.bpulse.dev` returned Relay legal pages, not www pages.
- Full-name people queries did not return the studio profile URLs.
- Measured commercial queries did not return bpulse.
- Relay product URLs do appear for some Relay queries. Clipdesk queries are dominated by unrelated ClipDesk products.
- Google rank: not measured. Search volume: not measured. Search Console: not connected.

---

## 5. Remaining blockers

1. This branch is not on production. Production remains `616c386`.
2. Search Console and Bing Webmaster are unverified; no sitemap submission from those tools.
3. LinkedIn company homepage still points at Notion, not `https://www.bpulse.dev`.
4. GitHub profile blog field still points at `bpulse-five.vercel.app`.
5. Clutch listing is live and unreviewed; website URL unconfirmed; hourly and staff-augmentation fields conflict with the site.
6. Relay product-site schema uses a false Organization identity.
7. Clipdesk `/` is robots-disallowed; www currently links to `/`.
8. Four portraits are unpublished.
9. Several people have candidate profiles that conflict with site affiliation or identity.
10. No authorised ranking or volume data.
11. No genuine published video, so video SEO has nothing honest to mark up.
12. Legal pages remain unpublished drafts.

---

## 6. Manual action checklist

Owner actions, in order:

1. Review and merge the pull request, then deploy. After deploy, confirm production sitemap image tags and Aneeb `sameAs` GitHub.
2. Verify Google Search Console as a domain property for `bpulse.dev`. Submit `https://www.bpulse.dev/sitemap.xml`.
3. Verify Bing Webmaster Tools. Submit the same sitemap.
4. Change the LinkedIn company homepage from the Notion URL to `https://www.bpulse.dev`.
5. Change the GitHub profile blog URL from `bpulse-five.vercel.app` to `https://www.bpulse.dev`.
6. On Clutch, set the website to `https://www.bpulse.dev` and remove hourly-rate and staff-augmentation claims that the site refuses. Do not invent reviews.
7. On The Manifest, confirm the website field points at `https://www.bpulse.dev`.
8. In the Relay repository, replace Organization name/sameAs with Breakthrough Pulse and the live Relay URL. Remove `github.com/relay` and `linkedin.com/company/relay`.
9. In the Clipdesk repository, either redirect `/` to `/landing` or allow `/` and give it a canonical. Point www product links at the indexable marketing URL.
10. Supply photographs for Zaira, Mehak, Kamran and Aleena, or leave the initials.
11. Confirm or reject each candidate profile in `ENTITY-REGISTRY.md` §2 before any `sameAs` is added.
12. Reconcile Hassan and NajiUllah LinkedIn employment claims with the site affiliation labels.
13. Confirm Moiz's public name if a surname should be published. Do not invent one.
14. After Search Console is connected, fill Google ranks in `QUERY-REGISTRY.csv` from the Performance report. Leave volume as not measured unless a sourced volume tool is used.
15. Publish a genuine product demonstration video before any VideoObject is added.
16. Keep the weekly scorecard. Write `unknown` for any number without a source.

Do not: buy links, invent testimonials, create thin person pages, or claim rankings that were not read from a search console.
