-- Careers reads and writes use the server's database connection. Private
-- records and hiring decisions must never be accessible through the Data API.
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE gate_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON roles, applications, diagnostics, gate_events,
  career_messages, career_sessions, career_reviews FROM PUBLIC;

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format(
        'REVOKE ALL ON roles, applications, diagnostics, gate_events,
          career_messages, career_sessions, career_reviews FROM %I', r
      );
    END IF;
  END LOOP;
END $$;
