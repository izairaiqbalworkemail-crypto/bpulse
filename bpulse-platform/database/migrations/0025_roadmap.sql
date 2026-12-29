ALTER TABLE public.milestones
  ADD COLUMN objective text NOT NULL DEFAULT '',
  ADD COLUMN criteria text NOT NULL DEFAULT '',
  ADD COLUMN evidence text NOT NULL DEFAULT '',
  ADD COLUMN dependency_id uuid REFERENCES public.milestones(id),
  ADD COLUMN revision integer NOT NULL DEFAULT 1;

CREATE TABLE public.milestone_history (
  organization_id uuid NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects ON DELETE CASCADE,
  milestone_id uuid NOT NULL REFERENCES public.milestones ON DELETE CASCADE,
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  changed_by uuid REFERENCES public.users ON DELETE SET NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (milestone_id,revision)
);
INSERT INTO public.milestone_history(organization_id,project_id,milestone_id,revision,snapshot,changed_at)
SELECT organization_id,project_id,id,revision,to_jsonb(m),updated_at FROM public.milestones m;

ALTER TABLE public.milestone_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY roadmap_history ON public.milestone_history FOR SELECT USING (
  organization_id=public.bp_tenant_id() AND
  (public.bp_is_staff() OR public.bp_project_reader(organization_id,project_id,public.bp_actor_id())));
CREATE POLICY roadmap_record ON public.milestone_history FOR INSERT WITH CHECK (
  public.bp_is_staff() AND organization_id=public.bp_tenant_id());
REVOKE ALL ON public.milestone_history, public.studio_grants FROM bpulse_app;
GRANT SELECT ON public.studio_grants TO bpulse_app;
GRANT SELECT,INSERT ON public.milestone_history TO bpulse_app;
CREATE INDEX milestone_delays_latest ON public.milestone_delays (milestone_id,recorded_at DESC);
