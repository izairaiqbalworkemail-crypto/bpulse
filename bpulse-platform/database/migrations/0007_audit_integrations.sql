-- 0007 · audit and integrations
--
-- Audit is append-only: the application role can insert and read but is
-- never granted UPDATE or DELETE, so a compromised credential cannot
-- rewrite history.

CREATE TABLE public.audit_events (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid REFERENCES public.organizations (id) ON DELETE SET NULL,
  actor_id        uuid,
  actor_kind      text NOT NULL DEFAULT 'user' CHECK (actor_kind IN ('user', 'staff', 'system', 'integration')),
  action          text NOT NULL,
  resource_type   text NOT NULL,
  resource_id     uuid,
  metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip              inet,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_events_org_idx ON public.audit_events (organization_id, created_at DESC);
CREATE INDEX audit_events_resource_idx ON public.audit_events (resource_type, resource_id, created_at DESC);

-- Integration projections. The platform keeps the last known good state
-- and marks it stale rather than pretending it is current.
CREATE TABLE public.integration_bindings (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  provider        text NOT NULL CHECK (provider IN ('kept', 'relay', 'resend')),
  external_id     text NOT NULL,
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'linked', 'stale', 'failed', 'disabled')),
  external_revision text,
  metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_sync_at    timestamptz,
  last_error      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, provider, external_id)
);

-- Processed inbound webhook events. Verifying a signature twice must not
-- run the handler twice.
CREATE TABLE public.inbound_events (
  id            uuid PRIMARY KEY DEFAULT public.uuidv7(),
  provider      text NOT NULL,
  event_key     text NOT NULL,
  event_type    text NOT NULL,
  payload       jsonb NOT NULL DEFAULT '{}'::jsonb,
  status        text NOT NULL DEFAULT 'received'
                  CHECK (status IN ('received', 'processed', 'rejected', 'failed')),
  detail        text,
  received_at   timestamptz NOT NULL DEFAULT now(),
  processed_at  timestamptz,
  UNIQUE (provider, event_key)
);
