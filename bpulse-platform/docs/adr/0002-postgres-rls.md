# ADR-0002 · Row-level security with a separate application role

**Status:** accepted

## Context

Every tenant-owned row must be unreachable by another tenant even if a query
forgets its `WHERE organization_id = …`. The specification requires RLS as
defense in depth, forbids the application role from owning protected tables or
holding `BYPASSRLS`, and requires transaction-local authorization context with
no leakage across pooled connections.

## Decision

- Two roles. Migrations run as `bpulse_migrator`, which owns the schema. The
  application connects as `bpulse_app`, which owns nothing, is not a superuser
  and has `NOBYPASSRLS`.
- Every tenant table carries `organization_id`. Policies compare it to
  `current_setting('app.tenant_id')`.
- The context is set with `set_config(..., is_local => true)` inside a
  transaction, so it cannot survive a commit or leak to the next request on a
  pooled connection.
- `app.is_staff` unlocks cross-tenant reads for verified staff and for
  infrastructure (relay, worker). `app.auth_mode` unlocks **only** the identity
  tables, never tenant data.
- Policies are **not** `FORCE`d. `FORCE` would block the owner, which is what
  the `SECURITY DEFINER` intake and invitation functions need. The application
  role is not the owner, so RLS applies to it either way.

## Consequences

- A missing `WHERE` clause on a tenant table returns nothing rather than
  everything. That converts a class of bugs from data leaks into empty screens.
- Two narrow escape hatches exist and are named. `auth_mode` cannot read
  projects, messages or documents; a test asserts this.
- Staff and infrastructure bypass tenant filtering by design. They are
  processes and verified sessions, not user input, and the service layer still
  rechecks each grant.
- Public intake cannot use `RETURNING` on `enquiries`, because `RETURNING` is
  subject to `SELECT` policies and the intake role may not read enquiries. It
  goes through `bp_insert_enquiry`, a `SECURITY DEFINER` function.
