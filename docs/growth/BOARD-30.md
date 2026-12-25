# 30-DAY EXECUTION BOARD

**Start:** 26 Dec 2026 · **End:** 25 Jan 2027
**Owners:** `O` = owner (Aneeb) · `M` = Madiha · `E` = engineer
**Rule:** a task is done when its acceptance criterion is met and its result is
recorded. No task here produces a new page.

---

## Week 1 — Make the studio reachable

### 1.1 Verify the Resend sending domain

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P0** |
| Evidence | `email.failed: The bpulse.dev domain is not verified` (audit log, 26 Dec) |
| Do | Resend → Domains → add `notify.bpulse.dev`; add the DKIM + verification records in Cloudflare (do **not** touch the Purelymail MX); wait for verified; set `RESEND_FROM=bpulse <intake@notify.bpulse.dev>` in Vercel Production; redeploy |
| Accept | `GET /api/status` returns `emailDelivered: true` after a test enquiry |
| Commercial | The studio is told about an enquiry. Today it is not. |
| Result | pending |

### 1.2 Create the Upstash Redis instance

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P0** |
| Evidence | `/api/status` → `redis: false`; claim returns `first:false` |
| Do | Upstash → create a free Redis → set `UPSTASH_REDIS_REST_URL` + `_TOKEN` in Vercel Production → redeploy |
| Accept | `/api/status` → `redis: true`; the claim returns `first:true` once, then `first:false` |
| Commercial | A paid click can be counted, and the rate limiter stops being per-instance |
| Result | pending |

### 1.3 Verify Search Console and submit the sitemap

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P0** |
| Evidence | every impression figure in `SEARCH-BASELINE.md` is `not measured` |
| Do | Add the **domain property** `bpulse.dev` (DNS verification in Cloudflare); submit `https://www.bpulse.dev/sitemap.xml`; screenshot the overview |
| Accept | A screenshot showing the property verified and the sitemap accepted |
| Commercial | Every later decision gets a real number instead of a guess |
| Result | pending |

### 1.4 Verify Bing Webmaster and Bing AI Performance

| Field | Value |
|---|---|
| Owner | O |
| Priority | P1 |
| Evidence | no authenticated access; AI citations unmeasured |
| Do | Sign in, confirm the property, submit the sitemap, open AI Performance |
| Accept | A screenshot of the property with the sitemap accepted |
| Commercial | A second measurement surface, and the only real AI-citation data available |
| Result | pending |

### 1.5 Find out whether any directory profile is actually live

| Field | Value |
|---|---|
| Owner | M |
| Priority | **P0** |
| Evidence | `DISTRIBUTION-AUDIT.md` §1 — no public profile found for any platform |
| Do | Open each: Clutch, GoodFirms, TechBehemoths, Sortlist. Search the company name in each. Record the live URL or "not live" |
| Accept | A row per platform with a URL or an explicit "not live" |
| Commercial | A review surface is the only thing a buyer finds when they search the name |
| Result | pending |

---

## Week 2 — Get one review surface live

### 2.1 Complete the Clutch profile

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P1** |
| Evidence | §1.5; Clutch is the default shortlist surface for US and UK buyers |
| Do | Finish verification; use the canonical record in `DIRECTORY-STATUS.md` §3; add the two studies as portfolio items; no invented clients, years or ratings |
| Accept | A public URL that returns 200 and shows the studio name, location and description |
| Commercial | A buyer searching the name finds a third party, not just our site |
| Result | pending |

### 2.2 Identify the completed engagements

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P1** |
| Evidence | `REVIEW-REQUESTS.md` §6 — the register is empty because no client list exists here |
| Do | List every engagement that shipped and is in use; mark which ones ended well enough to ask |
| Accept | A list with a name, a date and a yes/no on whether to ask |
| Commercial | Without this, no review can be requested at all |
| Result | pending |

### 2.3 Send the first review request

| Field | Value |
|---|---|
| Owner | O |
| Priority | P1 |
| Evidence | §2.2 |
| Do | Use the message in `REVIEW-REQUESTS.md` §3, individually written, naming the project. No template with merge fields. |
| Accept | One message sent; the date and the platform recorded in the register |
| Commercial | One real review changes what the name search returns |
| Result | pending |

---

## Week 3 — Publish one piece of evidence where someone is already looking

### 3.1 Choose the single editorial target

| Field | Value |
|---|---|
| Owner | M |
| Priority | P2 |
| Evidence | 50 opportunities recorded, 35 verified reachable (`DISTRIBUTION-AUDIT.md` §2) |
| Do | Pick **one** from the 35 verified, checking the AI policy in the CSV. Not five. |
| Accept | One row marked `chosen` with the reason |
| Commercial | A named byline on a site with an audience is a referring domain and proof at once |
| Result | pending |

### 3.2 Write the outline for that one target

| Field | Value |
|---|---|
| Owner | E |
| Priority | P2 |
| Evidence | The rubric on `/check`; the two studies |
| Do | 200–300 words: the question, the method, the takeaway, why this author. Follow the publication's rules exactly. |
| Accept | An outline that matches the target's stated format |
| Commercial | The asset that gets a pitch read |
| Result | pending |

### 3.3 Send the founder's ten messages

| Field | Value |
|---|---|
| Owner | O |
| Priority | **P1** |
| Evidence | `DISTRIBUTION-AUDIT.md` §4 — the network is the only warm channel |
| Do | Ten individual messages to people who already know the work. Each names one of the two studies and asks one question. No template, no ask for a favour. |
| Accept | Ten sent; replies recorded |
| Commercial | The cheapest qualified pipeline, and the source of the first real client story |
| Result | pending |

---

## Week 4 — Measure, then decide

### 4.1 Read the first real analytics week

| Field | Value |
|---|---|
| Owner | M |
| Priority | **P0** |
| Evidence | analytics is certified (`POST gateway.umami.is/api/send`) but no dashboard has been read |
| Do | Open Umami for the website id; read sessions, top pages, referrers, and `tool.completed` |
| Accept | The first `WEEKLY-SCORECARD.md` filled in with real numbers |
| Commercial | Without this, nothing below can be prioritised |
| Result | pending |

### 4.2 Read the first Search Console week

| Field | Value |
|---|---|
| Owner | M |
| Priority | **P0** |
| Evidence | §1.3 |
| Do | Record: total impressions, non-branded impressions, branded impressions, clicks, CTR, and the top 10 queries by impressions |
| Accept | Those seven numbers written into `WEEKLY-SCORECARD.md` |
| Commercial | Tells you whether any cluster already has demand |
| Result | pending |

### 4.3 Find the pages that get impressions but no clicks

| Field | Value |
|---|---|
| Owner | M |
| Priority | P1 |
| Evidence | §4.2 |
| Do | For every query with impressions and zero clicks, check the title and description against the intent |
| Accept | A short list with a one-line fix each |
| Commercial | The cheapest ranking improvement: the page already appears |
| Result | pending |

### 4.4 Re-run the recovery search baseline

| Field | Value |
|---|---|
| Owner | M |
| Priority | P2 |
| Evidence | `SEARCH-BASELINE.md` §3 — 0 results on two clusters |
| Do | Repeat the two queries. Record whether bpulse appears and at what position. |
| Accept | The same two rows with a new observation and the date |
| Commercial | The only honest way to know whether the distribution moved anything |
| Result | pending |

---

## Standing rules

- **No new page** unless a query already brings impressions to an existing page and
  the answer is missing. Then expand the existing page.
- **No redesign.** The design is approved and the site is stable.
- **No paid service.** PKR 0.
- **No automated outreach.** Every message is written by a person, one at a time.
- **No invented result.** If a number is not in a dashboard, it is `unknown`.
- **Google Ads stays disabled** until §1.2 is done and a test enquiry is certified.

---

## The one metric that ends the month

**How many qualified enquiries came from a source we can name.**

Not impressions, not sessions, not backlinks. If that number is zero after 30
days, the next month changes the offer or the channel — it does not add pages.