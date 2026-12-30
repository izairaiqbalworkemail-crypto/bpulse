# Perkly architecture and completion roadmap

Prepared 30 December 2026 from the Perkly repository at
`/Users/mac/Desktop/products/pkrly.bpulse.dev`, ADRs 001–004, and a live check of
`https://perkly.bpulse.dev`. This is a backlog. It is not a rewrite, and it does
not turn payments, sponsorships or payouts on.

## Verified status

| Surface | Result on 30 December 2026 |
| --- | --- |
| `https://perkly.bpulse.dev/` | 200 |
| `/how-it-works`, `/extension`, `/community` | 200 |
| `/api/health` | 503, database unavailable |
| `/learn` | 500 |
| `/earn` | 404 |
| Chrome Web Store | not listed |
| Parent page | `/products/perkly` |
| Intended product host | `perkly.bpulse.dev` (live marketing site) |

Release state used on the parent site: **early access**.

## Architecture decision

Keep the modular monolith in ADR-0001. One Next.js application, one PostgreSQL
database, Drizzle migrations, Better Auth, a WXT extension, and shared contracts.
The ledger stays the single financial transaction boundary (ADR-0002). Ad
selection stays deterministic `rules-v1` (ADR-0003). Extension access stays
device pairing, not a password in the extension (ADR-0004).

Current layout already matches the recommended shape:

```
perkly/
  apps/web
  apps/extension
  packages/core
  packages/companion
  packages/contracts
  packages/config
  packages/ai
  packages/database
  packages/auth
  packages/integrations
```

Do not rewrite the advertising engine or the ledger in another language. A
separate worker from the same codebase is allowed later if asynchronous work
needs it, without splitting financial ownership. Extract Go or Rust only after
profiling shows a real bottleneck.

## Phase A — Safe deployment

1. Revoke the historically exposed GitHub credential. Do not push while that
   incident is unresolved. Do not print the secret.
2. Remove any embedded credential from the Git remote.
3. Preserve uncommitted landing-page improvements.
4. Review repository history and dependencies.
5. Keep `perkly.bpulse.dev` as the public host. Canonicals on the live site
   still pointed at localhost when last inspected; fix that before wider launch.
6. Connect the approved production PostgreSQL database. Confirm migrations and
   backups.
7. Isolate environments. Make `/api/health` report the real database state.
8. Leave payment, payout and live sponsorship flags disabled.

## Phase B — Trustworthy early access

Real transactional email, verified sign-up, password recovery, email change,
adult eligibility and consent, account deletion, data export, shared rate
limiting, monitoring, privacy and legal review, accurate availability copy.
Remove outdated domain references and unverified data-residency claims.

## Phase C — Real browser companion

Ship the Chrome side panel first, reusing `packages/companion`. Surfaces:
Improve, Learn, Discover, Rewards. The member types or pastes text into Perkly.
Do not read third-party conversations, cookies, passwords, browsing content or
prompt fields. No broad host permissions. No ads injected into other sites.
Local prompt improvement must work without a network request. Sponsorship stays
optional and off by default. Check current Chrome Web Store advertising and
incentive rules before release. Keep the in-page pill as a later decision.

## Phase D — Advertising engine

Keep `rules-v1`. Finish creative approval, campaign lifecycle, budget
reservation, authorization expiry, frequency limits, pacing, reporting,
scheduled settlement, risk review and reversals. Browser-reported visibility is
not proof of human attention. Test replay, fabricated events, concurrent
reservations, expired authorizations, duplicate qualification and budget
exhaustion. Campaigns stay simulated until commercial and compliance gates pass.

## Phase E — Financial correctness

Keep integer money and the double-entry ledger. Audit balanced journals,
transactional reward creation, unique entitlement, the 50/40/10 split,
largest-remainder rounding, idempotency, reversals, concurrent budget use,
provider reconciliation and reserve accounting. AI never authorises a charge,
journal or payout. Real payments and withdrawals stay off until written provider
approval, commercial terms, Pakistani regulatory and tax review, KYC/AML review
and owner sign-off. Use direct sponsorship contracts. Do not use Google-served
ads for cash-rewarded impressions.

## Phase F — Learning intelligence

Expand the deterministic improver and curated library. Add PostgreSQL full-text
search and verified resources. Profession vocabulary and learning paths come
after that. Build a synthetic evaluation set before choosing any runtime model.
Keep local rule-based improvement available. Any optional server-side model
needs a separate privacy decision, consent, disclosure, spend cap and local
fallback. Do not train on private user content.

## Phase G — Scale and certification

Profile before changing architecture. Measure public pages, auth, pairing,
prompt improvement, ad selection, impression qualification, ledger writes,
dashboard queries, settlement and advertiser reporting under concurrent load.
Prove financial invariants under concurrent writes. Document measured capacity.

## Stop line for Mission 015

Parent-site integration only. No Perkly backend rewrite, no payment activation,
no new paid infrastructure, no production deploy of this parent-site work
without explicit approval.
