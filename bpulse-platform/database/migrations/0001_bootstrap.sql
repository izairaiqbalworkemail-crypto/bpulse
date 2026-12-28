-- 0001 · bootstrap
--
-- Extensions, identifier generation, the transaction-local authorization
-- context and the two database roles. Everything else in this directory
-- assumes these exist.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- Case-insensitive email comparison without lower() on every lookup.
CREATE EXTENSION IF NOT EXISTS citext;

-- UUIDv7: 48-bit millisecond timestamp followed by randomness. Sortable,
-- index-friendly, and generated without a round trip to a coordination
-- service. PostgreSQL 17 has no native uuidv7(), so we provide one.
CREATE OR REPLACE FUNCTION public.uuidv7()
RETURNS uuid
LANGUAGE sql
VOLATILE
AS $$
  SELECT encode(
    set_bit(
      set_bit(
        overlay(uuid_send(gen_random_uuid())
          placing substring(int8send((floor(extract(epoch FROM clock_timestamp()) * 1000))::bigint) from 3)
          from 1 for 6),
        52, 1),
      53, 1),
    'hex')::uuid;
$$;

COMMENT ON FUNCTION public.uuidv7() IS 'UUIDv7: time-ordered, generated in-database.';

-- The authorization context is transaction-local. SET LOCAL reverts at
-- commit or rollback, so a pooled connection can never carry the previous
-- tenant or actor into the next request.
CREATE OR REPLACE FUNCTION public.bp_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION public.bp_actor_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.actor_id', true), '')::uuid
$$;

-- Staff bypass is a projection of a verified staff session, set by the
-- server and never by client input. It is defense in depth, not the
-- primary authorization boundary; the service layer rechecks every grant.
CREATE OR REPLACE FUNCTION public.bp_is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(current_setting('app.is_staff', true), 'false') = 'true'
$$;

-- Roles. The migrator owns the schema; the application connects as a
-- separate role that neither owns protected tables nor has BYPASSRLS.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bpulse_app') THEN
    CREATE ROLE bpulse_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bpulse_authenticator') THEN
    CREATE ROLE bpulse_authenticator NOLOGIN;
  END IF;
END
$$;

-- Migration ledger, managed by cmd/migrate.
CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version     text PRIMARY KEY,
  applied_at  timestamptz NOT NULL DEFAULT now(),
  checksum    text NOT NULL,
  duration_ms integer
);

COMMENT ON TABLE public.schema_migrations IS 'Applied migration versions with their SHA-256 checksum.';
