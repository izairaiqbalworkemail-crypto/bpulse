-- Customer membership and Studio authority have separate lifetimes.
CREATE TABLE public.studio_grants (
  organization_id uuid NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('staff','project_lead','admin','founder')),
  revoked_at timestamptz,
  PRIMARY KEY (user_id, organization_id)
);
ALTER TABLE public.studio_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY studio_self ON public.studio_grants FOR SELECT
  USING (user_id = public.bp_actor_id() OR public.bp_is_staff());
GRANT SELECT ON public.studio_grants TO bpulse_app;

-- Never widen the audience of a project article when its project is removed.
ALTER TABLE public.knowledge_articles DROP CONSTRAINT knowledge_articles_project_id_fkey,
  ADD FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE RESTRICT;

CREATE FUNCTION public.bp_project_reader(org uuid, project uuid, person uuid)
RETURNS boolean LANGUAGE sql STABLE
SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (
    SELECT FROM public.organization_memberships m
     WHERE m.organization_id = org AND m.user_id = person AND m.status = 'active'
       AND (project IS NULL OR EXISTS (
         SELECT FROM public.project_participants pp
          WHERE pp.organization_id = org AND pp.project_id = project AND pp.user_id = person
            AND pp.visibility = 'published' AND pp.revoked_at IS NULL)))
$$;
REVOKE ALL ON FUNCTION public.bp_project_reader(uuid,uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_project_reader(uuid,uuid,uuid) TO bpulse_app;

CREATE POLICY knowledge_scope ON public.knowledge_articles AS RESTRICTIVE FOR SELECT
  USING (organization_id = public.bp_tenant_id() AND (
    (public.bp_is_staff() AND EXISTS (
      SELECT FROM public.studio_grants g WHERE g.organization_id = knowledge_articles.organization_id
        AND g.user_id = public.bp_actor_id() AND g.revoked_at IS NULL))
    OR (NOT public.bp_is_staff() AND public.bp_project_reader(organization_id, project_id, public.bp_actor_id()))));

-- Own the directory with a non-login, non-bypass role. Grant only the columns it reads.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bpulse_directory') THEN
    CREATE ROLE bpulse_directory NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'bpulse_directory' AND (rolcanlogin OR rolsuper OR rolbypassrls))
    OR pg_has_role('bpulse_app','bpulse_directory','MEMBER') THEN
    RAISE EXCEPTION 'unsafe directory role';
  END IF;
END $$;
GRANT USAGE, CREATE ON SCHEMA public TO bpulse_directory;
GRANT SELECT (id, display_name, status) ON public.users TO bpulse_directory;
GRANT SELECT (user_id, email_normalized, created_at) ON public.identities TO bpulse_directory;
GRANT SELECT ON public.project_participants, public.projects, public.organization_memberships, public.studio_grants TO bpulse_directory;
GRANT EXECUTE ON FUNCTION public.bp_project_reader(uuid,uuid,uuid) TO bpulse_directory;
CREATE POLICY directory_users ON public.users FOR SELECT TO bpulse_directory USING (true);
CREATE POLICY directory_identities ON public.identities FOR SELECT TO bpulse_directory USING (true);

CREATE OR REPLACE FUNCTION public.bp_project_members(p_project uuid)
RETURNS TABLE (user_id uuid, name text, email text, role text, visibility text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT pp.user_id, coalesce(nullif(u.display_name,''),split_part(i.email,'@',1),''),
         coalesce(i.email,''), pp.role, pp.visibility
    FROM public.projects p
    JOIN public.project_participants pp ON pp.project_id = p.id AND pp.organization_id = p.organization_id
    JOIN public.users u ON u.id = pp.user_id AND u.status = 'active'
    LEFT JOIN LATERAL (
      SELECT email_normalized::text AS email FROM public.identities
       WHERE identities.user_id = pp.user_id ORDER BY created_at LIMIT 1
    ) i ON true
   WHERE p.id = p_project AND p.organization_id = public.bp_tenant_id()
     AND pp.revoked_at IS NULL
     AND (public.bp_is_staff() OR pp.visibility = 'published')
     AND (public.bp_project_reader(p.organization_id,p.id,pp.user_id)
          OR EXISTS (SELECT FROM public.studio_grants g WHERE g.organization_id=p.organization_id
                       AND g.user_id=pp.user_id AND g.revoked_at IS NULL))
     AND CASE WHEN public.bp_is_staff() THEN EXISTS (
       SELECT FROM public.studio_grants g WHERE g.organization_id=p.organization_id
         AND g.user_id=public.bp_actor_id() AND g.revoked_at IS NULL)
       ELSE public.bp_project_reader(p.organization_id,p.id,public.bp_actor_id()) END
   ORDER BY pp.created_at
$$;
REVOKE ALL ON FUNCTION public.bp_project_members(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_project_members(uuid) TO bpulse_app;
ALTER FUNCTION public.bp_project_members(uuid) OWNER TO bpulse_directory;
REVOKE CREATE ON SCHEMA public FROM bpulse_directory;
ALTER FUNCTION public.bp_in_app_allowed(uuid,uuid,text) SET search_path = pg_catalog, public, pg_temp;

-- A selected tenant also constrains privileged service queries. Platform
-- workers and explicitly global operations run without a tenant.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'projects','project_participants','staff_assignments','milestones','milestone_delays',
    'project_updates','conversations','messages','documents','document_versions',
    'deliverables','deliverable_versions','deliverable_reviews','decisions',
    'handover_items','handover_confirmations','knowledge_articles','knowledge_categories',
    'knowledge_revisions','notifications','client_contacts','invitations','workspace_events'
  ] LOOP
    EXECUTE format('CREATE POLICY selected_tenant ON public.%I AS RESTRICTIVE
      USING (public.bp_tenant_id() IS NULL OR organization_id = public.bp_tenant_id())', t);
  END LOOP;
END $$;

ALTER TABLE public.notifications ADD COLUMN project_id uuid;
UPDATE public.notifications n SET project_id = refs.project_id FROM (
  SELECT id, project_id, 'project_update' AS kind FROM public.project_updates
  UNION ALL SELECT id, project_id, 'milestone' FROM public.milestones
  UNION ALL SELECT id, project_id, 'document' FROM public.documents
  UNION ALL SELECT id, id, 'project' FROM public.projects
  UNION ALL SELECT v.id, d.project_id, 'deliverable_version' FROM public.deliverable_versions v JOIN public.deliverables d ON d.id=v.deliverable_id
  UNION ALL SELECT r.id, d.project_id, 'deliverable_review' FROM public.deliverable_reviews r JOIN public.deliverables d ON d.id=r.deliverable_id
) refs WHERE n.resource_type=refs.kind AND n.resource_id=refs.id;
