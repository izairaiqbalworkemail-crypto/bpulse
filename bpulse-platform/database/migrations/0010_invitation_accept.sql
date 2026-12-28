-- 0010 · accepting an invitation
--
-- Accepting an invitation has to do three things in one transaction:
-- consume the credential, create the membership and mark the invitation
-- accepted. None of those tables may be readable by the public intake role,
-- so the operation is a SECURITY DEFINER function that takes the credential
-- and the verified user and returns nothing.

CREATE OR REPLACE FUNCTION public.bp_accept_invitation(
  p_credential_id uuid,
  p_user_id       uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invitation uuid;
  v_org        uuid;
  v_role       text;
BEGIN
  SELECT id, organization_id, role
    INTO v_invitation, v_org, v_role
    FROM invitations
   WHERE credential_id = p_credential_id
     AND status = 'pending'
     AND expires_at > now()
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation is not available' USING ERRCODE = 'P0002';
  END IF;

  -- Accepting promotes an existing membership rather than duplicating it.
  INSERT INTO organization_memberships (organization_id, user_id, role, status)
  VALUES (v_org, p_user_id, v_role, 'active')
  ON CONFLICT (organization_id, user_id)
  DO UPDATE SET role = EXCLUDED.role, status = 'active', revoked_at = NULL;

  UPDATE invitations
     SET status = 'accepted', accepted_at = now()
   WHERE id = v_invitation;
END
$$;

REVOKE ALL ON FUNCTION public.bp_accept_invitation(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_accept_invitation(uuid, uuid) TO bpulse_app;
