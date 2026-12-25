# OWNER-BLOCKERS · actions only the owner can take

**Date:** 25 Dec 2026
**Rule:** nothing below has been done from this environment. Each item names the
exact step and what it unblocks.

---

## 0. Production infrastructure — do this first

These two values are stale. They block conversion tracking and the database
write; they also explain why the live claim returns 503.

| Variable | Current host | Problem | Fix |
|---|---|---|---|
| `DATABASE_URL` | `postgres.wrroomyrbcghcqzundvz` | NXDOMAIN; the Neon project is gone | Use the current Supabase pooler (`aws-0-ap-southeast-1.pooler.supabase.com` in the local `.env.local`) |
| `UPSTASH_REDIS_REST_URL` | `innocent-buzzard-135322.upstash.io` | NXDOMAIN; the Upstash instance is gone | Create or restore a live Upstash REST instance and set the URL + token |

Evidence: `vercel logs www.bpulse.dev` shows
`[conversion] submission lookup failed … ENOTFOUND` and
`[rate-limit] check failed … ENOTFOUND`; both hosts fail DNS from outside
Vercel. Until they are fixed, the contact form cannot write to the database and
`/api/conversion/claim` fails closed (no Ads conversion).

---

## 1. Measurement (do these first)

### 1.1 Google Search Console — domain property

1. Open <https://search.google.com/search-console>.
2. Add a **Domain** property for `bpulse.dev` (not a URL prefix). A domain
   property covers `www` and the apex in one report.
3. Verify with the DNS TXT record Google gives you at the domain registrar
   (preferred; it covers subdomains), or set `GOOGLE_SITE_VERIFICATION` in
   Vercel and redeploy — the metadata builder already renders the tag.
4. Submit `https://www.bpulse.dev/sitemap.xml`.
5. Wait 24–48 h, then check **Pages → Sitemap** shows 129 URLs and
   **URL Inspection** on `/` says "URL is on Google".

**Unblocks:** queries, impressions, CTR, index coverage, the weekly review.

### 1.2 Bing Webmaster Tools

1. Open <https://www.bing.com/webmasters>.
2. Add `https://www.bpulse.dev` and import the property from Search Console
   (fastest), or verify with the DNS TXT / HTML file. The metadata builder also
   renders `BING_SITE_VERIFICATION` if that variable is set.
3. Submit the same sitemap.

**Unblocks:** Bing and Copilot discovery data.

### 1.3 Umami (the analytics gap)

The public analytics component is live in the build, but it renders nothing
because the two public variables are absent. Production HTML on 25 Dec 2026
contains **no Umami script**.

1. In Umami, create a website for `www.bpulse.dev` and copy its **Website ID**.
2. In Vercel → project `bpulse` → Settings → Environment Variables, add:
   - `NEXT_PUBLIC_UMAMI_SCRIPT_URL` = `https://<your-umami-host>/script.js`
   - `NEXT_PUBLIC_UMAMI_WEBSITE_ID` = the Website ID
   for **Production** (and Preview if wanted).
3. **Redeploy** — `NEXT_PUBLIC_*` is inlined at build time, so a restart is not
   enough.
4. Load `https://www.bpulse.dev/`, then confirm a visit appears in Umami.
5. Confirm the events: `PAGE`, `tool.completed`, `check.started`,
   `contact.started`, `read.started`. Event props are allow-listed in
   `src/lib/analytics/events.ts`; no input value is sent.

**Unblocks:** sessions, sources, enquiry counts, the weekly and monthly reviews.

### 1.4 Google Ads conversion tracking

The page and the single-use claim are live. The tag is not loaded because the
two public variables are absent. After fixing §0:

1. In Google Ads, open the conversion action and copy the **conversion id**
   (`AW-…`) and the **conversion label**.
2. In Vercel → project `bpulse` → Settings → Environment Variables, add for
   Production:
   - `NEXT_PUBLIC_GOOGLE_TAG_ID` = `AW-…`
   - `NEXT_PUBLIC_GOOGLE_ADS_LABEL` = the label
3. **Redeploy** — `NEXT_PUBLIC_*` is inlined at build time.
4. Submit one real test enquiry, then check Google Ads for exactly one
   conversion. Refresh the confirmation page and confirm no second conversion.
5. Confirm `/thank-you` is `noindex`, absent from the sitemap, and that the
   tag is not loaded on any other page.

**Unblocks:** counting a paid click as a lead. Until then the tag is inert and
no conversion is reported.

---

## 2. Credibility (no data can replace these)

| # | Action | Exact step | Notes |
|---|---|---|---|
| 2.1 | Google Business Profile | Create for "Breakthrough Pulse", service area Lahore | Needs a verifiable address or a service-area setup; do not invent a street address |
| 2.2 | LinkedIn company page | A page exists at `linkedin.com/company/breakthroughpulse`; confirm ownership, then add the URL to the Organization `sameAs` in `src/lib/JsonLd.tsx` | The page appears in search results; ownership is unconfirmed |
| 2.3 | Clutch profile | Claim with real facts only | Reviews must come from real clients through Clutch's process |
| 2.4 | GoodFirms / Sortlist / TechBehemoths | Claim after Clutch | Lower priority |
| 2.5 | IndexNow | **Done** — key hosted, script integrated, deploy wrapper and scheduled safety net | See `INDEXNOW.md` |
| 2.6 | GitHub organisation | Publish the studio's OSS under one org | Currently the Clipdesk repo is under a personal account |

---

## 3. The one asset content cannot produce

**A named-client outcome case study, with written permission.**

1. Pick one past client with a result the studio can describe factually.
2. Ask for written permission to publish: the company name, the scope, one
   outcome the client confirms, and a quote.
3. If permission is refused, do not anonymise into a claim that reads as a
   client story. The practice studies are already labelled as studies.

**Why it matters:** every large competitor has one; the site has none. It is the
only credibility asset that cannot be copied from a competitor.

---

## 4. AI visibility

The instrument is `AI-SEARCH-BENCHMARK.csv` (59 questions). It needs an authorised
answer engine (ChatGPT, Perplexity, Gemini, Claude) used by a person, on a fixed
date, with the answer and citations pasted in. No such access exists from this
environment. Until a run is recorded, **do not quote an AI-visibility number**.

---

## 5. What is already done (no action)

- Deploy and host/canonical alignment.
- Sitemap, robots, canonicals, structured data, breadcrumbs.
- The services hub, both tools, eight guides, the evaluation-set resource.
- Per-route `lastmod`, WebP covers, the `/work` LCP priority fix.
- Admin and token routes return 404 without a session; intake deduplicates by
  request id; the submission log no longer prints personal data.
- The read endpoint returns the original token on a retry instead of writing a
  second read and emailing twice.
- `/thank-you` is live with `noindex`, excluded from robots and the sitemap.
- The Ads claim is single-use per submission and fails closed; the Google tag
  loads only on `/thank-you` when the id and label are set.

---

## 6. Enquiry handoff to Relay — a decision, not a bug

Enquiries are saved in Postgres and emailed to `contact@bpulse.dev`; the studio
reads them in the admin inbox. **They are not pushed into Relay.** Relay is a
separate product at `relay.bpulse.dev`; the site's intake does not call it.

Two honest options:

1. **Leave it.** The admin inbox is the desk. No integration, no new failure
   mode.
2. **Wire it.** Relay needs a documented ingest endpoint or API token. That is a
   new integration with credentials, an auth model and a failure path. It is
   owner work and needs written authorisation; it is not part of this run.

Do not add a webhook to an undocumented endpoint. If option 2 is chosen, write
the contract first: what is sent, what is stored, what happens when Relay is
down, and how a retry is deduplicated.