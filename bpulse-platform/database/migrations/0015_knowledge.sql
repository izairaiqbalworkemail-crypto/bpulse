-- 0015 · knowledge
--
-- The customer's product knowledge: categories and published articles.
--
-- Knowledge belongs to an organization, like everything else. A studio can
-- therefore give one customer a document another does not see, which is the
-- difference between a help centre and a leak.
--
-- Reading is deliberate: a client sees published articles only, and only for
-- an organization they actually belong to. Authoring is a studio concern and
-- is not part of this mission's surface.

CREATE TABLE public.knowledge_categories (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  slug            text NOT NULL,
  title           text NOT NULL,
  description     text,
  position        integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug)
);

CREATE TABLE public.knowledge_articles (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  category_id     uuid NOT NULL REFERENCES public.knowledge_categories (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  slug            text NOT NULL,
  title           text NOT NULL,
  summary         text NOT NULL DEFAULT '',
  body            text NOT NULL,
  status          text NOT NULL DEFAULT 'published'
                    CHECK (status IN ('draft', 'published')),
  author_name     text NOT NULL DEFAULT '',
  reading_minutes integer NOT NULL DEFAULT 3,
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug)
);

CREATE INDEX knowledge_articles_category_idx
  ON public.knowledge_articles (category_id, published_at DESC NULLS LAST);

CREATE INDEX knowledge_articles_organization_idx
  ON public.knowledge_articles (organization_id, published_at DESC NULLS LAST);

ALTER TABLE public.knowledge_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;

-- Staff see everything, including drafts. A client sees published rows for
-- their own organization. Membership itself is proven by the service before
-- the tenant context is set; this is the second lock.
CREATE POLICY knowledge_categories_tenant ON public.knowledge_categories
  FOR SELECT
  USING (public.bp_is_staff() OR organization_id = public.bp_tenant_id());

CREATE POLICY knowledge_articles_tenant ON public.knowledge_articles
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND status = 'published'
      AND published_at IS NOT NULL
    )
  );

CREATE POLICY knowledge_articles_write ON public.knowledge_articles
  FOR INSERT
  WITH CHECK (public.bp_is_staff());

CREATE POLICY knowledge_categories_write ON public.knowledge_categories
  FOR INSERT
  WITH CHECK (public.bp_is_staff());

GRANT SELECT ON public.knowledge_categories TO bpulse_app;
GRANT SELECT, INSERT, UPDATE ON public.knowledge_articles TO bpulse_app;
