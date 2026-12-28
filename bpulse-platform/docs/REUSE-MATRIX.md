# Reuse matrix

What the platform takes from the legacy application, what it replaces, and what
it deliberately leaves alone.

## Reused as-is (concept, copy, or contract)

| Item | Legacy source | How it is reused |
| --- | --- | --- |
| Enquiry intake contract | `src/lib/workspace/kept.ts`, `src/app/api/enquiries` | Field names and validation rules carried over, so a form that works today keeps working. |
| Attribution fields | migration `0011` | `landing_path`, `referrer_host`, `campaign` are reproduced exactly. |
| Client access rule | `src/lib/platform/access.ts` | Active membership **and** an explicit participant row **and** `visibility = 'published'`. Same three conditions, now enforced in SQL as well as in Go. |
| Single-use link semantics | `src/lib/workspace/security.ts` | One redemption, short expiry, no GET redemption. Reimplemented, not copied. |
| Approval against an exact version | `src/lib/platform/admin-actions.ts` | Reserved for Gate 3; the rule is recorded here so it is not lost. |
| Email retry policy | `src/lib/workspace/mail.ts` | Transient-only, bounded exponential backoff. Same policy, now on a durable queue instead of an in-request retry. |
| Notification-before-email ordering | `src/lib/platform/**` | The in-app record is written first; the email outcome is recorded separately. Same invariant. |
| Quote and tone of system copy | `src/content/**`, `docs/FOUNDER-OPERATING-GUIDE.md` | Sign-in and invitation emails reuse the existing voice. No new claims. |

## Replaced

| Item | Why |
| --- | --- |
| Next.js server components reaching the database | The frontend must never talk to the database. Every read goes through `/api/v1`. |
| Drizzle ORM queries | Explicit SQL with `pgx`, so query behaviour is visible. See ADR-0006. |
| In-request email sending | Durable outbox plus worker. A mail outage must not lose a message. |
| Per-route authorization helpers | One `authorize` per domain, plus RLS as a second boundary. |
| Cookie session validation by database lookup only | HMAC-signed session plus a digest lookup, so revocation still works and a database leak does not yield a usable token. |
| In-memory rate limiting only | Still in-process (documented limit), but now applied per address **and** per source. |

## Deliberately not touched

| Item | Reason |
| --- | --- |
| The marketing site | It is live, indexed and ranked. This mission does not change it. |
| `www.bpulse.dev` SEO routes | Preserved. The platform is served from `app.bpulse.dev`. |
| Kept | Owns internal execution. Joined by HTTP, never by a shared table. |
| Relay | Owns acquisition intelligence. Same. |
| Purelymail inbound | Preserved. Reply-by-email is not implemented; inbound is a Gate 4 certification item. |
| Existing customer records | Not migrated in this mission. See `MIGRATION-MAPPING.md`. |

## Known overlap to resolve before cutover

These are real duplications between the legacy app and the platform. They must
be resolved with one authoritative owner before both run against production
data.

| Overlap | Proposed owner |
| --- | --- |
| Enquiry storage | Platform (`enquiries`), once cutover is approved. Until then the legacy table is authoritative. |
| Notification records | Platform. The legacy table becomes read-only history. |
| Sign-in links | Platform. The legacy flow is retired at cutover, not run in parallel. |
| File storage | Undecided. The legacy local directory cannot be the production store; Gate 4 must choose object storage and re-point keys. |
