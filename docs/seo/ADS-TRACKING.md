# Google Ads enquiry conversion tracking

**Status:** implemented and deployed (`977d715`). The confirmation page and the
single-use claim are live. The **live conversion is blocked** by two stale
production environment variables and the missing Ads conversion id; see §6.

---

## 1. The flow

```
project form → POST /api/contact → success { id }
→ router.push(/thank-you?id=<submission id>)
→ POST /api/conversion/claim { id }
   → is the id a real submission?
   → first claim for this id?
→ if first: gtag('event', 'conversion', { send_to: '<AW-id>/<label>' })
```

The redirect is added only inside the success branch of each project form:
`/contact`, `/start`, `/direct/{person}`, `/first-slice`, `/session`, `/check`
and the landing enquiry. The existing POST payload, email, database row and
analytics are unchanged.

## 2. One conversion per submission

| Layer | Rule |
|---|---|
| Identity | The submission UUID returned by the enquiry API. |
| Existence | The claim rejects an id that is not in `submissions`; a visitor cannot mint one with a random UUID. |
| Single use | `SET conversion:<id> 1 NX EX 30d` in Upstash Redis. The first claim wins. |
| Refresh / second tab | The same id is already claimed → `first: false` → no event. |
| Repeated POST | The contact API returns the same id for the same `requestId` → no second claim. |
| Redis unavailable | The claim fails closed: no conversion, logged. Under-count, never double-count. |
| Local dev | In-memory set; the contact route uses the local JSONL store. |

## 3. Google tag

- `src/components/analytics/GoogleTag.tsx` loads `gtag/js` **only on
  `/thank-you`**, not site-wide.
- It renders nothing unless `NEXT_PUBLIC_GOOGLE_TAG_ID` is set.
- `src/lib/analytics/google.ts` fires the conversion only when both
  `NEXT_PUBLIC_GOOGLE_TAG_ID` and `NEXT_PUBLIC_GOOGLE_ADS_LABEL` are set, and
  queues it on `dataLayer` so it survives a slow tag load.
- `next.config.ts` adds the Google script/connect/img/frame origins to the CSP
  **at build time only when the id is set**. With no id, the CSP stays
  self-only.

Both values are `NEXT_PUBLIC_*`, so they are inlined at build time. Set them in
Vercel and **redeploy**; a restart is not enough.

| Variable | Example | Source |
|---|---|---|
| `NEXT_PUBLIC_GOOGLE_TAG_ID` | `AW-123456789` | Google Ads → Goals → conversion action → tag setup |
| `NEXT_PUBLIC_GOOGLE_ADS_LABEL` | `abcDEF123` | The same conversion action |

## 4. Indexing

`/thank-you` is:

- `noindex, nofollow, nocache` in its metadata,
- absent from `sitemap.xml`,
- `Disallow: /thank-you` in `robots.txt`.

## 5. Local verification (production build and dev server)

| Check | Result |
|---|---|
| Contact form → redirect | Browser test: `/contact` → `/thank-you?id=<uuid>` |
| No Ads id configured | `data-conversion="first-unconfigured"`, no tag |
| Refresh without Ads id | `data-conversion="repeat"` |
| Test Ads id (`AW-123456789/TESTLABEL`) | Exactly one conversion event in `dataLayer` |
| Refresh with test Ads id | `data-conversion="repeat"`, **0** conversion events |
| Unknown id | `{ ok: false, reason: "unknown" }` |
| Invalid id | HTTP 400 `{ ok: false, reason: "invalid" }` |
| Claim twice | `first: true`, then `first: false` |
| `/thank-you` metadata | 200, `noindex, nofollow, nocache`, no canonical |
| Sitemap | 129 URLs, no `/thank-you` |
| CSP without an id | No Google origins |

The browser tests used a dev server with delivery disabled, so no email was
sent and no production record was written.

## 6. Production status and blockers

The page is live:

```
GET https://www.bpulse.dev/thank-you?id=<uuid>
200 · noindex, nofollow, nocache · no canonical · no Google tag
```

The live claim returns **503**:

```json
{ "ok": false, "reason": "unavailable" }
```

`vercel logs` shows why:

```
[conversion] submission lookup failed
cause: (ENOTFOUND) tenant/user postgres.wrroomyrbcghcqzundvz not found
```

```
[rate-limit] check failed, failing open
TypeError: fetch failed
cause: getaddrinfo ENOTFOUND innocent-buzzard-135322.upstash.io
```

Both hostnames also fail DNS from outside Vercel:

```
postgres.wrroomyrbcghcqzundvz        NXDOMAIN
innocent-buzzard-135322.upstash.io   NXDOMAIN
```

So the production `DATABASE_URL` points at a deleted Neon project and
`UPSTASH_REDIS_REST_URL` points at a deleted Upstash instance. The claim fails
closed and **no conversion is counted** until they are fixed. The contact route
also cannot write to the database while `DATABASE_URL` is stale.

### Owner steps

1. Replace `DATABASE_URL` in Vercel with the current Supabase pooler string
   (the local `.env.local` host is `aws-0-ap-southeast-1.pooler.supabase.com`).
2. Replace `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` with a live
   Upstash REST instance.
3. Add `NEXT_PUBLIC_GOOGLE_TAG_ID` and `NEXT_PUBLIC_GOOGLE_ADS_LABEL`.
4. Redeploy (`pnpm deploy:prod`).
5. Submit one real test enquiry and confirm:
   - the API returns `stored: "database"`,
   - the claim returns `{ ok: true, first: true }`,
   - Google Ads records one conversion,
   - refreshing the page records no second conversion.

Do not send a test enquiry until step 4 is done: with the current database, the
intake cannot be stored and the form may fail.

## 7. What was deliberately not done

- No site-wide Google tag; the tag loads only on the receipt page.
- No fake or placeholder Ads id; an unconfigured deployment sends nothing.
- No test enquiry in production; it would email the studio and create a record.
- No cookie or client-only dedupe; the server claim is the source of truth.