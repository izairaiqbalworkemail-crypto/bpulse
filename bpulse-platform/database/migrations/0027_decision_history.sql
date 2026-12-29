-- Preserve historical decisions as recorded, with no inferred approval.
ALTER TABLE public.decisions
  ADD COLUMN state text NOT NULL DEFAULT 'recorded'
    CHECK (state IN ('recorded','proposed','discussing','accepted','implemented','verified','superseded')),
  ADD COLUMN owner_id uuid REFERENCES public.users,
  ADD COLUMN tradeoffs text NOT NULL DEFAULT '',
  ADD COLUMN technical text NOT NULL DEFAULT '',
  ADD COLUMN evidence text NOT NULL DEFAULT '',
  ADD COLUMN milestone_id uuid REFERENCES public.milestones,
  ADD COLUMN deliverable_id uuid REFERENCES public.deliverables,
  ADD COLUMN update_id uuid REFERENCES public.project_updates;

CREATE TABLE public.decision_history (
  decision_id uuid NOT NULL REFERENCES public.decisions ON DELETE CASCADE,
  state text NOT NULL,
  actor_id uuid NOT NULL REFERENCES public.users,
  actor_name text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (decision_id,state)
);
ALTER TABLE public.decision_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY decision_history_read ON public.decision_history FOR SELECT USING (
  EXISTS (SELECT FROM public.decisions d WHERE d.id=decision_id));
CREATE POLICY decision_history_write ON public.decision_history FOR INSERT WITH CHECK (
  actor_id=public.bp_actor_id() AND EXISTS (SELECT FROM public.decisions d WHERE d.id=decision_id));
CREATE POLICY decision_transition ON public.decisions FOR UPDATE USING (
  organization_id=public.bp_tenant_id() AND
  (public.bp_is_staff() OR (owner_id=public.bp_actor_id() AND public.bp_project_reader(organization_id,project_id,owner_id))));
REVOKE ALL ON public.decision_history FROM bpulse_app;
GRANT SELECT,INSERT ON public.decision_history TO bpulse_app;
REVOKE UPDATE ON public.decisions FROM bpulse_app;
GRANT UPDATE(state) ON public.decisions TO bpulse_app;
