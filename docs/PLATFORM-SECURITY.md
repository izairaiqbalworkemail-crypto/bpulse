# PLATFORM SECURITY

**Scope:** the client platform added in Mission 005. The existing studio session
model, the intake path and the public site are unchanged.

---

## 1. The rule

A client may read an engagement only when an **active membership** in its
organization, an explicit **participant row** on the engagement, and
**published** visibility all hold. The rule lives in one function,
`accessibleEngagement`, and every client query that touches an engagement passes
through it.

Membership is never granted by email domain. `addParticipant` is the only write
path; it requires a studio session and records an audit event.

A project the client cannot see returns the not-found UI, not a 403 and not an
empty page. The response body contains no project data.

---

## 2. Isolation, tested

`src/lib/platform/access.integration.test.ts` breaks each condition in turn:

| Case | Expected | Result |
|---|---|---|
| Owner participant | allowed | PASS |
| Another client's engagement | denied | PASS |
| Member of the organization, not a participant | denied | PASS |
| Participant without a membership | denied | PASS |
| Internal engagement, even for its owner | denied | PASS |
| Revoked membership | denied immediately | PASS |
| Bulk check with one disallowed id | false | PASS |
| Malformed identifier | denied without a query | PASS |

The browser suite repeats the isolation check against a rendered page: a second
client opening the first client's project sees no project name and no delivery
title.

---

## 3. Publication is explicit

| Content | Client-visible only when |
|---|---|
| Update | `status IN ('published','corrected')` |
| Decision | `status = 'published'` |
| Article | `status = 'published'` |
| Document | `status = 'available'` |
| Engagement | `visibility = 'published'` |

Draft, review and withdrawn rows exist for the studio and are excluded in SQL,
not hidden in a template. The browser suite asserts that a seeded draft update
and a seeded internal note never appear in the client's HTML.

---

## 4. Delivery decisions

An approval references one exact version.

| Guard | How |
|---|---|
| Authorization | `getClientDeliverableVersion` before any write |
| Concurrency | `SELECT … FOR UPDATE` on the version row |
| Superseded work | The latest version must equal the decided version |
| Double decision | An approved version refuses a second decision |
| Withdrawn work | A withdrawn version cannot be decided |
| Changes requested | A note of at least 10 characters is required |

`src/lib/platform/decide.integration.test.ts` covers each guard.

---

## 5. Private files

| Control | Implementation |
|---|---|
| No public path | Bytes live outside `public/`; the route streams them |
| Server-side authorization | `currentClient()` + `accessibleEngagement()` on every download |
| Status gate | Only `available` documents are listed or served |
| Quarantine by default | A new upload is `quarantined`; a studio member clears it |
| Key safety | Generated UUID key; the client filename is never used |
| Traversal | `../`, absolute paths and keys outside the root are refused |
| Type policy | An allow-list of extensions; executables are refused |
| Size limit | 25 MB, enforced at the route and in storage |
| Download headers | `Content-Disposition: attachment`, `nosniff`, `no-store` |
| Revocation | A revoked document is removed from the client view and its bytes deleted |
| Audit | Upload, clear and revoke each append an event |

Malware scanning is **not available** in this environment. That is why the
default is quarantine and why clearing is a separate, audited action.

---

## 6. Notifications

The in-app record is written first and unconditionally for every eligible
recipient. Email is a best-effort follow-up whose outcome is recorded on the row.

| Case | Behaviour |
|---|---|
| Provider down | Record kept, `delivery = 'failed'`, action unaffected |
| Optional preference off | Record kept, `delivery = 'not_sent'`, no email |
| Security or account kind | Never suppressed |
| Malformed recipient id | Ignored |

`src/lib/platform/notify.integration.test.ts` covers each case.

A notification email never includes a private message body. It carries a short
summary and a link to authorized content.

---

## 7. Session and request hardening

| Control | Where |
|---|---|
| Studio session | HMAC-signed, allow-listed email, 30-minute expiry |
| Client session | Opaque 64-hex token, SHA-256 digest stored, 7-day expiry |
| Single-use link | Deleted and exchanged in one transaction |
| Rate limit | Per-route, per-IP, on every `/api/*` request |
| Audit | Every admin read and every write appends an event; IP is hashed |
| CSRF | Same-origin checks on the workspace endpoints |
| Cookies | `HttpOnly`, `SameSite=Lax` (client) / `Strict` (studio), `Secure` in production |
| Private cache | `no-store` on every workspace and admin response |

In development the studio cookie uses a plain name because a browser rejects
the `__Host-` prefix over plain HTTP. Production keeps the prefix. The client
cookie already worked this way.

---

## 8. What was checked and what was not

| Check | State |
|---|---|
| Cross-client project access | PASS, automated |
| Draft and internal content leakage | PASS, automated in the browser |
| Delivery decision concurrency | PASS, automated |
| Document traversal | PASS, unit |
| Notification suppression | PASS, automated |
| Penetration test | NOT TESTED |
| Dependency audit | NOT TESTED in this mission |
| Malware scanning | BLOCKED, no scanner available |
| Object storage authorization at rest | BLOCKED, no bucket configured |

---

## 9. Secrets

No secret is stored in the client platform tables. `handover_items.credential_ref`
holds a pointer to the studio's credential manager, never a password or a key.
No production credential appears in source control, and no secret is printed by
the migration or seed scripts.
