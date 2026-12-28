-- Mission 005 — the client-facing delivery record.
--
-- Additive only. These tables hold what a client is allowed to read: planned
-- milestones, published engineering updates, and deliverables submitted for
-- review with an approval that names the exact version.
--
-- Two rules are structural, not procedural:
--   * An update is client-visible only when `status = 'published'`. Draft and
--     review rows exist for the studio and are filtered by every client query.
--   * An approval references `deliverable_version_id`, so a client can never
--     approve "the deliverable" in the abstract. Re-submitting creates a new
--     version, and the previous decision stays attached to its own version.

CREATE TABLE IF NOT EXISTS milestones (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  title         text NOT NULL,
  detail        text,
  -- awaiting_review: submitted and waiting on the client. blocked: waiting on
  -- the client or a third party. Estimate vs commitment is explicit.
  status        text NOT NULL DEFAULT 'planned'
                CHECK (status IN ('planned', 'active', 'awaiting_review', 'completed', 'blocked')),
  target_at     timestamptz,
  completed_at  timestamptz,
  owner_name    text,
  dependency    text,
  is_estimate   boolean NOT NULL DEFAULT false,
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS milestones_engagement_idx
  ON milestones(engagement_id, position, target_at);

CREATE TABLE IF NOT EXISTS project_updates (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id   uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  title           text NOT NULL,
  changed         text NOT NULL,
  why_it_matters  text,
  client_can_test text,
  technical_note  text,
  evidence_url    text,
  engineer_name   text,
  engineer_slug   text,
  next_step       text,
  -- draft: being written. review: waiting on a lead. published: client-visible.
  -- corrected: republished with changes. withdrawn: removed from the client view.
  status          text NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'review', 'published', 'corrected', 'withdrawn')),
  version         integer NOT NULL DEFAULT 1,
  -- Idempotency key for a Kept-originated update. A retry cannot duplicate one.
  kept_update_ref text,
  created_by      text,
  published_at    timestamptz,
  withdrawn_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS project_updates_kept_ref_idx
  ON project_updates(engagement_id, kept_update_ref) WHERE kept_update_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS project_updates_published_idx
  ON project_updates(engagement_id, published_at DESC) WHERE status IN ('published', 'corrected');

-- One deliverable: the thing a client reviews. Its versions carry the state.
CREATE TABLE IF NOT EXISTS deliverables (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  milestone_id  uuid REFERENCES milestones(id) ON DELETE SET NULL,
  title         text NOT NULL,
  summary       text,
  -- Mirrors the current version so a list query does not need a join per row.
  status        text NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'ready', 'changes_requested', 'approved', 'superseded', 'withdrawn')),
  position      integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS deliverables_engagement_idx
  ON deliverables(engagement_id, position, created_at);

CREATE TABLE IF NOT EXISTS deliverable_versions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
  version     integer NOT NULL,
  notes       text,
  demo_url    text,
  -- Approved file ids, referencing project_documents. Files are authorized
  -- separately; this is a reference list, not a copy.
  file_ids    jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- submitted: waiting on the client. changes_requested: the client asked for
  -- work. approved: the client accepted this exact version. withdrawn: pulled.
  status      text NOT NULL DEFAULT 'submitted'
              CHECK (status IN ('submitted', 'changes_requested', 'approved', 'withdrawn')),
  submitted_by text,
  submitted_at timestamptz,
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (deliverable_id, version)
);

CREATE INDEX IF NOT EXISTS deliverable_versions_deliverable_idx
  ON deliverable_versions(deliverable_id, version DESC);

-- The approval record. `deliverable_version_id` is the exact thing approved.
CREATE TABLE IF NOT EXISTS deliverable_reviews (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_version_id uuid NOT NULL REFERENCES deliverable_versions(id) ON DELETE CASCADE,
  decision             text NOT NULL CHECK (decision IN ('approved', 'changes_requested')),
  note                 text,
  actor                text NOT NULL CHECK (actor IN ('client', 'studio')),
  actor_name           text,
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS deliverable_reviews_version_idx
  ON deliverable_reviews(deliverable_version_id, created_at DESC);

-- Same posture as 0008–0014: no PostgREST access, server connections only.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'milestones',
    'project_updates',
    'deliverables',
    'deliverable_versions',
    'deliverable_reviews'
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
