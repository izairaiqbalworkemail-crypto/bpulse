-- One customer per request. Reply targets cannot cross a customer or thread.
ALTER TABLE conversation_messages
  ADD COLUMN reply_to uuid,
  ADD COLUMN client_saved boolean NOT NULL DEFAULT false,
  ADD COLUMN client_acknowledged boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT message_thread_unique UNIQUE(client_id, submission_id, id),
  ADD CONSTRAINT message_no_self_reply CHECK (reply_to IS DISTINCT FROM id),
  ADD CONSTRAINT message_reply_thread FOREIGN KEY(client_id, submission_id, reply_to)
    REFERENCES conversation_messages(client_id, submission_id, id);
CREATE INDEX message_saved_idx ON conversation_messages(client_id, created_at DESC)
  WHERE client_saved;

-- Each editor gets a UUID, so concurrent tabs cannot overwrite another draft.
CREATE TABLE workspace_message_drafts (
  id uuid PRIMARY KEY,
  client_id uuid NOT NULL,
  submission_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  reply_to uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(client_id, submission_id) REFERENCES submissions(client_id,id) ON DELETE CASCADE,
  FOREIGN KEY(client_id, submission_id, reply_to) REFERENCES conversation_messages(client_id,submission_id,id) ON DELETE CASCADE
);
CREATE INDEX workspace_draft_thread ON workspace_message_drafts(client_id, submission_id, updated_at DESC);
ALTER TABLE workspace_message_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON workspace_message_drafts FROM PUBLIC;
DO $$ DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname=r) THEN
      EXECUTE format('REVOKE ALL ON workspace_message_drafts FROM %I',r);
    END IF;
  END LOOP;
END $$;
