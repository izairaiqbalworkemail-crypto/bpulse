-- 0013 · project updates, enquiry linkage, customer-visible enquiries
--
-- The vertical slice needs three things the schema did not have:
--
--   1. A project can be created from an enquiry, and remembers which one.
--   2. Staff can publish an update that a client can read.
--   3. A customer can read their own enquiries without being staff.
--
-- None of these widen tenant isolation.

-- ── Link a project back to the enquiry it came from ────────────────

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS enquiry_id uuid REFERENCES public.enquiries (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS projects_enquiry_idx
  ON public.projects (enquiry_id) WHERE enquiry_id IS NOT NULL;

-- ── Published project updates ──────────────────────────────────────
-- An update is either client-visible or internal. Internal rows are visible
-- to staff only, which is enforced by policy as well as by the query.

CREATE TABLE public.project_updates (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  title           text NOT NULL,
  body            text NOT NULL,
  author_id       uuid REFERENCES public.users (id) ON DELETE SET NULL,
  author_name     text NOT NULL DEFAULT '',
  client_visible  boolean NOT NULL DEFAULT true,
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX project_updates_project_idx
  ON public.project_updates (project_id, published_at DESC NULLS LAST, id DESC);

CREATE INDEX project_updates_organization_idx
  ON public.project_updates (organization_id, created_at DESC);

ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;

-- Staff see everything. A client sees only published, client-visible rows,
-- and only for a project they can actually reach.
CREATE POLICY project_updates_tenant ON public.project_updates
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND client_visible = true
      AND published_at IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = project_updates.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
    )
  );

CREATE POLICY project_updates_insert ON public.project_updates
  FOR INSERT
  WITH CHECK (public.bp_is_staff()
              OR (organization_id IS NOT NULL AND organization_id = public.bp_tenant_id()));

-- ── A customer may read their own enquiries ────────────────────────
-- The enquiry's email is matched against the identities the caller owns. This
-- does not let a client read anyone else's enquiry, and it does not grant
-- staff visibility to anything.

CREATE POLICY enquiries_owner ON public.enquiries
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR email_normalized IN (
      SELECT i.email_normalized FROM public.identities i
       WHERE i.user_id = public.bp_actor_id()
         AND i.verified_at IS NOT NULL)
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_updates TO bpulse_app;
