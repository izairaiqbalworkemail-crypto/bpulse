-- Mission 003 — durable client workspace.
--
-- Additive only: one column, two tables, one sequence. Nothing is dropped,
-- renamed or destructively backfilled. Kept stays authoritative for delivery;
-- this is a local, client-safe cache of exactly what the client may see.
--
-- The workspace reads this projection and never calls Kept while rendering, so
-- a Kept outage cannot turn a page load into a dependency. Synchronization is
-- durable work in client_sync_queue, processed outside the request path.

-- A verified display name for a personal welcome. Written once at intake from
-- the enquiry's own name field; the workspace never reads the raw payload.
ALTER TABLE workspace_clients ADD COLUMN IF NOT EXISTS display_name text;

-- The projection. Only approved fields cross the seam: a project status string
-- and an approved public representative slug. Never names, notes, tasks,
-- messages, owner ids or evidence.
CREATE TABLE IF NOT EXISTS client_project_view (
  submission_id  uuid PRIMARY KEY,
  client_id      uuid NOT NULL,
  status         text,
  representative text,
  -- Monotonic ordering guard: a stale observation may never overwrite a newer
  -- one. Filled from client_project_view_version at fetch start.
  source_version bigint NOT NULL DEFAULT 0,
  -- Sync health, kept separate from the business status. 'failed' means the
  -- last good values are still shown and the queue is backing off.
  sync_state     text NOT NULL DEFAULT 'pending'
                 CHECK (sync_state IN ('pending', 'synced', 'failed')),
  synced_at      timestamptz,
  updated_at     timestamptz NOT NULL DEFAULT now(),
  -- Ownership is enforced by the database, not the application: a row can only
  -- exist for a submission owned by the same client.
  FOREIGN KEY (client_id, submission_id)
    REFERENCES submissions(client_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS client_project_view_client_idx
  ON client_project_view(client_id, updated_at DESC);

CREATE SEQUENCE IF NOT EXISTS client_project_view_version;

-- Durable pending work. The primary key is the idempotency key: enqueueing the
-- same submission twice is a no-op. attempts + next_attempt_at implement
-- bounded retries with exponential backoff.
CREATE TABLE IF NOT EXISTS client_sync_queue (
  submission_id   uuid PRIMARY KEY,
  client_id       uuid NOT NULL,
  attempts        integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_attempt_at timestamptz,
  -- A reason class only ('unreachable', 'unauthorized', 'rejected'), never a
  -- payload, secret or client detail.
  last_error      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (client_id, submission_id)
    REFERENCES submissions(client_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS client_sync_queue_due_idx
  ON client_sync_queue(next_attempt_at) WHERE attempts < 5;

-- Same posture as 0008/0009: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['client_project_view','client_sync_queue'] LOOP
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
