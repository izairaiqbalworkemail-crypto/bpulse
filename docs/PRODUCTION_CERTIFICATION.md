# Production certification

**Host:** https://www.bpulse.dev  
**Certified:** 27 Dec 2026  
**Certified application commit:** `895ec280b940a95d98411c2d0733fc025d4930cc`  
**Vercel deployment at certification:** `dpl_7uGfgAY3xBKYwVBA6XPK2DVKQDcK`  
**GitHub production deployment:** `8871967955`  
**Release PRs:** https://github.com/izairaiqbalworkemail-crypto/bpulse/pull/17  
https://github.com/izairaiqbalworkemail-crypto/bpulse/pull/18  

A later documentation-only commit may republish this file. The certified
application release is the SHA above.  

This record uses only observed results. A configured variable, a settings
screen, or an HTTP 200 is not treated as proof of delivery, analytics, or
inbox receipt.

Classifications: **VERIFIED**, **FAILED**, **OWNER ACTION REQUIRED**,
**NOT APPLICABLE**.

## Release identity

| Item | Status | Evidence |
|---|---|---|
| Local, GitHub `main`, and Vercel production | VERIFIED | After PR 18, GitHub production deployment `8871967955` is SHA `895ec280b940a95d98411c2d0733fc025d4930cc`. Vercel inspect of `www.bpulse.dev` returned `dpl_7uGfgAY3xBKYwVBA6XPK2DVKQDcK`, Ready. |
| PR 17 merged | VERIFIED | Consent copy, SEO CI, and `/api/status` email class shipped in `a9160bb`. |
| PR 18 merged | VERIFIED | Public `/api/read` and `/api/match/email` now return a studio-facing send failure instead of the vendor payload. SEO workflow `verify` succeeded on the PR (`52031898461`) and on `main` (`52032231094`). |
| PR 2 landing redesign | NOT APPLICABLE | Left open and conflicting. Not merged. |
| Uncommitted owner work preserved | VERIFIED | Certification started from the existing `main` after PRs 15 and 16. |

## Integrations

| Integration | Status | Evidence |
|---|---|---|
| PostgreSQL connectivity | VERIFIED | `GET /api/status` returned `database: true` at `2026-12-27T00:36:32Z` after the PR 18 deploy. |
| Database vendor on public legal pages | OWNER ACTION REQUIRED | `/security` and `/legal/data` still name Neon. Operational notes and the local environment name Supabase. Vercel redacts `DATABASE_URL`, so the live host was not re-read here. Confirm the live vendor, then update the public register if it is no longer Neon. |
| Upstash Redis | VERIFIED | `/api/status` returned `redis: true`. Production `/api/contact` returned HTTP 429 after the shared window filled. |
| Redis write, expiry, and delete from this environment | OWNER ACTION REQUIRED | Direct Upstash REST commands need the owner token. Runtime proof is the status ping and the distributed 429. |
| Resend API key present | VERIFIED | `/api/status` returned `emailConfigured: true`. |
| Resend delivery | FAILED | `/api/status` returned `emailDelivered: false` and `emailReason: "domain_unverified"` at `2026-12-27T00:36:32Z`. |
| Purelymail inbound MX | VERIFIED | `bpulse.dev` MX is `mailserver.purelymail.com`. |
| SPF | VERIFIED | Apex TXT includes `v=spf1 include:_spf.purelymail.com ~all`. |
| DKIM | VERIFIED | `resend._domainkey.notify.bpulse.dev`, `resend._domainkey.bpulse.dev`, and Purelymail keys `purelymail1._domainkey.bpulse.dev` resolve. |
| DMARC | FAILED | `_dmarc.bpulse.dev` has no TXT record. |
| `notify.bpulse.dev` sending domain | FAILED | Resend rejected production sends because the domain is not verified. DNS already has the Resend DKIM and `send.notify.bpulse.dev` CNAME. |
| `contact@bpulse.dev` advertised | VERIFIED | Public pages and `/llms.txt` publish `contact@bpulse.dev`. Inbox receipt of a live message was not observed here. |
| GA4 `G-72T5S875V7` | VERIFIED | Production HTML loads that id. The retired id is absent. After Allow analytics, `_ga` and `_ga_72T5S875V7` cookies were set. A collect request used `tid=G-72T5S875V7` and a path-only `dl`. |
| GA4 Realtime, DebugView, key events | OWNER ACTION REQUIRED | No Analytics dashboard session is available here. Collect requests and cookies are not dashboard certification. |
| Umami | VERIFIED | Production loaded `cloud.umami.is/script.js` and posted to `gateway.umami.is/api/send`. A later Chrome session confirmed the Umami script on the homepage. |
| PostHog on public pages | VERIFIED | Public pages did not load a PostHog script. `/security` states PostHog is not loaded on public pages. `NEXT_PUBLIC_POSTHOG_*` remain set in Vercel. |
| IndexNow key file | VERIFIED | `https://www.bpulse.dev/85bd477491524d66a083964971548acd.txt` returns the key. |
| IndexNow submission after this release | OWNER ACTION REQUIRED | Dashboard or IndexNow response logs were not available here. The GitHub IndexNow workflow is schedule/dispatch only. |
| Google Search Console | OWNER ACTION REQUIRED | Apex TXT has a Google site-verification record. Search Console itself was not opened. Submit `https://www.bpulse.dev/sitemap.xml` and inspect `/`. |
| Bing Webmaster Tools | OWNER ACTION REQUIRED | No Bing session is available here. |
| Studio auth secrets | VERIFIED | `STUDIO_AUTH_SECRET` and `STUDIO_ADMIN_ALLOWLIST` are present in Vercel production. Login was not exercised. |
| Supabase public URL and keys | VERIFIED | Production has `NEXT_PUBLIC_SUPABASE_URL`, anon key, project ref, and service role. Portal login was not exercised. |
| Cloudflare proxy | VERIFIED | Production responses are served through Cloudflare. CSP still excludes the Cloudflare beacon. |

## Credentials

No secret values are recorded here.

| Name | Status | Notes |
|---|---|---|
| `DATABASE_URL` | VERIFIED | Present. Status probe succeeded. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | VERIFIED | Present. Status probe and 429 succeeded. |
| `RESEND_API_KEY` | VERIFIED | Present. Sends fail until domain verification. |
| `RESEND_FROM` | OWNER ACTION REQUIRED | Present. Confirm it is the verified `notify.bpulse.dev` sender after Resend verification. |
| `FOUNDER_EMAIL` | OWNER ACTION REQUIRED | Present. Confirm it is the inbox that should receive studio notices. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | VERIFIED | Production measurement id is `G-72T5S875V7`. |
| Umami public variables | VERIFIED | Present. Script and collect ran. |
| PostHog public variables | OWNER ACTION REQUIRED | Present in Vercel, unused on public pages. Remove them if PostHog is retired. |
| IndexNow key | VERIFIED | Hosted as a public file. The key is not a secret. |
| Previously exposed credentials | OWNER ACTION REQUIRED | Rotate any key that has appeared in chat, logs, or a public remote URL. This run did not print secret values. |

## Forms and conversion workflows

Labelled production tests used names and addresses marked `MISSION 009 TEST`.
Success was accepted only when the API stored the filing and the receipt
lookup found it.

| Workflow | Status | Result |
|---|---|---|
| Homepage free read | VERIFIED | Browser submit stored `dc143d00-ceb2-41ed-a6c5-6fff31eff235` as `project-enquiry`. Receipt `filed: true`. `studioNotified` and `visitorNotified` were false. Thank-you said the confirmation email had not left. Re-checked `2026-12-27T00:29Z`: receipt still `filed: true`. |
| Contact / general enquiry | VERIFIED | Browser submit stored `5cd55c38-6605-41c0-837a-7475d2c2fab6` as `contact`. Receipt `filed: true`. Thank-you reported the filing and that confirmation email had not left. Re-checked after PR 18: thank-you showed `Filed` and `Confirmation pending`, and did not claim the confirmation was sent. |
| Start a project | VERIFIED | Browser completed the six questions and stored `8acd0719-9da1-4a8a-8b9e-6207ce462484` as `mission-builder`. Receipt `filed: true`. Re-checked `2026-12-27T00:29Z`: receipt still `filed: true`. |
| Start API duplicate | VERIFIED | Repeat of request `2e7a1a98-22be-4188-b491-10a417ddd24c` returned the same id `5b2c6060-0cec-46be-85e0-8b7a5910385c` with `stored: "cache"`. |
| Honeypot | VERIFIED | `/api/contact` returned `stored: "honeypot"`. Receipt for that id was HTTP 404. |
| Client validation, homepage | VERIFIED | Empty homepage submit stayed on step 1 and asked for a site or idea. |
| Rate limit | VERIFIED | Production `/api/contact` and `/api/match` returned HTTP 429 with `too many requests`. |
| `/read` written review | FAILED | After PR 18, a labelled POST returned HTTP 503 with `Email could not be sent. Please write to the studio directly.` The body no longer included vendor text. The written review still cannot complete while email delivery fails. |
| Match quiz | VERIFIED | Labelled `/api/match` returned HTTP 200 and event `9b320efb-fa65-4634-a9db-5494900323e3`. After PR 18 a second labelled match stored event `120afc0a-492c-41bc-9860-c10497513f1f`. Empty description also returned 200; that validation gap remains. |
| Match email | FAILED | After PR 18, `/api/match/email` returned HTTP 503 with the public send-failure message and no vendor text. |
| Careers apply | VERIFIED | Labelled apply to `fd-001` stored `app-3f03cfff-eb38-47bd-a371-80e1b1cefae3`. Repeat returned the same id with `duplicate: true`. Missing fields returned HTTP 400. |
| Consultation / book a call | VERIFIED | `/contact` presents the call path and posts to `/api/contact`. The contact filing above is the durable path. |
| Product enquiry | NOT APPLICABLE | Product pages link to existing intake. No separate product checkout exists. |
| Newsletter | NOT APPLICABLE | No newsletter form exists. |
| MVP cost and build-vs-buy tools | VERIFIED | Both routes returned HTTP 200. They calculate in the browser and do not file a lead. |
| Direct specialist enquiry | VERIFIED | Direct pages post to `/api/contact`, the same durable path certified above. |
| Thank-you receipt | VERIFIED | Valid ids returned a receipt with no visitor email. Invalid id HTTP 400. Unknown id HTTP 404. The thank-you page showed the public studio address only. |

Customer journey observed:

Landing → `/start` and homepage form → `/api/contact` → database receipt → Redis 429 on excess posts → email not delivered → GA collect after Allow analytics.

Email receipt is the broken stage.

## Email evidence

| Check | Status | Evidence |
|---|---|---|
| API accepted a send | FAILED | Resend refused the unverified `notify.bpulse.dev` domain. |
| Studio inbox receipt | OWNER ACTION REQUIRED | No Purelymail or Resend inbox session is available here. |
| Visitor confirmation receipt | FAILED | Receipts recorded `visitorNotified: false`. Thank-you said the confirmation had not left. |
| Duplicate email prevention | NOT APPLICABLE | No successful send occurred, so duplicate delivery could not be observed. |
| Transient retry | OWNER ACTION REQUIRED | After the domain is verified, send one labelled enquiry and confirm both inboxes. |
| Public send-failure copy | VERIFIED | After PR 18, production `/api/read` and `/api/match/email` 503 bodies used the public message and did not mention Resend, `notify.`, or domain verification. |

Owner steps for Resend:

1. Open the Resend dashboard for the account that owns the production API key.
2. Add and verify `notify.bpulse.dev` using the existing DKIM and send records.
3. Confirm the API key can send from the production `RESEND_FROM` address.
4. Add a DMARC TXT record for `_dmarc.bpulse.dev`.
5. Submit one labelled enquiry and confirm receipt at the studio inbox and the visitor inbox.
6. Re-check `https://www.bpulse.dev/api/status` until `emailDelivered` is true.

## Redis evidence

| Check | Status | Evidence |
|---|---|---|
| `/api/status` `redis: true` | VERIFIED | Observed after the PR 17 deploy and again at `2026-12-27T00:36:32Z`. |
| Distributed rate limit | VERIFIED | Repeated production POSTs returned HTTP 429. |
| Fail closed | VERIFIED | Code returns 503 when production Redis cannot enforce the intake limit. A live Redis outage was not induced. |
| Public status hides infrastructure | VERIFIED | Status returns booleans and a short email class, not hosts or tokens. |

## Analytics evidence

| Check | Status | Evidence |
|---|---|---|
| Consent card copy | VERIFIED | Heading `Your visit. Your choice.` Actions `Only essential` and `Allow analytics`. Re-checked in Chrome on production after PR 17. |
| Reject | VERIFIED | Choice `denied`. No `_ga` cookies. Only the first-party `bp_ref` attribution cookie remained. |
| Accept | VERIFIED | Choice `granted`. `_ga` and `_ga_72T5S875V7` cookies set. |
| Withdraw | VERIFIED | Footer `Analytics choices` reopened the card with `Withdraw`. Choice returned to `denied` and GA cookies were cleared. |
| Advertising consent | VERIFIED | Production consent init denies ad storage. Collect used `npa=1`. |
| Cross-page navigation | VERIFIED | After consent, `/security` kept the granted choice. Earlier, `/services` kept the granted choice and loaded GA4 `G-72T5S875V7` plus Umami. |
| Query string stripping | VERIFIED | A visit to `/?utm_source=mission009&email=...` produced collect `dl` `https://www.bpulse.dev/` with no query and no email. |
| GA4 Realtime / DebugView / key events | OWNER ACTION REQUIRED | Open Analytics for property `G-72T5S875V7`. Confirm Realtime users after Allow analytics, DebugView with `?ga_debug=1`, and that `generate_lead` is a key event. |
| Umami dashboard | OWNER ACTION REQUIRED | Confirm the labelled visits in Umami. Script load alone is not dashboard certification. |

Owner steps for GA4:

1. Open the GA4 property for `G-72T5S875V7`.
2. In a clean browser, accept analytics on https://www.bpulse.dev and confirm a Realtime user.
3. Repeat with Only essential and confirm no Analytics user is added.
4. Open DebugView and load `https://www.bpulse.dev/?ga_debug=1`.
5. Confirm `generate_lead` is marked as a key event and fires once after a successful filing.

## SEO and indexing

| Check | Status | Evidence |
|---|---|---|
| Production technical audit | VERIFIED | Live audit against `https://www.bpulse.dev` after PR 18: 131 sitemap URLs, 0 failures. `/start` kept one `<h1>`. |
| CI SEO audit and link crawl | VERIFIED | PR 18 and `main` both passed. Earlier link crawl: 145 URLs, 0 broken links, 0 orphans. |
| robots.txt | VERIFIED | Public allow, private paths disallowed, sitemap declared. |
| Sitemap | VERIFIED | 131 URLs on `https://www.bpulse.dev`. |
| Apex and HTTP redirects | VERIFIED | `https://bpulse.dev` and `http://www.bpulse.dev` 308 to `https://www.bpulse.dev/`. |
| `/llms.txt` | VERIFIED | HTTP 200 with Markdown links. |
| Structured data | VERIFIED | Live 131-URL audit passed, including schema checks in that gate. |
| Search Console / Bing indexing | OWNER ACTION REQUIRED | Verification DNS exists for Google. Index coverage was not opened. |
| Rankings, backlinks, traffic | NOT APPLICABLE | Not claimed. |

Thin-page note: the earlier CI link crawl reported 5 pages under 150 words. That is a content observation, not a crawl failure.

## Security and performance

| Check | Status | Evidence |
|---|---|---|
| HTTPS, HSTS, CSP, frame denial, nosniff, referrer policy, permissions policy | VERIFIED | Present on production responses. |
| Public PostHog | VERIFIED | Not loaded on public pages. |
| Dependency audit | VERIFIED | `pnpm audit --prod` reported no known vulnerabilities. |
| Rate limiting | VERIFIED | Production 429 observed. |
| Intake success without durable store | VERIFIED | Contact, homepage, and start returned success only with `stored: "database"`. Thank-you did not claim email delivery. |
| Vendor error leakage on `/api/read` and `/api/match/email` | VERIFIED | After PR 18, production 503 bodies used the public send-failure message. |
| `/api/status` email reason | VERIFIED | Status returned `domain_unverified` rather than the vendor payload. |
| Legal vendor register | OWNER ACTION REQUIRED | Public pages name Neon. Confirm the live database vendor and update the register if needed. |
| Backups | OWNER ACTION REQUIRED | `docs/operations/BACKUPS.md` records that platform backup retention is unverified. |
| Core Web Vitals field data | OWNER ACTION REQUIRED | No CrUX or Search Console field report was opened. |
| Keyboard, contrast, consent actions | VERIFIED | Consent actions are real buttons, equally available, and reachable from the footer. |
| Mobile 390 layout | VERIFIED | Homepage at a 390 CSS viewport had `scrollWidth` 390. Earlier checks covered start, contact, and security. |
| Match server validation | FAILED | `/api/match` accepted an empty description with HTTP 200. The page itself requires a description before submit. |

## Outstanding blockers

1. **FAILED / OWNER ACTION REQUIRED:** Verify `notify.bpulse.dev` in Resend, then prove inbox receipt.
2. **FAILED:** `/read` and match email cannot complete while email delivery fails.
3. **FAILED:** `_dmarc.bpulse.dev` is missing.
4. **FAILED:** `/api/match` accepts an empty description.
5. **OWNER ACTION REQUIRED:** GA4 Realtime, DebugView, and key-event confirmation.
6. **OWNER ACTION REQUIRED:** Umami dashboard confirmation.
7. **OWNER ACTION REQUIRED:** Search Console and Bing sitemap submission and index inspection.
8. **OWNER ACTION REQUIRED:** Confirm the live database vendor and correct the public Neon disclosure if the database is Supabase.
9. **OWNER ACTION REQUIRED:** Confirm backup retention.
10. **OWNER ACTION REQUIRED:** Rotate any credential that was previously exposed.

## Remaining manual owner actions

1. Verify the Resend sending domain and send one labelled enquiry.
2. Confirm both studio and visitor inbox receipt.
3. Add DMARC.
4. Open GA4 and Umami and confirm the accepted-consent visits.
5. Submit the sitemap in Search Console and Bing.
6. Confirm database vendor, backups, and unused PostHog variables.
7. Review and discard the labelled `MISSION 009 TEST` filings, including careers application `app-3f03cfff-eb38-47bd-a371-80e1b1cefae3` and match events `9b320efb-fa65-4634-a9db-5494900323e3` and `120afc0a-492c-41bc-9860-c10497513f1f`.

The customer-facing intake path that stores a brief is working on production.
Email delivery, inbox receipt, analytics dashboards, and search-console
indexing are not certified.
