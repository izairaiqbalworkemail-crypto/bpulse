-- Mission 005 — assigned engineers and the client's last visit.
--
-- Additive only.
--
-- `engagement_engineers` is the studio's assignment of people to a client
-- engagement. It is deliberately separate from `engagement_participants`, which
-- holds clients: an engineer is a studio person, a participant is a customer.
--
-- `workspace_clients.last_seen_at` is the window for "since your last visit".
-- It records when the client last opened the workspace. It does not mark
-- anything read: read state stays explicit on messages and notifications.

ALTER TABLE workspace_clients
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

CREATE TABLE IF NOT EXISTS engagement_engineers (
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  name          text NOT NULL,
  -- The public team profile slug, when the person has one.
  slug          text,
  role          text NOT NULL DEFAULT 'engineer',
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (engagement_id, name)
);

CREATE INDEX IF NOT EXISTS engagement_engineers_engagement_idx
  ON engagement_engineers(engagement_id, position);

DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['engagement_engineers'] LOOP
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
