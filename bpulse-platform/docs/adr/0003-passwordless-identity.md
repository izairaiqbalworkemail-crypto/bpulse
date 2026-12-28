# ADR-0003 · Passwordless identity with single-use, purpose-bound tokens

**Status:** accepted

## Context

The specification requires passwordless customer login, single-use tokens,
session revocation, staff allowlisting, and protection against email security
scanners that prefetch links. It also requires that a GET never redeem a token.

## Decision

- A credential is a 32-byte random token. The database stores only its SHA-256
  digest, so a database read cannot produce a working link.
- Credentials carry a `purpose` (`sign_in`, `invitation`, `recovery`, `reauth`)
  and a short expiry (15 minutes for sign-in, 7 days for an invitation).
- Redemption is a `POST /api/v1/auth/verify`. A `GET` cannot redeem anything;
  there is no GET route at all.
- Consumption is conditional (`WHERE consumed_at IS NULL AND expires_at > now()`)
  and checked again by `RowsAffected`, so two concurrent redemptions cannot both
  succeed.
- Sessions are `payload.signature` HMAC tokens. The database stores the digest
  of the full token, plus revocation and device metadata, so revocation works
  and a database leak still does not yield a usable session.
- An unknown address is silently ignored: no mail, no error, same status code.
- Staff addresses must appear in `STAFF_ALLOWLIST`; an empty allowlist admits
  nobody.

## Consequences

- A token in transit is a liability for 15 minutes. That is the point.
- Email scanners can fetch the link as often as they like without spending it.
- The session cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production.
  State-changing requests also require a same-origin check, so there is no CSRF
  token to leak through a referrer.
- Passwordless means no password database to breach, and no password reset flow
  to get wrong. It also means sign-in depends on email, which is why delivery
  is recorded and retried.
