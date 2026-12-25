# RELAY INTEGRATION

**Date:** 25 Dec 2026
**Rule:** Relay is the system. Do not build a second CRM. The integration is
minimal, idempotent and tenant-isolated, and it preserves the existing database
storage, email delivery and the studio admin inbox.

---

## 0. Implemented (26 Dec 2026)

Attribution is live. Migration `0007_submission_attribution.sql` added three
additive columns to `submissions`, and intake now records them.

| Column | Source |
|---|---|
| `landing_path` | a first-party cookie written once per visit, e.g. `/check` |
| `referrer_host` | the external host, e.g. `news.ycombinator.com` |
| `campaign` | `utm_campaign` when the client sends one |

The cookie is written by one client component in the root layout, so **no form
changed**. Only a path and a host are stored: no query string, no IP, no user
agent. A malformed cookie is ignored, never trusted.

Verified in production: a labelled enquiry with a cookie stored
`/check` + `news.ycombinator.com` + `recovery-launch`, and older rows kept null
because the migration is additive.

Still open: `owner`, `next_action`, `proposal_status`, and first-response time.
Those are studio-side fields written as an enquiry moves, and they need the
admin workflow before they can be populated.

---

## 1. What already exists

| Asset | State |
|---|---|
| `submissions` table | id, created_at, type, source, payload (jsonb), email, status, budget, timeline, state, outcome, outcome_at, value_usd, request_id (unique) |
| `match_events` | the build-vs-buy tool's events, with results, confidence and session |
| `reads` | the free written read, keyed by token |
| `match_outcomes` | outcome events for a match |
| Admin routes | `submissions/status`, `submissions/triage`, `submissions/outcome`, `reply` |
| Origin resolution | `resolveOrigin` maps an enquiry to a published person, project, capability or mission |
| Idempotency | `request_id` is unique; a retry returns the original id |
| Dedupe | Redis `SET NX` for the conversion claim; a cache for the request id |

**So the record exists.** What is missing is *queryable attribution and
qualification*, not storage.

---

## 2. What is missing

| Field the mission asks for | Where it is now | Gap |
|---|---|---|
| Website enquiry | `submissions` | present |
| Lead source | `source` (client-supplied) | no referring domain, no campaign |
| Landing page | not stored | missing |
| Referring domain | not stored | missing |
| Relevant service | `payload.origin` (published content) | present but inside jsonb |
| Customer problem | `payload` free text | present but unstructured |
| Lead qualification | `status` | coarse |
| Ownership | not stored | missing |
| Response time | derivable from `created_at` and the first reply | not recorded |
| Next action | not stored | missing |
| Proposal status | not stored | missing |
| Commercial outcome | `outcome`, `value_usd` | present |

---

## 3. The minimal integration

Add explicit columns rather than parsing jsonb. One migration, additive, no
destructive change.

```sql
alter table submissions
  add column if not exists landing_path text,
  add column if not exists referrer_host text,
  add column if not exists campaign text,
  add column if not exists owner text,
  add column if not exists first_reply_at timestamptz,
  add column if not exists next_action text,
  add column if not exists proposal_status text;
```

Populate `landing_path`, `referrer_host` and `campaign` from the request at
intake (the client already sends `origin` and `referral`; add the page path and
the referrer host). Everything else is written by the studio as the enquiry
moves.

**Rules:**

- **Idempotent.** `request_id` stays the unique key; a retry returns the original
  row. Never insert twice.
- **Tenant-isolated.** Every query is scoped to the studio's own schema. No
  cross-tenant read.
- **Retries and recovery.** A failed write is retried; a failed retry is logged
  and surfaced, never silently dropped. (This is the defect fixed in `73744de`.)
- **Protect personal information.** Analytics events carry allow-listed props
  only. Full contact details and briefs never enter an analytics event. The log
  drain carries the reason, never the brief (fixed in `dc1475e`).
- **Preserve the current behaviour.** Storage, email and the admin inbox keep
  working exactly as they do.

---

## 4. The signal-based discovery layer

Research only. **No automated contact.**

| Signal | Evidence of demand | Assumption to avoid |
|---|---|---|
| A public job post for the exact stack | hiring intent | that they need our services |
| A product launch or a funding announcement | budget and pressure | that they are a fit |
| A public engineering problem post | a stated problem | that they want a vendor |
| A technology migration announcement | a live project | that they are unhappy |
| A leadership change | a new decision maker | that they will buy |

**The rule:** a signal is evidence of *demand*, not evidence of *need for us*.
Research and preparation may be automated where the platform permits. **Every
external communication requires human approval.** No unsolicited bulk messaging.

---

## 5. The closed loop

```
search discovery → website → enquiry → Relay → qualification → proposal
→ client → completed work → approved case study → organic discovery
```

Every arrow needs a recorded field. If an arrow has no field, it cannot be
measured, and the loop is not closed.

---

## 6. Prerequisites

1. **The database must exist.** `OWNER-BLOCKERS.md` §0.2. Without it there is no
   record to integrate.
2. **Analytics must be on.** §1.3, so the top of the loop is measurable.
3. **Intake must be honest.** Done in `73744de`.

Until then, Relay has nothing to integrate.