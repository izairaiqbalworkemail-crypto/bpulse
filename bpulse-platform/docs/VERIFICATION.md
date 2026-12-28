# Verification record

Everything below was run on 29 December 2026 on the author's machine. Commands
are reproducible from the repository root.

## Automated

| Check | Command | Result |
| --- | --- | --- |
| Formatting | `gofmt -l .` | clean |
| Static analysis | `go vet ./...` | clean |
| Unit tests | `go test ./services/platform/internal/...` | **25 passed** |
| Integration tests | `go test ./services/platform/tests/integration/` | **33 passed** |
| Web typecheck | `npm run typecheck` | clean |
| Web build | `npm run build` | both bundles built |
| Browser evidence | `npx playwright test --config=tests/e2e/playwright.config.ts` | **5 passed** |
| Compose file | `docker compose config` | valid |

Integration tests run against a real PostgreSQL 17 with a **separate
application role** (`bpulse_app`). The role is not the table owner and has
neither `BYPASSRLS` nor superuser, so tenancy tests exercise row-level security
as it behaves in production.

## What the integration suite proves

Tenancy:

- A tenant-scoped read returns only that tenant's rows.
- An unscoped read returns nothing, and a second scoped read is still scoped
  (no leakage across pooled connections).
- A cross-tenant `UPDATE` affects zero rows even when the id is named.
- `bpulse_app` has no `BYPASSRLS`, is not a superuser and owns no tables.
- The auth escape hatch cannot read tenant data.

Identity:

- A sign-in token works once; the second redemption is refused.
- A `GET` cannot redeem a token (no route exists).
- An unknown address produces no mail and no error.
- A tampered or expired session is rejected.
- Staff require an allowlist.

Intake:

- An enquiry without consent creates no identity, no pending registration and
  no mail.
- An enquiry with consent creates an **unverified** identity and a pending
  registration in the same transaction.
- Marketing consent does not imply workspace access.
- The consent record names the exact terms version.

Messaging:

- A message and its outbox event commit together.
- A retry with the same operation id returns the original message.
- A non-participant, a cross-tenant caller and a revoked participant are all
  refused.
- Read state is per user.
- A stale draft revision cannot overwrite a newer one.
- A closed conversation rejects sends.
- A client with valid project access sees the conversation; revoking that
  access removes it without affecting other participants.

Durability:

- A provider outage leaves the message readable and the job retryable.
- A successful send records the provider id and the recipient.
- Jobs retry with backoff and dead-letter at the limit.
- An unknown job kind dead-letters instead of spinning.
- The outbox relay promotes events exactly once.
- A job whose worker died is requeued.

HTTP:

- A public enquiry returns 201 and no session.
- Sign-in, verification, session and workspace all work end to end.
- A cross-site write is rejected with 403.
- Staff routes return 403 to a client and 401 to an anonymous caller.
- A client with a membership can resolve their workspace (regression for a
  real bug, see below).

## Browser evidence

`docs/screenshots/platform/`, captured with Chromium:

| File | Width |
| --- | --- |
| `client-today-1440.png`, `client-today-390.png` | 1440, 390 |
| `client-inbox-1440.png`, `client-inbox-390.png` | 1440, 390 |
| `studio-overview-1440.png`, `studio-overview-390.png` | 1440, 390 |
| `studio-enquiries-1440.png`, `studio-enquiries-390.png` | 1440, 390 |
| `client-signin-1440.png`, `studio-signin-1440.png` | 1440 |

These use a real seeded session, so the screens show authorised data rather
than an empty shell. They are evidence that the surfaces render; they are not
an accessibility audit, and no axe or screen-reader pass has been run.

## Bugs the verification found

Both were real and would have broken production.

1. **Every authenticated client request failed.** Resolving the request's
   organization read `organization_memberships`, which is tenant-scoped, so with
   no tenant set yet the query returned nothing. Migration `0012` adds a
   self-membership `SELECT` policy. Regression:
   `TestClientWithMembershipSeesTheirWorkspace`.

2. **A client with valid access saw an empty inbox.** The conversation list
   excluded a conversation when *any* participant row on its project was
   revoked, instead of checking the caller's own access. Regression:
   `TestListConversationsRequiresPublishedProjectAccess`.

A third issue was found in development only: the Vite proxy rewrote the `Host`
header, so the API's same-origin check rejected every browser write. The proxy
now preserves the original host. Production nginx does not rewrite it.

## Not verified

- Concurrent load at 10, 100 or 500 users.
- Cold-start latency.
- Remote database latency.
- Accessibility (automated or manual).
- Cross-browser rendering beyond Chromium.
- Any production deployment.
