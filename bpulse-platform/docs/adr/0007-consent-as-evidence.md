# ADR-0007 · Consent is evidence, not a flag

**Status:** accepted

## Context

The specification requires separating enquiry submission, workspace consent,
email ownership verification, workspace activation and optional marketing
consent, and storing consent evidence with the terms version, source form,
timestamp and history. It also forbids inventing historical consent.

## Decision

- `consent_records` is append-only. The application role may `INSERT` and
  `SELECT` but is never granted `UPDATE` or `DELETE`.
- Every record names: subject type and id, purpose, granted boolean, document
  slug, document version, source form, IP, user agent and time.
- Purposes are distinct: `workspace_access`, `account_security`, `marketing`,
  `research`. Granting marketing never implies workspace access.
- A refusal is recorded too, because it proves the choice was offered.
- There is no backfill. Existing customers keep their identities and access,
  but no consent record is fabricated for history we cannot prove.

## Consequences

- Consent history is defensible: it shows what version was shown and when.
- "Has this person consented?" is a `latest row` query, not a column. The
  `consent.Latest` helper is the only way to ask, so the rule lives in one place.
- The append-only grant is enforced by `GRANT`, so a compromised application
  credential cannot rewrite consent history.
- Marketing and workspace consent can drift apart deliberately, and the UI must
  ask separately. The API takes them as separate fields.
