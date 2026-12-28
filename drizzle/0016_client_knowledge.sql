-- Mission 005 — documents, decisions, knowledge, handover and notifications.
--
-- Additive only.
--
-- Files: `project_documents` records metadata only. Bytes live in private
-- object storage under `storage_key`, never in `public/`. A document is
-- `available` only after its upload is validated; `quarantined` means the scan
-- has not cleared it and no client may read it.
--
-- Knowledge: an article with a null `engagement_id` is studio-wide and may be
-- published to every client. An article with an engagement is scoped to it.
-- Internal notes are a separate column and are never selected for a client.
--
-- Notifications: a stored record of what the client was told, independent of
-- whether the email arrived. `delivery` says what happened to the email, so an
-- outage never loses the in-app record.

CREATE TABLE IF NOT EXISTS project_documents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  deliverable_id uuid REFERENCES deliverables(id) ON DELETE SET NULL,
  name          text NOT NULL,
  category      text NOT NULL DEFAULT 'general'
                CHECK (category IN ('general', 'deliverable', 'design', 'document', 'source', 'handover')),
  storage_key   text NOT NULL,
  byte_size     bigint NOT NULL DEFAULT 0,
  mime_type     text NOT NULL DEFAULT 'application/octet-stream',
  checksum      text,
  version       integer NOT NULL DEFAULT 1,
  uploaded_by   text,
  -- available: safe to read. quarantined: not scanned yet, unreadable.
  -- revoked: deliberately withdrawn.
  status        text NOT NULL DEFAULT 'quarantined'
                CHECK (status IN ('available', 'quarantined', 'revoked')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  revoked_at    timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS project_documents_storage_idx
  ON project_documents(storage_key);
CREATE INDEX IF NOT EXISTS project_documents_engagement_idx
  ON project_documents(engagement_id, category, created_at DESC);

CREATE TABLE IF NOT EXISTS decision_records (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  decision      text NOT NULL,
  problem       text,
  alternatives  text,
  rationale     text,
  impact        text,
  tradeoffs     text,
  owner_name    text,
  decided_at    timestamptz,
  status        text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS decision_records_engagement_idx
  ON decision_records(engagement_id, decided_at DESC) WHERE status = 'published';

CREATE TABLE IF NOT EXISTS knowledge_articles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Null means studio-wide, readable by every client.
  engagement_id uuid REFERENCES engagements(id) ON DELETE CASCADE,
  slug          text NOT NULL,
  title         text NOT NULL,
  category      text NOT NULL DEFAULT 'guide'
                CHECK (category IN ('guide', 'how_to', 'reference', 'release', 'maintenance', 'question')),
  body          text NOT NULL,
  -- Studio-only working notes. Never selected for a client.
  internal_note text,
  status        text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  updated_by    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS knowledge_articles_published_idx
  ON knowledge_articles(engagement_id, category, title) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS knowledge_articles_slug_idx
  ON knowledge_articles(slug);

CREATE TABLE IF NOT EXISTS handover_items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  area          text NOT NULL
                CHECK (area IN ('repository', 'hosting', 'domain', 'accounts', 'database',
                                'documentation', 'third_party', 'deployment', 'maintenance', 'issues')),
  label         text NOT NULL,
  owner_party   text,
  status        text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'in_progress', 'transferred', 'not_applicable')),
  instructions  text,
  -- A pointer to the studio's credential manager. Never a password or a key.
  credential_ref text,
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS handover_items_engagement_idx
  ON handover_items(engagement_id, position);

CREATE TABLE IF NOT EXISTS client_notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  kind        text NOT NULL
              CHECK (kind IN ('message', 'update', 'deliverable', 'approval', 'changes_requested',
                              'milestone', 'decision', 'security', 'account')),
  title       text NOT NULL,
  body        text,
  href        text,
  read_at     timestamptz,
  -- Whether the email arrived. The in-app row exists regardless.
  delivery    text NOT NULL DEFAULT 'pending'
              CHECK (delivery IN ('pending', 'sent', 'failed', 'not_sent')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS client_notifications_client_idx
  ON client_notifications(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS client_notifications_unread_idx
  ON client_notifications(client_id, created_at DESC) WHERE read_at IS NULL;

-- Per-kind opt-in. A missing row means the default: on for essential kinds,
-- off for optional ones. Essential kinds are never suppressed.
CREATE TABLE IF NOT EXISTS notification_preferences (
  client_id uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  kind      text NOT NULL,
  enabled   boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (client_id, kind)
);

-- Same posture as 0008–0015: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'project_documents',
    'decision_records',
    'knowledge_articles',
    'handover_items',
    'client_notifications',
    'notification_preferences'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END
$$;
