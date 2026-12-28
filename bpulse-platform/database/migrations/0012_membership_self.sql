-- 0012 · a member may see their own memberships
--
-- Resolving which organization a request belongs to needs to read the
-- caller's own membership rows, but that table is tenant-scoped: with no
-- tenant set yet, the tenant policy returns nothing. That makes the first
-- query of every request fail for every client.
--
-- A member may therefore always see their own membership rows. This does not
-- grant access to another member's row, nor to any tenant data.

CREATE POLICY organization_memberships_self ON public.organization_memberships
  FOR SELECT
  USING (public.bp_is_staff() OR user_id = public.bp_actor_id());
