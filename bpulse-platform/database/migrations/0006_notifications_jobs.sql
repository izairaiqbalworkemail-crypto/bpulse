-- 0006 · notifications, delivery and jobs
--
-- Three separate facts: an in-app notice exists, an email was attempted,
-- and the provider reported a final state. Conflating them is how a mail
-- outage silently becomes a lost message.

CREATE TABLE public.notifications (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  kind            text NOT NULL
                    CHECK (kind IN ('message', 'deliverable', 'update', 'decision', 'milestone', 'invitation', 'system')),
  title           text NOT NULL,
  body            text,
  href            text,
  -- The resource this notice points at. Resolved again on every read so a
  -- revoked grant makes the notice inert rather than a back door.
  resource_type   text,
  resource_id     uuid,
  read_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX notifications_user_idx ON public.notifications (user_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON public.notifications (user_id, created_at DESC) WHERE read_at IS NULL;

-- Delivery states are the provider's vocabulary, not ours. "queued" and
-- "accepted" are not delivery.
CREATE TABLE public.email_deliveries (
  id                  uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id     uuid REFERENCES public.organizations (id) ON DELETE SET NULL,
  notification_id     uuid REFERENCES public.notifications (id) ON DELETE SET NULL,
  message_id          uuid REFERENCES public.messages (id) ON DELETE SET NULL,
  template            text NOT NULL,
  recipient           text NOT NULL,
  subject             text NOT NULL,
  provider            text NOT NULL DEFAULT 'resend',
  provider_message_id text,
  status              text NOT NULL DEFAULT 'queued'
                        CHECK (status IN ('queued', 'accepted', 'delivered', 'delayed', 'bounced', 'complained', 'failed', 'suppressed')),
  attempts            integer NOT NULL DEFAULT 0,
  last_error          text,
  sent_at             timestamptz,
  final_at            timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX email_deliveries_status_idx ON public.email_deliveries (status, created_at);
CREATE INDEX email_deliveries_provider_idx ON public.email_deliveries (provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX email_deliveries_message_idx ON public.email_deliveries (message_id) WHERE message_id IS NOT NULL;

-- The transactional outbox. The publishing transaction writes here; the
-- relay moves rows to jobs. Two tables instead of one, because "must be
-- emailed" and "is being emailed" have different retry semantics.
CREATE TABLE public.outbox_events (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid REFERENCES public.organizations (id) ON DELETE SET NULL,
  aggregate_type  text NOT NULL,
  aggregate_id    uuid NOT NULL,
  event_type      text NOT NULL,
  payload         jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Same aggregate, same event type, same key: at most one row. This is
  -- what makes a retried transaction idempotent end to end.
  idempotency_key text NOT NULL UNIQUE,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  relayed_at      timestamptz
);

CREATE INDEX outbox_pending_idx ON public.outbox_events (occurred_at) WHERE relayed_at IS NULL;

-- The job queue. Postgres-backed, claimed with SKIP LOCKED so many workers
-- can run without a coordination service.
CREATE TABLE public.platform_jobs (
  id           uuid PRIMARY KEY DEFAULT public.uuidv7(),
  kind         text NOT NULL,
  payload      jsonb NOT NULL DEFAULT '{}'::jsonb,
  state        text NOT NULL DEFAULT 'ready'
                 CHECK (state IN ('ready', 'running', 'retry_wait', 'succeeded', 'dead')),
  attempts     integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 6,
  run_at       timestamptz NOT NULL DEFAULT now(),
  locked_at    timestamptz,
  locked_by    text,
  last_error   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz
);

CREATE INDEX platform_jobs_claim_idx
  ON public.platform_jobs (run_at)
  WHERE state IN ('ready', 'retry_wait');
CREATE INDEX platform_jobs_state_idx ON public.platform_jobs (state, created_at);

-- Idempotent dispatch: one email per (notification, channel).
CREATE UNIQUE INDEX email_deliveries_once_idx
  ON public.email_deliveries (notification_id)
  WHERE notification_id IS NOT NULL;
