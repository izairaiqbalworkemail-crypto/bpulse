# CONVERSION EXPERIMENTS

**Date:** 25 Dec 2026
**Rule:** only change an element where evidence supports an improvement. Track
**successful stored enquiries**, never clicks or form starts. No fake scarcity,
no artificial urgency, no misleading guarantees, no unnecessary personal data.

---

## 1. The measurement prerequisite

**Analytics is disabled in production** (`NEXT_PUBLIC_ANALYTICS_DISABLED=1`) and
**intake is down**. Until `OWNER-BLOCKERS.md` §0 and §1.3 are done, no experiment
can be evaluated. Every row below is a hypothesis with no result.

---

## 2. The journeys to inspect

| Journey | What to check | Evidence needed |
|---|---|---|
| Home → service | does the first screen say what is sold and to whom | session recording, scroll depth |
| Service → enquiry | does the service page end in a real product | enquiry rate by landing page |
| Pricing → enquiry | does the published band convert or stall | enquiry rate by price page |
| Tool → enquiry | does `tool.completed` lead to `/read` | completion → enquiry rate |
| Case study → enquiry | does a study produce an enquiry | enquiry rate by study |
| Directory → enquiry | does a listing referral convert | Relay source field |

---

## 3. The experiments, in order

| # | Experiment | Hypothesis | Metric | Status |
|---|---|---|---|---|
| C1 | Put the recovery verdict on the home page | the wedge is the clearest promise | enquiry rate | not started |
| C2 | Put the published band on the service pages | price clarity reduces the first objection | enquiry rate | not started |
| C3 | End the MVP tool in `/read`, not a contact form | a written answer is a lower commitment | tool → read rate | not started |
| C4 | Add the named engineer to every technical page | a person is more trustworthy than a studio | enquiry rate | not started |
| C5 | Add the honest timezone and jurisdiction block | it answers the objection nobody else answers | enquiry rate from US/UK | not started |
| C6 | Add a recovery readiness tool | it qualifies before the call | tool → check rate | not started |

---

## 4. The confirmation experience

`/thank-you` is verified: 200, `noindex, nofollow, nocache`, no canonical, absent
from the sitemap, `Disallow` in robots. The Ads claim is single-use per
submission and fails closed.

**The open question:** with the database down, a successful enquiry is stored as
`email` rather than `database`, and the claim returns 503. That is honest, but it
means the receipt page cannot confirm a record. Fixing intake fixes this.

---

## 5. What not to do

- A fake countdown or a scarcity claim.
- A guarantee bpulse cannot honour.
- A form that asks for more than it needs.
- A change made because it looks better, not because a number moved.
- A "growth" metric that combines visitors, enquiries and clients.

---

## 6. The evidence standard

An experiment is only a result when:
- the change is live,
- the metric is measured before and after,
- the sample is stated,
- the limitations are stated.

Otherwise it is an opinion.