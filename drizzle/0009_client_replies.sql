-- Mission 002 — client-visible replies.
--
-- Additive only. A published reply is stored before the email is attempted, so
-- a mail outage never loses what the client is allowed to read.
--
-- The composite foreign key ties a reply to a submission owned by the same
-- client. submissions.client_id is nullable for careers and anonymous matches,
-- so those rows can never receive a reply (the FK cannot be satisfied).

CREATE TABLE IF NOT EXISTS client_replies (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  submission_id uuid NOT NULL,
  client_id     uuid NOT NULL,
  author        text NOT NULL,
  subject       text NOT NULL,
  body          text NOT NULL,
  channel       text NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'note')),
  delivery      text NOT NULL DEFAULT 'pending' CHECK (delivery IN ('pending', 'sent', 'failed')),
  sent_at       timestamptz
);

-- Required by the composite foreign key below; also serves the workspace
-- query that lists a client's submissions newest first.
CREATE UNIQUE INDEX IF NOT EXISTS submissions_client_pair ON submissions(client_id, id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'client_replies_submission_client_fk'
  ) THEN
    ALTER TABLE client_replies
      ADD CONSTRAINT client_replies_submission_client_fk
      FOREIGN KEY (client_id, submission_id)
      REFERENCES submissions(client_id, id)
      ON DELETE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS client_replies_submission_idx
  ON client_replies(submission_id, created_at DESC);
CREATE INDEX IF NOT EXISTS client_replies_client_idx
  ON client_replies(client_id, created_at DESC);

-- Same posture as migration 0008: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['client_replies'] LOOP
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
