# OWNER-BLOCKERS — actions only the owner can take

**Date:** 25 Dec 2026
**Rule:** nothing below has been done from this environment. Each item names the
exact step, why it matters and what it unblocks. §0 is urgent: enquiries are
being lost.

---

## §0 — Restore intake (urgent)

The studio currently receives **nothing**. Three separate systems are gone.

### 0.1 Verify the sending domain in Resend

The API key is valid but send-only, and Resend refuses to send because
`bpulse.dev` is not verified:

```
Resend send failed: The bpulse.dev domain is not verified.
```

`bpulse.dev` already uses Purelymail for mail (`MX mailserver.purelymail.com`,
`v=spf1 include:_spf.purelymail.com ~all`), so do **not** replace the existing MX
records. Use a sending subdomain instead:

1. In Resend → Domains → **Add domain** → `notify.bpulse.dev`.
2. Resend shows the records it needs (a DKIM `TXT` at `resend._domainkey` and a
   verification `TXT`/`MX`). Add them in **Cloudflare** (the zone's nameservers
   are `adelaide.ns.cloudflare.com` and `ryan.ns.cloudflare.com`).
3. Wait for Resend to mark the domain verified.
4. In Vercel → project `bpulse` → Settings → Environment Variables, set
   `RESEND_FROM` to `bpulse <intake@notify.bpulse.dev>` for Production.
5. Redeploy (`pnpm deploy:prod`).

This environment has no Cloudflare token, so step 2 is owner-only.

### 0.2 Restore the database

`DATABASE_URL` points at Supabase project `wrroomyrbcghcqzundvz`, which is
deleted. The same dead reference is in `NEXT_PUBLIC_SUPABASE_URL`, so the anon
and service-role keys are useless too.

1. Create a Supabase project (free tier is enough) in the nearest region
   (`ap-southeast-1` matches the previous setup).
2. Copy the **pooled** connection string (port 6543, pooler host
   `aws-0-ap-southeast-1.pooler.supabase.com`).
3. Set it as `DATABASE_URL` in Vercel → Production.
4. Create the tables:

   ```bash
   DATABASE_URL="postgres://…" pnpm db:migrate
   ```

5. Redeploy, then confirm `stored: "database"` on a test enquiry.

`SUPABASE_PROJECT_REF`, `SUPABASE_SERVICE_ROLE_KEY`,
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are **not read by
any code** (verified by grep) and can be deleted once the URL above is set.

### 0.3 Restore Redis

`UPSTASH_REDIS_REST_URL` points at a deleted Upstash instance. Redis is used for
the single-use conversion claim and the rate limiter. Without it the claim fails
closed (no Ads conversion) and the rate limiter falls back to a per-instance
window.

1. Create an Upstash Redis database (free tier).
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel →
   Production.
3. Redeploy.

### 0.4 Prove it end to end

After 0.1–0.3 and a redeploy, send **one clearly labelled test enquiry** through
`https://www.bpulse.dev/contact` and confirm:

| Check | Expected |
|---|---|
| API response | `stored: "database"`, `emailed: true` |
| Email | arrives in the studio inbox, brief intact |
| Admin inbox | the submission appears with its payload |
| `/thank-you` | 200, `noindex`, no Google tag until §1.4 |
| Second enquiry with the same request id | same id, no duplicate row |

Until this passes, treat every enquiry as lost.

---

## §1 — Measurement (do these next)

### 1.1 Search Console

Add the **domain property** `bpulse.dev` (DNS verification is available in
Cloudflare) and submit `https://www.bpulse.dev/sitemap.xml`. This environment has
no authenticated access, so no query, impression, CTR or index-coverage number is
claimed anywhere in these documents.

### 1.2 Bing Webmaster

The property was reported as verified earlier. Confirm access, confirm the
sitemap is submitted, and check **Bing AI Performance** for real citation data.

### 1.3 Analytics is switched off

Production has `NEXT_PUBLIC_ANALYTICS_DISABLED=1`, which is why no Umami script
appears in the served HTML even though `NEXT_PUBLIC_UMAMI_SCRIPT_URL` and
`NEXT_PUBLIC_UMAMI_WEBSITE_ID` are set. This is a deliberate flag, so it is the
owner's call:

1. Set `NEXT_PUBLIC_ANALYTICS_DISABLED=0` (or remove it) in Vercel → Production.
2. Redeploy — `NEXT_PUBLIC_*` is inlined at build time.
3. Load the site and confirm a visit appears in Umami with `PAGE` and
   `tool.completed`.

**Unblocks:** sessions, sources, enquiry counts, the weekly and monthly reviews.

### 1.4 Google Ads conversion id

The confirmation page and the single-use claim are live. The tag is inert because
the two public variables are absent.

1. In Google Ads, open the conversion action and copy the **conversion id**
   (`AW-…`) and the **conversion label**.
2. Set `NEXT_PUBLIC_GOOGLE_TAG_ID` and `NEXT_PUBLIC_GOOGLE_ADS_LABEL` in Vercel →
   Production.
3. Redeploy.
4. Submit one real enquiry, confirm exactly one conversion in Ads, and confirm no
   second conversion on refresh.

**Unblocks:** counting a paid click as a lead. Until then nothing is reported.

---

## §2 — Credibility (no data can replace these)

1. **Google Business Profile** — only if the business genuinely meets the
   in-person customer-contact requirement. Do not use a fake office or a
   residential address to obtain local rankings.
2. **Clutch** — registration under review. Complete it with verified facts.
3. **GoodFirms** — submitted. Confirm it is publicly indexed.
4. **TechBehemoths** — in progress.
5. **Sortlist, LinkedIn company ownership** — confirm the company page is owned
   by the studio, not a similar name.
6. **One named outcome case study** — ask one past client for written permission.
   Without permission the studies stay labelled as engineering studies.

---

## §3 — What is already done (no action)

- Deploy and host/canonical alignment; apex → `www` in one hop.
- Sitemap, robots, canonicals, structured data, breadcrumbs.
- The services hub, both tools, eight guides, the evaluation-set resource.
- Per-route `lastmod`, WebP covers, the `/work` LCP priority fix.
- IndexNow: key live, automatic submission after each successful deploy.
- `/thank-you` live with `noindex`, excluded from robots and the sitemap.
- The Ads claim is single-use per submission and fails closed.
- The intake route now refuses success when nothing durable holds the brief, and
  no longer writes briefs into the log drain.