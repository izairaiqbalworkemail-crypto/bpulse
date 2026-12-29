-- Keep proposed assignments separate until the invited identity accepts.
CREATE TABLE public.invitation_projects (
  organization_id uuid NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  invitation_id uuid NOT NULL REFERENCES public.invitations ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('engineer','stakeholder')),
  granted_by uuid REFERENCES public.users ON DELETE SET NULL,
  PRIMARY KEY (invitation_id, project_id)
);
ALTER TABLE public.invitation_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY invitation_projects_staff ON public.invitation_projects USING (
  public.bp_is_staff() AND organization_id=public.bp_tenant_id());
REVOKE ALL ON public.invitation_projects FROM bpulse_app;
GRANT SELECT,INSERT,UPDATE ON public.invitation_projects TO bpulse_app;

CREATE OR REPLACE FUNCTION public.bp_accept_invitation(p_credential_id uuid,p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog, pg_temp AS $$
DECLARE
  pending public.invitations%ROWTYPE;
BEGIN
  SELECT inv.* INTO pending
    FROM public.invitations inv
    JOIN public.credentials c ON c.id=inv.credential_id
    JOIN public.identities i ON i.id=c.identity_id
    JOIN public.organizations o ON o.id=inv.organization_id
   WHERE inv.credential_id=p_credential_id AND inv.status='pending' AND inv.expires_at>now()
     AND c.purpose='invitation' AND c.consumed_at IS NOT NULL AND c.expires_at>now()
     AND i.user_id=p_user_id AND i.verified_at IS NOT NULL AND i.email_normalized=inv.email_normalized
     AND o.status='active' AND public.bp_auth_mode()
   FOR UPDATE OF inv;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation is not available' USING ERRCODE='P0002';
  END IF;
  INSERT INTO public.organization_memberships(organization_id,user_id,role)
  VALUES (pending.organization_id,p_user_id,pending.role)
  ON CONFLICT(organization_id,user_id) DO UPDATE SET role=excluded.role,status='active',revoked_at=NULL;

  INSERT INTO public.project_participants(project_id,organization_id,user_id,role,visibility,granted_by)
    SELECT p.id,p.organization_id,p_user_id,g.role,'published',g.granted_by
      FROM public.invitation_projects g JOIN public.projects p ON p.id=g.project_id
     WHERE g.invitation_id=pending.id AND g.organization_id=pending.organization_id
       AND p.organization_id=pending.organization_id
  ON CONFLICT(project_id,user_id) DO UPDATE SET role=excluded.role,visibility='published',
    revoked_at=NULL,granted_by=excluded.granted_by;

  UPDATE public.invitations SET status='accepted',accepted_at=now() WHERE id=pending.id;
END $$;
REVOKE ALL ON FUNCTION public.bp_accept_invitation(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_accept_invitation(uuid,uuid) TO bpulse_app;
