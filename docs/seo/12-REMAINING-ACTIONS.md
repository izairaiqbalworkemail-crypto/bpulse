# 12 · Remaining actions

**Date:** 24 Dec 2026
**Everything below needs the owner, an account, or a live deployment. Nothing
here has been done without authorization.**

---

## 1. Critical — do first

| # | Action | Why | Exact step |
|---|---|---|---|
| 1 | **Deploy `main`** | Production is an older build; the current routes 404 live | Push and deploy the Vercel project `bpulse` |
| 2 | **Fix the primary host** | Live 308s `bpulse.dev` → `www.bpulse.dev`, but the canonical says `bpulse.dev` | In Vercel → Settings → Domains, make **one** host primary and the other a redirect. To keep the repo canonical (`https://bpulse.dev`), make `bpulse.dev` primary and `www` redirect to it. To keep `www` primary, change `brand.url` to `https://www.bpulse.dev` in `src/config/brand.ts` and move `CONTENT_UPDATED`. **Do not add a second redirect in code — it can loop** |
| 3 | **Verify Search Console** | Without it, no query data | Domain property via DNS TXT (preferred), or set `GOOGLE_SITE_VERIFICATION` |
| 4 | **Verify Bing Webmaster** | Feeds AI assistants | Import from GSC, or set `BING_SITE_VERIFICATION` |
| 5 | **Submit the sitemap** | Faster indexing | `https://bpulse.dev/sitemap.xml` in GSC |

## 2. Accounts and setup

| # | Action | Notes |
|---|---|---|
| 6 | Set `NEXT_PUBLIC_UMAMI_SCRIPT_URL` + `NEXT_PUBLIC_UMAMI_WEBSITE_ID` in production | Confirms public analytics |
| 7 | Confirm `DATABASE_URL`, `RESEND_API_KEY`, `UPSTASH_*`, `STUDIO_AUTH_SECRET`, `STUDIO_ADMIN_ALLOWLIST` | The build refuses to boot without the required ones |
| 8 | Google Business Profile for Lahore | Real address or service area, hours, phone |
| 9 | LinkedIn company page | Then add the URL to the Organization `sameAs` |
| 10 | GitHub organisation | Publish the studio's OSS |
| 11 | Claim Clutch and GoodFirms | Real facts; reviews only from real clients |
| 12 | Claim Sortlist, TechBehemoths, Trustpilot | Lower priority |

## 3. Decisions for the owner

| # | Decision | Options |
|---|---|---|
| 13 | Primary host | apex (`bpulse.dev`) or `www` |
| 14 | AI-training crawlers | Leave allowed under `*` (current), or disallow explicitly |
| 15 | `/direct/{person}` indexation | Keep (current, lowest priority) or `noindex` to avoid duplication with `/team/{person}` |
| 16 | `/demo` and `/lab` | Keep indexable (current) or drop from the sitemap |
| 17 | Guides hub | Approve `/guides` and the P1 topics |
| 18 | Second tool | MVP calculator is live; approve an AI-readiness or build-vs-buy tool next |

## 4. Measurement to run after deploy

- Re-run the production crawl and paste the result into `09-TEST-RESULTS.md`.
- PageSpeed Insights on `/`, `/pricing`, `/check`, `/work`, `/tools/mvp-cost`.
- Mobile screenshots of the same pages.
- Fill the analytics baseline in `08-ANALYTICS.md`.
- Run the 50-question AI benchmark once.

## 5. Prioritised next build work (no external access needed)

1. `/guides` hub + the P1 guides (`06-CONTENT-STRATEGY.md`).
2. A second free tool: AI-readiness assessment or build-vs-buy.
3. Author profiles with a short public write-up each.
4. A dated, real "what our fixed-price MVPs cost" note.
5. Extend the automated QA: assert every public route renders one `<h1>` and a
   canonical in a CI job (the crawl script can become a test).

## 6. Risks

- **Deploying without fixing the host** leaves the canonical mismatch in place.
- **Adding a code redirect** without knowing the Vercel domain config can create
  a redirect loop. Fix it in the domain settings.
- **Publishing guides before they are real** would break the site's own honesty
  rules and the copy test's banned-claim guard.
- **Claiming directory reviews** that are not from real clients is a policy
  violation and a trust risk.