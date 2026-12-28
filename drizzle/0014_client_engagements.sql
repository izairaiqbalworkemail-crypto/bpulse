-- Mission 005 — client organizations, memberships and engagements.
--
-- Additive only. Every new table is new; nothing existing is altered, renamed or
-- dropped, so a rollback is a drop of these tables and nothing else.
--
-- The seam this respects:
--   * bpulse owns client identity, access and the client-facing surface.
--   * Kept owns delivery. An engagement may reference a Kept project by an
--     opaque `kept_project_ref`, which is studio-side only and is never selected
--     for a client.
--
-- Authorization shape:
--   * A client reaches an engagement only through an ACTIVE membership in its
--     organization AND an explicit participant row on the engagement.
--   * Membership is granted by invitation. An email domain never grants access.
--   * `engagement_requests` ties an enquiry to an engagement and carries the
--     composite foreign key to submissions(client_id, id), so a request row can
--     never point at another client's enquiry.

CREATE TABLE IF NOT EXISTS client_organizations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS client_memberships (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES client_organizations(id) ON DELETE CASCADE,
  client_id       uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  -- owner: the organization's primary contact. member: an invited stakeholder.
  role            text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  -- invited: the invitation exists but has not been accepted.
  -- active: explicitly authorized. revoked: removed, access ends immediately.
  status          text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'revoked')),
  invited_by      text,
  invited_at      timestamptz,
  accepted_at     timestamptz,
  revoked_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS client_memberships_org_client_idx
  ON client_memberships(organization_id, client_id);
CREATE INDEX IF NOT EXISTS client_memberships_client_idx
  ON client_memberships(client_id, status);

CREATE TABLE IF NOT EXISTS engagements (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES client_organizations(id) ON DELETE CASCADE,
  name              text NOT NULL,
  -- Client-safe one-paragraph description. Never internal delivery detail.
  summary           text,
  stage             text NOT NULL DEFAULT 'scoping'
                    CHECK (stage IN ('scoping', 'active', 'paused', 'completed', 'archived')),
  -- internal: exists for the studio, hidden from every client.
  visibility        text NOT NULL DEFAULT 'published' CHECK (visibility IN ('published', 'internal')),
  -- Opaque Kept project reference. Studio-side only; never rendered for a client.
  kept_project_ref  text,
  start_at          timestamptz,
  target_at         timestamptz,
  completed_at      timestamptz,
  position          integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS engagements_org_idx
  ON engagements(organization_id, position, created_at);
CREATE INDEX IF NOT EXISTS engagements_kept_idx
  ON engagements(kept_project_ref) WHERE kept_project_ref IS NOT NULL;

-- The explicit per-engagement grant. Without a row here a member sees nothing,
-- even if they belong to the organization.
CREATE TABLE IF NOT EXISTS engagement_participants (
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  client_id     uuid NOT NULL REFERENCES workspace_clients(id) ON DELETE CASCADE,
  role          text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member', 'observer')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (engagement_id, client_id)
);

CREATE INDEX IF NOT EXISTS engagement_participants_client_idx
  ON engagement_participants(client_id);

-- One enquiry belongs to at most one engagement. The composite foreign key ties
-- the row to a submission owned by the same client.
CREATE TABLE IF NOT EXISTS engagement_requests (
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  submission_id uuid NOT NULL,
  client_id     uuid NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (submission_id),
  UNIQUE (engagement_id, submission_id),
  FOREIGN KEY (client_id, submission_id)
    REFERENCES submissions(client_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS engagement_requests_engagement_idx
  ON engagement_requests(engagement_id);

-- Same posture as 0008–0013: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'client_organizations',
    'client_memberships',
    'engagements',
    'engagement_participants',
    'engagement_requests'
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
