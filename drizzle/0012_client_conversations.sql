-- Mission 004 — two-way conversations on a client request.
--
-- Additive only. `client_replies` already stores every published studio reply
-- and is preserved: it becomes the single message store for the conversation
-- in both directions. A row's `sender_type` says whether the studio or the
-- client wrote it, so no message is copied and no history is duplicated.
--
-- The conversation is owned by a submission and scoped by client_id. Both new
-- objects carry the composite foreign key to submissions(client_id, id), so a
-- message or conversation can never belong to another client.

-- Which side wrote the message. Every existing row is a studio reply.
ALTER TABLE client_replies
  ADD COLUMN IF NOT EXISTS sender_type text NOT NULL DEFAULT 'studio';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'client_replies_sender_type_check'
  ) THEN
    ALTER TABLE client_replies
      ADD CONSTRAINT client_replies_sender_type_check
      CHECK (sender_type IN ('studio', 'client'));
  END IF;
END
$$;

-- When the recipient read it. Null means the other side has not read it yet.
ALTER TABLE client_replies ADD COLUMN IF NOT EXISTS read_at timestamptz;

-- A client message has no subject. Existing replies keep theirs.
ALTER TABLE client_replies ALTER COLUMN subject DROP NOT NULL;

-- Client messages arrive through the portal.
ALTER TABLE client_replies DROP CONSTRAINT IF EXISTS client_replies_channel_check;
ALTER TABLE client_replies
  ADD CONSTRAINT client_replies_channel_check
  CHECK (channel IN ('email', 'note', 'portal'));

-- Unread lookups: studio messages a client has not read, and client messages
-- staff have not read.
CREATE INDEX IF NOT EXISTS client_replies_unread_idx
  ON client_replies(client_id, sender_type, submission_id)
  WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS client_replies_thread_idx
  ON client_replies(submission_id, created_at, id);

-- One conversation per request: its lifecycle state and last activity.
CREATE TABLE IF NOT EXISTS client_conversations (
  submission_id   uuid PRIMARY KEY,
  client_id       uuid NOT NULL,
  status          text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  last_message_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (client_id, submission_id)
    REFERENCES submissions(client_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS client_conversations_client_idx
  ON client_conversations(client_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS client_conversations_status_idx
  ON client_conversations(status, updated_at DESC);

-- Preserve the Mission 002 conversations that already exist: one row per
-- submission that has a published reply, with its last activity.
INSERT INTO client_conversations (submission_id, client_id, status, last_message_at, created_at, updated_at)
SELECT submission_id, client_id, 'open', max(created_at), min(created_at), max(created_at)
FROM client_replies
GROUP BY submission_id, client_id
ON CONFLICT (submission_id) DO NOTHING;

-- Same posture as 0008–0010: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['client_conversations'] LOOP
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
