-- Run with the existing migration runner, as the application table owner.
CREATE TABLE IF NOT EXISTS workspace_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz
);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES workspace_clients(id);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS request_digest text;
CREATE INDEX IF NOT EXISTS submissions_client_time ON submissions(client_id, created_at DESC, id);

-- Only index the existing enquiry types. Never backfill applications or anonymous matches.
WITH eligible AS (
  SELECT id, lower(btrim(email)) AS address FROM submissions
  WHERE client_id IS NULL AND type IN
    ('contact','project-enquiry','mission-builder','second-chair','direct','pulse-check',
     'start','rescue','work','about','read','check-intake','match-email')
    AND length(btrim(email)) <= 254
    AND btrim(email) ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
), identities AS (
  INSERT INTO workspace_clients(email) SELECT DISTINCT address FROM eligible
  ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id,email
)
UPDATE submissions s SET client_id=c.id FROM eligible e JOIN identities c ON c.email=e.address
WHERE s.id=e.id;

CREATE TABLE IF NOT EXISTS workspace_links (
  digest text PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS workspace_links_expiry ON workspace_links(expires_at);
CREATE TABLE IF NOT EXISTS workspace_sessions (
  digest text PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS workspace_sessions_expiry ON workspace_sessions(expires_at);

CREATE TABLE IF NOT EXISTS transactional_mail (
  provider_id text PRIMARY KEY,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  outcome text NOT NULL DEFAULT 'accepted' CHECK (outcome IN ('accepted','delivered','failed')),
  event_at timestamptz
);

-- No PostgREST access. Server connections run as owner, never with a browser JWT.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['workspace_clients','workspace_links','workspace_sessions',
    'transactional_mail','submissions','reads','match_events','ops_audit_log'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON %I FROM PUBLIC',t);
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT FROM pg_roles WHERE rolname=r) THEN
        EXECUTE format('REVOKE ALL ON %I FROM %I',t,r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
