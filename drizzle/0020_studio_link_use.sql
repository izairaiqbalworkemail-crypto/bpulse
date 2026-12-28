-- Keep only digests of redeemed staff links until they expire.
CREATE TABLE studio_link_uses (
  digest text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE INDEX studio_link_uses_expiry ON studio_link_uses(expires_at);
ALTER TABLE studio_link_uses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON studio_link_uses FROM PUBLIC;
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON studio_link_uses FROM %I', r);
    END IF;
  END LOOP;
END $$;
