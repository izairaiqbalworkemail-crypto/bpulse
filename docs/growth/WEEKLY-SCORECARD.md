# WEEKLY SCORECARD

**Cadence:** 30 minutes, every week, same day. Owner or Madiha.
**Rule:** a number that cannot be sourced is written as `unknown`. Never combine
visitors, prospects, enquiries and clients into one "growth" figure.

---

## 1. Is the business receiving enquiries? (binary)

| Check | Where | Pass |
|---|---|---|
| A test enquiry is stored | `POST /api/contact` response | `stored: "database"` |
| The email arrives | studio inbox | brief intact |
| The admin inbox shows it | studio admin | payload visible |
| The claim works | `POST /api/conversion/claim` | `{ok:true,first:true}` |

If any of these fails, the week stops here. Fix it before reading any other
number.

---

## 2. Measurement

| Metric | Definition | Source | This week |
|---|---|---|---|
| Indexed pages | URLs Google has indexed | Search Console → Pages | unknown |
| Non-branded impressions | impressions excluding `bpulse` queries | Search Console | unknown |
| Branded impressions | impressions containing `bpulse` | Search Console | unknown |
| Organic clicks | clicks from search | Search Console | unknown |
| Search CTR | clicks ÷ impressions | Search Console | unknown |
| Top landing pages | by impressions | Search Console | unknown |
| AI citations | answers citing bpulse | Bing AI Performance | unknown |
| Sessions | analytics sessions | Umami | unknown |
| Tool completions | `tool.completed` events | Umami | unknown |
| Referring domains | distinct referring hosts | Umami | unknown |
| www URL present for brand query | authorised search or Search Console | `QUERY-REGISTRY.csv` | no, on 26 Dec 2026 for `Breakthrough Pulse` |
| People profile present for full-name query | same | `QUERY-REGISTRY.csv` | no, for measured people queries |
| Commercial query presence | same | `QUERY-REGISTRY.csv` | no, for measured commercial queries |
| Google rank / search volume | Search Console or a sourced volume tool | Search Console | not measured |

---

## 3. Commercial

| Metric | Definition | Source | This week |
|---|---|---|---|
| Successful enquiries | stored submissions | database | unknown |
| Qualified enquiries | enquiries that match an ICP | Relay | unknown |
| Response time | first human reply, hours | Relay | unknown |
| Proposals sent | written scopes issued | Relay | unknown |
| Closed engagements | signed work | Relay | unknown |
| Contract value | sum of signed work | Relay | unknown |
| Revenue by source | attribution of closed work | Relay | unknown |
| Delivery capacity | billable hours available | owner | unknown |

### Recovery category (the current priority)

| Metric | Definition | Source | This week |
|---|---|---|---|
| Recovery impressions | non-branded impressions on the recovery queries | Search Console | unknown |
| `/check` visits | sessions on `/check` | Umami | unknown |
| Study visits | sessions on `/work/enquiry-path` and `/work/measurement-path` | Umami | unknown |
| Recovery enquiries | enquiries whose source is `/check` | database | unknown |
| Recovery revenue | signed work traced to `/check` | Relay | unknown |

---

## 4. Quality (the numbers that actually predict growth)

| Question | Why it matters |
|---|---|
| Did the week produce a piece of evidence a buyer can check? | Proof is the conversion asset |
| Did an existing page get better, or did a new one get created? | Prefer improving what exists |
| Was any claim published that cannot be sourced? | One bad claim costs more than ten good posts |
| Did a real buyer's words change a page? | Buyer language beats keyword lists |
| What did we learn that changes next week? | If nothing, the week was busywork |

---

## 5. Anti-scorecard (do not track these as wins)

- Number of pages published.
- Number of backlinks.
- Number of directories registered.
- Lighthouse score.
- Word counts.

These are outputs. They are not customers.

---

## 6. Template

```markdown
## Week of <date>

**Enquiries receivable:** yes / no — <evidence>
**Indexed pages:** <n> · **Non-branded impressions:** <n> · **Clicks:** <n>
**Sessions:** <n> · **Tool completions:** <n>
**Enquiries:** <n> · **Qualified:** <n> · **Closed:** <n> · **Value:** <$>
**One thing that got better:**
**One thing we learned:**
**Next week's one priority:**
```