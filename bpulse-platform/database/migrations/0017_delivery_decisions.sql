-- 0017 · deliverables, version reviews, project decisions
--
-- Gate 3 begins here. A deliverable is a named piece of work; each submission
-- is an immutable version; a review is a client's verdict on exactly one
-- version. Approval is version-specific so a client can never approve work
-- they have not seen, and the unique partial index makes approving a version
-- idempotent at the database as well as in the service.

CREATE TABLE public.deliverables (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  milestone_id    uuid REFERENCES public.milestones (id) ON DELETE SET NULL,
  title           text NOT NULL,
  summary         text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'in_review'
                    CHECK (status IN ('in_review', 'changes_requested', 'approved')),
  created_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX deliverables_project_idx
  ON public.deliverables (project_id, created_at DESC);

-- A version is never edited after submission. A new submission supersedes it.
CREATE TABLE public.deliverable_versions (
  id                uuid PRIMARY KEY DEFAULT public.uuidv7(),
  deliverable_id    uuid NOT NULL REFERENCES public.deliverables (id) ON DELETE CASCADE,
  organization_id   uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  number            integer NOT NULL,
  what_changed      text NOT NULL,
  demo_url          text NOT NULL DEFAULT '',
  testing_notes     text NOT NULL DEFAULT '',
  status            text NOT NULL DEFAULT 'submitted'
                      CHECK (status IN ('submitted', 'superseded', 'changes_requested', 'approved')),
  submitted_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  submitted_by_name text NOT NULL DEFAULT '',
  submitted_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (deliverable_id, number)
);

CREATE INDEX deliverable_versions_deliverable_idx
  ON public.deliverable_versions (deliverable_id, number DESC);

-- The permanent review trail. Feedback on a superseded version is history,
-- never deleted.
CREATE TABLE public.deliverable_reviews (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  version_id      uuid NOT NULL REFERENCES public.deliverable_versions (id) ON DELETE CASCADE,
  deliverable_id  uuid NOT NULL REFERENCES public.deliverables (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  action          text NOT NULL CHECK (action IN ('approved', 'changes_requested')),
  note            text NOT NULL DEFAULT '',
  actor_id        uuid REFERENCES public.users (id) ON DELETE SET NULL,
  actor_name      text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX deliverable_reviews_version_idx
  ON public.deliverable_reviews (version_id, created_at DESC);

-- A version is approved at most once, whatever the service believes.
CREATE UNIQUE INDEX deliverable_reviews_one_approval
  ON public.deliverable_reviews (version_id) WHERE action = 'approved';

-- ── Project decisions: the permanent record ────────────────────────

CREATE TABLE public.decisions (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  title           text NOT NULL,
  decision        text NOT NULL,
  reason          text NOT NULL,
  alternatives    text NOT NULL DEFAULT '',
  implications    text NOT NULL DEFAULT '',
  decided_by_name text NOT NULL DEFAULT '',
  recorded_by     uuid REFERENCES public.users (id) ON DELETE SET NULL,
  decided_at      timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX decisions_project_idx
  ON public.decisions (project_id, decided_at DESC);

-- ── Row-level security ─────────────────────────────────────────────
-- Staff see everything. A client sees rows only for a project they can
-- actually reach: an unrevoked, published participant row. Same shape as
-- project_updates.

ALTER TABLE public.deliverables        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_reviews  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decisions            ENABLE ROW LEVEL SECURITY;

CREATE POLICY deliverables_read ON public.deliverables
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = deliverables.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY deliverables_write ON public.deliverables
  FOR INSERT WITH CHECK (public.bp_is_staff());

-- The client's review changes the deliverable status; the row update is
-- allowed for a participant, but only inside their own tenant.
CREATE POLICY deliverables_update ON public.deliverables
  FOR UPDATE
  USING (public.bp_is_staff() OR organization_id = public.bp_tenant_id())
  WITH CHECK (public.bp_is_staff() OR organization_id = public.bp_tenant_id());

CREATE POLICY deliverable_versions_read ON public.deliverable_versions
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.deliverables d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = deliverable_versions.deliverable_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY deliverable_versions_write ON public.deliverable_versions
  FOR INSERT WITH CHECK (public.bp_is_staff());

CREATE POLICY deliverable_versions_update ON public.deliverable_versions
  FOR UPDATE
  USING (public.bp_is_staff() OR organization_id = public.bp_tenant_id())
  WITH CHECK (public.bp_is_staff() OR organization_id = public.bp_tenant_id());

CREATE POLICY deliverable_reviews_read ON public.deliverable_reviews
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.deliverables d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = deliverable_reviews.deliverable_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

-- A review is written by the client's own hand, inside their tenant, or by
-- staff recording an agreed outcome.
CREATE POLICY deliverable_reviews_write ON public.deliverable_reviews
  FOR INSERT
  WITH CHECK (
    public.bp_is_staff()
    OR (organization_id = public.bp_tenant_id()
        AND actor_id = public.bp_actor_id())
  );

CREATE POLICY decisions_read ON public.decisions
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = decisions.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY decisions_write ON public.decisions
  FOR INSERT WITH CHECK (public.bp_is_staff());

GRANT SELECT, INSERT, UPDATE ON public.deliverables         TO bpulse_app;
GRANT SELECT, INSERT, UPDATE ON public.deliverable_versions TO bpulse_app;
GRANT SELECT, INSERT         ON public.deliverable_reviews  TO bpulse_app;
GRANT SELECT, INSERT         ON public.decisions            TO bpulse_app;

-- 0015 wrote an INSERT policy for knowledge_categories but never granted the
-- table privilege, so studio authoring could not work. Grant what the policy
-- already allows.
GRANT INSERT, UPDATE ON public.knowledge_categories TO bpulse_app;
