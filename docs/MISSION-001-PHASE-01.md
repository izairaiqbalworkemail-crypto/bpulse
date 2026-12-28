# MISSION 001 — Phase 01: client workspace and Kept integration

**Status:** Phase 01 implemented, demonstrated end to end in a real browser,
deployed to `https://www.bpulse.dev`, with both production databases migrated.
Two owner actions remain before the last mile is closed (email delivery and the
Kept production redeploy); they are recorded in §5.

**Release SHAs**
- `bpulse` — `35a9283` (`mission/001-client-workspace`)
- `kept` — `bd22955` (`mission/001-client-integration`)

---

## 1. Architecture decisions

1. **Two products, two databases.** bpulse keeps the enquiry, the workspace
   identity and the session. Kept keeps clients, projects and delivery. There
   is no shared database; the only connection is one authenticated HTTP
   endpoint.
2. **bpulse owns the customer identity.** `workspace_clients` is keyed by a
   normalised email address. Every enquiry writes a `submissions` row with that
   `client_id`, so history is appended, never overwritten.
3. **Passwordless, single-use email access.** A 256-bit token is emailed; only
   its SHA-256 digest is stored. It expires in 15 minutes and is deleted on
   first use. Redemption creates a 7-day `HttpOnly`, `SameSite=Lax` session
   cookie (`__Host-` prefix in production). An unknown address gets the same
   response as a known one, so the form cannot be used to enumerate customers.
4. **One intake path.** `src/lib/intake/enquiry.ts` validates and files every
   channel (`contact`, `read`, `match-email`) through the same checks:
   allow-listed fields, size limits, a honeypot, a per-IP and per-email limit,
   and idempotency on `request_id` plus a payload digest. A replay returns the
   original id and writes no second row.
5. **Signed, versioned, idempotent integration.** `POST
   /api/integrations/v1/enquiries` is authenticated by an HMAC-SHA256 over
   `method + path + key + timestamp + body`, with a five-minute clock window
   and a constant-time compare. Kept binds an external subject to exactly one
   client per organisation and records each enquiry once. It returns only the
   enquiry id, a project status and an approved representative slug.
6. **Least data on the client side.** The workspace selects only `id`,
   `created_at`, `type` and `status`. It never reads the raw payload, notes,
   read tokens, budget or staff outcomes. The Kept response cannot carry
   project names, tasks, messages, owners or evidence.
7. **Explicit client-level authorisation.** A session resolves to one
   `client_id`; every workspace query is scoped to it. Kept adds
   organisation-level RLS (`app.current_org_id`, `FORCE ROW LEVEL SECURITY`)
   and checks that the application role is neither superuser nor
   `BYPASSRLS`, so tenant isolation is enforced by the database, not the app.
8. **Private by default in search.** `/workspace` emits `X-Robots-Tag: noindex,
   nofollow, noarchive`, `Cache-Control: no-store`, `Referrer-Policy:
   no-referrer`, is `Disallow`ed in `robots.txt`, is absent from the sitemap,
   and is excluded from both analytics stacks.

---

## 2. Database migrations

### bpulse — `drizzle/0008_client_workspace.sql` (production applied)

- `workspace_clients`, `workspace_links`, `workspace_sessions`,
  `transactional_mail`.
- `submissions.client_id`, `submissions.request_digest`.
- Backfills identities for eligible enquiry types only (never applications or
  anonymous matches) and links those rows.
- Enables RLS and revokes `PUBLIC`/`anon`/`authenticated` on the workspace,
  intake, read, match and audit tables. The application connects as the table
  owner, so it is unaffected.

**Production result:** 16 identities created, 30 of 35 submissions linked; the
5 excluded are careers or anonymous/no-address rows. RLS is enabled on all
eight tables.

### kept — `drizzle/023_client_enquiries.sql` (production applied)

- Unique `(org_id,id)` and `(org_id,client_id,id)` indexes to support composite
  foreign keys.
- `integration_clients` (subject ↔ client binding), `integration_enquiries`
  (idempotent event ledger), `integration_representatives` (approved public
  slugs only).
- `FORCE ROW LEVEL SECURITY` with an `app.current_org_id` policy; `kept_app`
  gets `SELECT` and, for clients and enquiries, `INSERT` only.

---

## 3. Evidence — real browser and database

Run against a local PostgreSQL with every migration applied, the real Next.js
app, the real Kept integration endpoint, and Kept's **production** Neon
database. Screenshots are in `docs/screenshots/mission-001/`.

| # | Acceptance criterion | Result |
|---|---|---|
| 1 | First-time customer submits, verifies, accesses portal | Form → `/thank-you` → emailed link → `/workspace` shows the request. `01`, `02`, `05`. |
| 2 | Same customer submits again, returns to same workspace | Second enquiry → same session/workspace. `03`. |
| 3 | Both enquiries remain | Both rows visible for `grace@example.com`. `03`. |
| 4 | Another customer cannot access either | `ada@example.com` sees only her own enquiry `4055E9A2`. `04`. |
| 5 | Spam, replay, expired tokens | Honeypot: silent `ok`, row count unchanged. Replay: same id, `duplicate:true`, 1 row. Random and expired tokens: `400`. |
| 6 | Marketing forms, analytics, SEO intact | `/`, `/work`, `/services`, `/pricing`, `/about`, `/contact`, `/read`, `/match`, `/check` all `200`; `/workspace` `noindex`/`no-store`; robots disallows it; sitemap has 131 URLs and no workspace page. |
| 7 | Transactional email delivered | **Blocked** — see §5.1. The send path, idempotency key and webhook are implemented; Resend rejects the unverified domain. |

**Integration evidence (Kept production database):**

```
integration_clients:
  org a0000000-…-0001 | bpulse | subject 05c00d53-… | client 5843d70c-…
integration_enquiries:
  org a0000000-…-0001 | bpulse | event 4055e9a2-… | client 5843d70c-… | project NULL
```

The workspace synced this row (`POST /api/integrations/v1/enquiries 200`) and
showed `Received` / `To be assigned`. Unsigned, badly signed and stale-timestamp
calls all return `401`.

**Automated:** bpulse `307` tests and typecheck pass; kept `511` tests and
typecheck pass.

---

## 4. Production state

| Item | State |
|---|---|
| bpulse database | migration `0008` applied, backfill verified |
| kept database | migration `023` applied, integration tables empty and ready |
| bpulse Vercel | deployed from `35a9283`; `KEPT_ORIGIN`, `KEPT_INTEGRATION_KEY`, `KEPT_INTEGRATION_SECRET` set for Production |
| Production deployment | `bpulse-2jtza3l3f-zairaiqbals-projects.vercel.app`, aliased to `https://www.bpulse.dev`, `READY` |
| kept production (`https://kept.bpulse.dev`) | **still the previous release** — see §5.2 |

### Production checks (live)

| Check | Result |
|---|---|
| `GET /workspace` | `200`, `noindex, nofollow, noarchive`, `no-store`, `no-referrer` |
| `GET /api/status` | `database:true`, `redis:true`, `emailConfigured:true`, `emailDelivered:false`, `emailReason:domain_unverified`, `intake:true` |
| `POST /api/contact` | `200`, `stored:"database"`; row present with a `workspace_clients` id |
| `POST /api/workspace/request` | `202`, identical response for known and unknown addresses |
| `POST /api/workspace/verify` (minted test link) | `200`, sets `__Host-pulse-client` (Secure, HttpOnly, SameSite=Lax) |
| `GET /workspace` with that session | `200`, shows the real enquiry and `Received` |
| `robots.txt` / sitemap | `/workspace` disallowed; 0 workspace URLs in the sitemap |

All production test rows (the bpulse enquiry/client/session and the Kept
local-E2E bindings) were deleted afterwards.

---

## 5. Unresolved blockers

### 5.1 Transactional email is not delivered (owner action)

The Resend key is send-only and the sending domain is not verified:

```
Resend send failed: The notify.bpulse.dev domain is not verified.
```

`bpulse.dev` is on Cloudflare (`adelaide`/`ryan.ns.cloudflare.com`) and this
environment has no Cloudflare token. Owner steps, unchanged from
`docs/growth/OWNER-BLOCKERS.md` §0.2: in Resend add `notify.bpulse.dev`; add the
DKIM and verification records in Cloudflare without touching the Purelymail MX;
then the send path already implemented will deliver.

### 5.2 Kept production runs the previous release (owner action)

`https://kept.bpulse.dev` returns `{"error":"Unauthorized"}` from the **proxy**
for an unsigned integration call, which means it has not been redeployed with
`bd22955`. Its Vercel project is linked to a team this environment cannot
reach. To finish the integration:

1. Deploy `kept` `bd22955` to `https://kept.bpulse.dev`.
2. Set `KEPT_INTEGRATIONS` in that deployment to
   `{"bpulse":{"orgId":"a0000000-0000-0000-0000-000000000001","secret":"<the same secret as bpulse KEPT_INTEGRATION_SECRET>"}}`.
3. Redeploy bpulse so `KEPT_ORIGIN` resolves to the updated app.

### 5.3 Shared rate limiting (verified)

`/api/status` reports `redis:true` in production, so the shared limiter is
reaching Upstash. The local `.env.local` still points at an old host; only the
Vercel Production value matters and it is correct.

### 5.4 Security notes found during the audit

- The `origin` remote URL contains a live GitHub personal access token. Rotate
  it and move it to a credential helper.
- The installed Next.js versions (`16.5.3` bpulse, `16.4.3` kept) emit a CLI
  security advisory. Out of scope for Phase 01; schedule an upgrade.
