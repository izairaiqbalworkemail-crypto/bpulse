# DECISIONS · why the site is shaped this way

Each decision records the choice, the reason, and what was rejected. If a later
reader disagrees, this is where the trade-off is written down.

---

## D1 · `www` is the canonical host

**Decision:** `brand.url = https://www.bpulse.dev`; the apex redirects to it in
one hop at the edge.
**Why:** the deployment already serves `www` and redirects the apex. Changing the
code to redirect instead would add a second redirect and risk a loop.
**Rejected:** making the apex primary (requires a Vercel domain change and a
`brand.url` edit; no benefit while `www` is already served).

## D2 · One drawing drives every brand asset

**Decision:** the mark geometry lives in `src/lib/mark.ts`; `Logo.tsx`, the
share-card renderer and `scripts/render-identity.mjs` all read it.
**Why:** the previous run had three copies of the glyph and they drifted.
**Rejected:** an SVG sprite (adds a runtime fetch for no SEO gain).

## D3 · Buyer language and studio language are two views, not one

**Decision:** `/services` is the plain-language commercial hub ("what we build",
in the words a buyer searches). `/missions` stays the discipline view
("organised by what you need").
**Why:** the head term and the problem-led term are different intents, and the
site's own vocabulary ("missions", "ladder", "lots") is not what a first-time
buyer types. A single page cannot serve both without keyword stuffing.
**Rejected:** renaming `/missions` to `/services` (breaks the nav, the sitemap and
every inbound link for a label change); a hidden keyword page (prohibited).

## D4 · No page sells staff by the hour

**Decision:** the studio sells fixed scope and monthly support. No "hire
dedicated developers" or "staff augmentation" page.
**Why:** it is not the business model, and the copy test bans the claim. A page
promising hourly staff would be dishonest and would attract the wrong buyer.
**Rejected:** a dedicated-team page. The honest equivalent is the engagement
guide (fixed price vs monthly support vs first slice).

## D5 · Breadcrumbs are visible *and* marked up

**Decision:** one `Trail` component renders the visible trail and the
`BreadcrumbList` JSON-LD from the same items.
**Why:** a visible trail helps a reader and a crawler; two separate lists drift.
**Rejected:** JSON-LD only (no usability gain, and Google can drop markup that is
not reflected on the page).

## D6 · Per-page `lastmod` from real content dates

**Decision:** the sitemap takes `lastModified` from a per-route date map, not one
global constant.
**Why:** a `lastmod` that moves on every deploy is ignored by crawlers. A
per-page date that reflects the page's own edit is the only honest version.
**Rejected:** `new Date()` (the classic lie); a single global date (already the
problem).

## D7 · The second tool is build-vs-buy, not an AI-readiness quiz

**Decision:** `/tools/build-vs-buy` compares building in-house, hiring an agency
and buying a product, from the buyer's own inputs.
**Why:** it is a genuine decision a $5k–$100k buyer makes, the arithmetic is
honest and checkable, and it feeds the studio's fixed-scope offer without
pretending to be a benchmark.
**Rejected:** an "AI readiness score" (a score with no defensible method is a
gimmick); an ROI calculator (would need invented benchmark data).

## D8 · Guides, not a blog

**Decision:** long-form guides, one intent each, named author, dated, linked to
the one service it supports.
**Why:** one page per real buyer question compounds; a blog of news does not.
**Rejected:** a news blog; a "resources" aggregator of links.

## D9 · AI-search crawlers are named; training crawlers are not

**Decision:** `robots.txt` names the documented AI *search* agents; training
crawlers are left to the `*` group.
**Why:** allowing search discovery and allowing training are different decisions,
and training is the owner's.
**Rejected:** disallowing training crawlers without authorisation.

## D10 · No invented numbers anywhere

**Decision:** no search volume, difficulty, traffic, ranking, review, award or
client outcome is stated unless measured or verified.
**Why:** the site's credibility is its only durable asset, and fabricated data is
both a policy risk and a trust risk.
**Rejected:** "industry-typical" figures presented as data (the growth model
labels them as illustrative instead).