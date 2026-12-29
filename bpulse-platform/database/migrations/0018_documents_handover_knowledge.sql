-- 0018 · documents, handover, knowledge authoring, journal, event relay
--
-- The rest of Gate 3. Four rules repeat through this file:
--   1. A client reaches a row only through a published, unrevoked
--      participant row on the project (same shape as 0017).
--   2. A file is never client-visible unless its scan verdict is 'clean'
--      AND the studio explicitly published the document.
--   3. Nothing is deleted. Versions supersede; withdrawal is a status.
--   4. Business events notify through the transactional outbox, never
--      through a direct send inside a request.

-- ── Documents ───────────────────────────────────────────────────────

CREATE TABLE public.documents (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  title           text NOT NULL,
  category        text NOT NULL DEFAULT 'other'
                    CHECK (category IN ('contract', 'design', 'report', 'evidence', 'handover', 'other')),
  status          text NOT NULL DEFAULT 'private'
                    CHECK (status IN ('private', 'published')),
  created_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX documents_project_idx ON public.documents (project_id, created_at DESC);

-- A version is one uploaded file. The storage key never leaves the API.
CREATE TABLE public.document_versions (
  id               uuid PRIMARY KEY DEFAULT public.uuidv7(),
  document_id      uuid NOT NULL REFERENCES public.documents (id) ON DELETE CASCADE,
  organization_id  uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  number           integer NOT NULL,
  filename         text NOT NULL,
  content_type     text NOT NULL DEFAULT 'application/octet-stream',
  byte_size        bigint NOT NULL,
  storage_key      text NOT NULL,
  checksum_sha256  text NOT NULL DEFAULT '',
  -- pending → clean | infected | failed. Anything but 'clean' keeps the
  -- bytes unreachable, for clients and staff downloads alike.
  scan_status      text NOT NULL DEFAULT 'pending'
                     CHECK (scan_status IN ('pending', 'clean', 'infected', 'failed')),
  scan_detail      text NOT NULL DEFAULT '',
  scanned_at       timestamptz,
  uploaded_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  uploaded_by_name text NOT NULL DEFAULT '',
  uploaded_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, number)
);

CREATE INDEX document_versions_document_idx
  ON public.document_versions (document_id, number DESC);
CREATE INDEX document_versions_scan_idx
  ON public.document_versions (scan_status) WHERE scan_status IN ('pending', 'failed');

-- ── Handover ────────────────────────────────────────────────────────

CREATE TABLE public.handover_items (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  area            text NOT NULL
                    CHECK (area IN ('source_code', 'hosting', 'domains', 'infrastructure',
                                    'documentation', 'services', 'responsibilities', 'instructions')),
  title           text NOT NULL,
  detail          text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'in_progress', 'done', 'not_applicable')),
  owner_name      text NOT NULL DEFAULT '',
  updated_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX handover_items_project_idx ON public.handover_items (project_id, area);

-- The client's acknowledgement: one per project, written by the client.
CREATE TABLE public.handover_confirmations (
  project_id      uuid PRIMARY KEY REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  confirmed_by    uuid REFERENCES public.users (id) ON DELETE SET NULL,
  confirmed_name  text NOT NULL DEFAULT '',
  note            text NOT NULL DEFAULT '',
  confirmed_at    timestamptz NOT NULL DEFAULT now()
);

-- ── Knowledge authoring ─────────────────────────────────────────────

ALTER TABLE public.knowledge_articles
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS knowledge_articles_project_idx
  ON public.knowledge_articles (project_id) WHERE project_id IS NOT NULL;

-- Every published shape of an article, kept forever.
CREATE TABLE public.knowledge_revisions (
  id          uuid PRIMARY KEY DEFAULT public.uuidv7(),
  article_id  uuid NOT NULL REFERENCES public.knowledge_articles (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  revision    integer NOT NULL,
  title       text NOT NULL,
  summary     text NOT NULL DEFAULT '',
  body        text NOT NULL,
  edited_by_name text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, revision)
);

-- 0015 allowed INSERT but not UPDATE by policy. Authoring needs both.
CREATE POLICY knowledge_articles_update ON public.knowledge_articles
  FOR UPDATE USING (public.bp_is_staff()) WITH CHECK (public.bp_is_staff());
CREATE POLICY knowledge_categories_update ON public.knowledge_categories
  FOR UPDATE USING (public.bp_is_staff()) WITH CHECK (public.bp_is_staff());

-- ── Journal: structured fields on project updates ───────────────────
-- An update was a title and a body. A journal entry says why, what it
-- solves, what the client can test, and what is known not to work yet.
-- All columns are nullable: an old update is still a valid entry.

ALTER TABLE public.project_updates
  ADD COLUMN IF NOT EXISTS why            text,
  ADD COLUMN IF NOT EXISTS problem        text,
  ADD COLUMN IF NOT EXISTS can_test       text,
  ADD COLUMN IF NOT EXISTS technical      text,
  ADD COLUMN IF NOT EXISTS limitations    text,
  ADD COLUMN IF NOT EXISTS next_action    text,
  ADD COLUMN IF NOT EXISTS milestone_id   uuid REFERENCES public.milestones (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deliverable_id uuid REFERENCES public.deliverables (id) ON DELETE SET NULL;

-- ── Row-level security ─────────────────────────────────────────────

ALTER TABLE public.documents              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handover_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handover_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_revisions    ENABLE ROW LEVEL SECURITY;

-- A client sees a document only when it is published and they can reach
-- the project.
CREATE POLICY documents_read ON public.documents
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND status = 'published'
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = documents.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY documents_write ON public.documents
  FOR INSERT WITH CHECK (public.bp_is_staff());
CREATE POLICY documents_update ON public.documents
  FOR UPDATE USING (public.bp_is_staff()) WITH CHECK (public.bp_is_staff());

-- A version is visible to a client only when its document is published
-- AND the scan verdict is clean. The service re-checks on download; this
-- is the second lock.
CREATE POLICY document_versions_read ON public.document_versions
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND scan_status = 'clean'
      AND EXISTS (
        SELECT 1 FROM public.documents d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = document_versions.document_id
           AND d.status = 'published'
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY document_versions_write ON public.document_versions
  FOR INSERT WITH CHECK (public.bp_is_staff());
CREATE POLICY document_versions_update ON public.document_versions
  FOR UPDATE USING (public.bp_is_staff() OR organization_id = public.bp_tenant_id())
  WITH CHECK (public.bp_is_staff() OR organization_id = public.bp_tenant_id());

CREATE POLICY handover_items_read ON public.handover_items
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = handover_items.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY handover_items_write ON public.handover_items
  FOR INSERT WITH CHECK (public.bp_is_staff());
CREATE POLICY handover_items_update ON public.handover_items
  FOR UPDATE USING (public.bp_is_staff()) WITH CHECK (public.bp_is_staff());

CREATE POLICY handover_confirmations_read ON public.handover_confirmations
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = handover_confirmations.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

-- The confirmation is the client's own act, inside their tenant.
CREATE POLICY handover_confirmations_write ON public.handover_confirmations
  FOR INSERT
  WITH CHECK (
    organization_id = public.bp_tenant_id()
    AND confirmed_by = public.bp_actor_id()
  );

CREATE POLICY knowledge_revisions_read ON public.knowledge_revisions
  FOR SELECT USING (public.bp_is_staff());
CREATE POLICY knowledge_revisions_write ON public.knowledge_revisions
  FOR INSERT WITH CHECK (public.bp_is_staff());

GRANT SELECT, INSERT, UPDATE ON public.documents              TO bpulse_app;
GRANT SELECT, INSERT, UPDATE ON public.document_versions      TO bpulse_app;
GRANT SELECT, INSERT, UPDATE ON public.handover_items         TO bpulse_app;
GRANT SELECT, INSERT         ON public.handover_confirmations TO bpulse_app;
GRANT SELECT, INSERT         ON public.knowledge_revisions    TO bpulse_app;

-- ── Outbox relay v2: route by event type ────────────────────────────
-- 0011 hardcoded every event into the message-notification job. Delivery,
-- document and handover events now flow through the same outbox, each to
-- its own job kind. Unknown event types go to a dead-letter kind so a
-- deploy gap surfaces in the job table instead of silently dropping.

CREATE OR REPLACE FUNCTION public.bp_relay_outbox(p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_moved integer := 0;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 500 THEN
    p_limit := 200;
  END IF;

  IF NOT pg_try_advisory_xact_lock(424242) THEN
    RETURN 0;
  END IF;

  WITH picked AS (
    SELECT id, organization_id, event_type, payload
      FROM outbox_events
     WHERE relayed_at IS NULL
     ORDER BY occurred_at
     LIMIT p_limit
  ), inserted AS (
    INSERT INTO platform_jobs (kind, payload)
    SELECT CASE
             WHEN p.event_type = 'message.created' THEN 'email.message_notification'
             WHEN p.event_type IN ('deliverable.submitted', 'deliverable.reviewed',
                                   'document.published', 'handover.confirmed',
                                   'update.published')
               THEN 'email.event_notification'
             ELSE 'dead.unrouted_event'
           END,
           CASE
             WHEN p.event_type = 'message.created' THEN jsonb_build_object(
               'organization_id', p.organization_id,
               'message_id',      p.payload->>'message_id',
               'conversation_id', p.payload->>'conversation_id',
               'author_name',     p.payload->>'author_name',
               'excerpt',         p.payload->>'excerpt',
               'notification_id', p.payload->>'notification_id',
               'recipient_id',    p.payload->>'recipient_id')
             ELSE jsonb_build_object(
               'organization_id', p.organization_id,
               'event_type',      p.event_type,
               'notification_id', p.payload->>'notification_id',
               'recipient_id',    p.payload->>'recipient_id')
           END
      FROM picked p
    RETURNING 1
  )
  UPDATE outbox_events o
     SET relayed_at = now()
    FROM picked p
   WHERE o.id = p.id;

  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved;
END
$$;

REVOKE ALL ON FUNCTION public.bp_relay_outbox(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_relay_outbox(integer) TO bpulse_app;
