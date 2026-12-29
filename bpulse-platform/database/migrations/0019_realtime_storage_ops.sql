-- 0019 · real-time collaboration, client uploads, preferences, shared limits
--
-- Gate 3 recorded business events for email. This migration makes those
-- same occurrences durable hints for the live stream, lets a client upload
-- through the existing scan gate, and stores the operational state that
-- more than one API replica must share.

-- ── Durable workspace events ────────────────────────────────────────
-- Identifiers only. The client re-fetches authorized content. A leaked
-- payload cannot disclose a message body, a file, or a review note.

CREATE TABLE public.workspace_event_cursors (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations (id) ON DELETE CASCADE,
  seq             bigint NOT NULL DEFAULT 0
);

CREATE TABLE public.workspace_events (
  id               uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id  uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  seq              bigint NOT NULL,
  event_type       text NOT NULL,
  project_id       uuid,
  conversation_id  uuid,
  resource_type    text,
  resource_id      uuid,
  -- audience: org (members of the organization and staff), staff (studio
  -- only), user (one named person, used for membership revocation).
  audience         text NOT NULL DEFAULT 'org'
                     CHECK (audience IN ('org', 'staff', 'user')),
  audience_user_id uuid,
  occurred_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, seq)
);

CREATE INDEX workspace_events_replay_idx
  ON public.workspace_events (organization_id, seq);

ALTER TABLE public.workspace_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_event_cursors ENABLE ROW LEVEL SECURITY;

CREATE POLICY workspace_events_read ON public.workspace_events
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND (
        audience = 'org'
        OR (audience = 'user' AND audience_user_id = public.bp_actor_id())
      )
    )
  );

GRANT SELECT ON public.workspace_events TO bpulse_app;
GRANT SELECT ON public.workspace_event_cursors TO bpulse_app;

-- Emit inside the caller's transaction so a rollback never announces work
-- that did not commit. SECURITY DEFINER because the sequence table is not
-- client-writable, and pg_notify must fire with the insert.
CREATE OR REPLACE FUNCTION public.bp_emit_workspace_event(
  p_org uuid,
  p_type text,
  p_project uuid,
  p_conversation uuid,
  p_resource_type text,
  p_resource uuid,
  p_audience text,
  p_audience_user uuid
) RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq bigint;
  v_payload text;
BEGIN
  IF p_org IS NULL OR p_type IS NULL OR p_type = '' THEN
    RAISE EXCEPTION 'workspace event requires an organization and a type';
  END IF;
  IF p_audience IS NULL OR p_audience = '' THEN
    p_audience := 'org';
  END IF;
  IF p_audience NOT IN ('org', 'staff', 'user') THEN
    RAISE EXCEPTION 'unknown event audience';
  END IF;

  INSERT INTO workspace_event_cursors (organization_id, seq)
  VALUES (p_org, 1)
  ON CONFLICT (organization_id)
  DO UPDATE SET seq = workspace_event_cursors.seq + 1
  RETURNING seq INTO v_seq;

  INSERT INTO workspace_events (
    organization_id, seq, event_type, project_id, conversation_id,
    resource_type, resource_id, audience, audience_user_id
  ) VALUES (
    p_org, v_seq, p_type, p_project, p_conversation,
    p_resource_type, p_resource, p_audience, p_audience_user
  );

  v_payload := jsonb_build_object(
    'id', v_seq,
    'seq', v_seq,
    'type', p_type,
    'org', p_org,
    'project', p_project,
    'conversation', p_conversation,
    'resource_type', p_resource_type,
    'resource', p_resource,
    'audience', p_audience,
    'audience_user', p_audience_user
  )::text;

  PERFORM pg_notify('bpulse_events', v_payload);
  RETURN v_seq;
END
$$;

REVOKE ALL ON FUNCTION public.bp_emit_workspace_event(uuid, text, uuid, uuid, text, uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_emit_workspace_event(uuid, text, uuid, uuid, text, uuid, text, uuid) TO bpulse_app;

-- ── Notification preferences ────────────────────────────────────────
-- Essential security mail (sign-in, invitation, session) is never optional.
-- Project and message mail is.

CREATE TABLE public.notification_preferences (
  user_id          uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  organization_id  uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  event_type       text NOT NULL,
  email            boolean NOT NULL DEFAULT true,
  in_app           boolean NOT NULL DEFAULT true,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organization_id, event_type)
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences FORCE ROW LEVEL SECURITY;

CREATE POLICY notification_preferences_own ON public.notification_preferences
  FOR ALL
  USING (user_id = public.bp_actor_id())
  WITH CHECK (user_id = public.bp_actor_id());
CREATE POLICY notification_preferences_staff ON public.notification_preferences
  FOR SELECT USING (public.bp_is_staff());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO bpulse_app;

-- ── Shared rate limits ──────────────────────────────────────────────

CREATE TABLE public.rate_limit_buckets (
  key        text PRIMARY KEY,
  tokens     double precision NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.bp_rate_limit_allow(
  p_key text,
  p_rate double precision,
  p_burst double precision
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tokens double precision;
  v_updated timestamptz;
  v_now timestamptz := now();
  v_elapsed double precision;
BEGIN
  IF p_key IS NULL OR p_key = '' OR p_rate <= 0 OR p_burst < 1 THEN
    RETURN false;
  END IF;

  INSERT INTO rate_limit_buckets (key, tokens, updated_at)
  VALUES (p_key, p_burst, v_now)
  ON CONFLICT (key) DO NOTHING;

  SELECT tokens, updated_at INTO v_tokens, v_updated
    FROM rate_limit_buckets WHERE key = p_key FOR UPDATE;

  v_elapsed := GREATEST(EXTRACT(EPOCH FROM (v_now - v_updated)), 0);
  v_tokens := LEAST(p_burst, v_tokens + v_elapsed * p_rate);

  IF v_tokens < 1 THEN
    UPDATE rate_limit_buckets SET tokens = v_tokens, updated_at = v_now WHERE key = p_key;
    RETURN false;
  END IF;

  UPDATE rate_limit_buckets SET tokens = v_tokens - 1, updated_at = v_now WHERE key = p_key;
  RETURN true;
END
$$;

REVOKE ALL ON FUNCTION public.bp_rate_limit_allow(text, double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_rate_limit_allow(text, double precision, double precision) TO bpulse_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rate_limit_buckets TO bpulse_app;

-- ── Worker health and upload intents ────────────────────────────────

CREATE TABLE public.worker_heartbeats (
  identity    text PRIMARY KEY,
  seen_at     timestamptz NOT NULL DEFAULT now(),
  queue_ready integer NOT NULL DEFAULT 0,
  queue_dead  integer NOT NULL DEFAULT 0
);

GRANT SELECT, INSERT, UPDATE ON public.worker_heartbeats TO bpulse_app;

CREATE TABLE public.storage_upload_intents (
  storage_key     text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX storage_upload_intents_age_idx ON public.storage_upload_intents (created_at);
GRANT SELECT, INSERT, DELETE ON public.storage_upload_intents TO bpulse_app;

-- ── Client uploads ──────────────────────────────────────────────────
-- A client may add a private document on a project they participate in.
-- Clients still cannot publish. Unpublished rows stay invisible to other
-- clients; the uploader can see their own pending file.

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS uploaded_by_kind text NOT NULL DEFAULT 'staff'
    CHECK (uploaded_by_kind IN ('staff', 'client')),
  ADD COLUMN IF NOT EXISTS conversation_id uuid REFERENCES public.conversations (id) ON DELETE SET NULL;

DROP POLICY IF EXISTS documents_read ON public.documents;
CREATE POLICY documents_read ON public.documents
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND (
        status = 'published'
        OR created_by = public.bp_actor_id()
      )
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = documents.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

DROP POLICY IF EXISTS documents_write ON public.documents;
CREATE POLICY documents_write ON public.documents
  FOR INSERT
  WITH CHECK (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND created_by = public.bp_actor_id()
      AND status = 'private'
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = documents.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

DROP POLICY IF EXISTS document_versions_read ON public.document_versions;
CREATE POLICY document_versions_read ON public.document_versions
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.documents d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = document_versions.document_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published'
           AND (
             (d.status = 'published' AND document_versions.scan_status = 'clean')
             OR d.created_by = public.bp_actor_id()
           )
      )
    )
  );

DROP POLICY IF EXISTS document_versions_write ON public.document_versions;
CREATE POLICY document_versions_write ON public.document_versions
  FOR INSERT
  WITH CHECK (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND uploaded_by = public.bp_actor_id()
      AND EXISTS (
        SELECT 1 FROM public.documents d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = document_versions.document_id
           AND d.created_by = public.bp_actor_id()
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE TABLE public.message_attachments (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  message_id      uuid NOT NULL REFERENCES public.messages (id) ON DELETE CASCADE,
  document_id     uuid NOT NULL REFERENCES public.documents (id) ON DELETE CASCADE,
  version_id      uuid NOT NULL REFERENCES public.document_versions (id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, version_id)
);

ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_attachments FORCE ROW LEVEL SECURITY;

CREATE POLICY message_attachments_read ON public.message_attachments
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.messages m
          JOIN public.conversation_participants cp ON cp.conversation_id = m.conversation_id
         WHERE m.id = message_attachments.message_id
           AND cp.user_id = public.bp_actor_id())
    )
  );

CREATE POLICY message_attachments_write ON public.message_attachments
  FOR INSERT
  WITH CHECK (
    organization_id = public.bp_tenant_id()
    AND EXISTS (
      SELECT 1 FROM public.messages m
       WHERE m.id = message_attachments.message_id
         AND m.author_id = public.bp_actor_id())
  );

GRANT SELECT, INSERT ON public.message_attachments TO bpulse_app;

-- Organization storage quota, in bytes. Null means the configured default.
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS storage_quota_bytes bigint;

-- Quota must count every version in the organization, including rows the
-- current caller cannot see. The function returns a number, never a row.
CREATE OR REPLACE FUNCTION public.bp_org_storage_used(p_org uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(sum(byte_size), 0)
    FROM document_versions
   WHERE organization_id = p_org
     AND (
       public.bp_is_staff()
       OR p_org = public.bp_tenant_id()
     )
$$;

REVOKE ALL ON FUNCTION public.bp_org_storage_used(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_org_storage_used(uuid) TO bpulse_app;
