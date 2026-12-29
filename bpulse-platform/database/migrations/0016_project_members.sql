-- 0016 · project member directory
--
-- A participant list has to name the people on it. Those names live on `users`
-- and `identities`, which are unlocked only by auth mode — and auth mode also
-- unlocks sessions and credentials, so widening it for a display name would
-- trade a label for a session table.
--
-- The alternative is a SECURITY DEFINER function that resolves the names
-- itself and enforces the participation check in the same statement. That is
-- the pattern the outbox relay already uses: a narrow, explicit door instead
-- of a broad grant.
--
-- Row-level security is not FORCED, so the owner bypasses it inside the
-- function. The check below is therefore the only thing standing between a
-- caller and another organization's roster, and it is written to fail closed:
-- no project, no rows.

CREATE OR REPLACE FUNCTION public.bp_project_members(p_project uuid)
RETURNS TABLE (
  user_id    uuid,
  name       text,
  email      text,
  role       text,
  visibility text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pp.user_id,
         coalesce(nullif(u.display_name, ''), split_part(i.email_normalized, '@', 1), ''),
         coalesce(i.email_normalized, ''),
         pp.role,
         pp.visibility
    FROM project_participants pp
    LEFT JOIN users u      ON u.id = pp.user_id
    LEFT JOIN identities i ON i.user_id = pp.user_id
   WHERE pp.project_id = p_project
     AND pp.revoked_at IS NULL
     AND EXISTS (
       SELECT 1
         FROM projects p
        WHERE p.id = p_project
          AND p.organization_id = public.bp_tenant_id()
          AND (
            public.bp_is_staff()
            OR EXISTS (
              SELECT 1
                FROM project_participants mine
               WHERE mine.project_id = p.id
                 AND mine.user_id = public.bp_actor_id()
                 AND mine.revoked_at IS NULL
                 AND mine.visibility = 'published')
          )
     )
   ORDER BY pp.created_at
$$;

REVOKE ALL ON FUNCTION public.bp_project_members(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_project_members(uuid) TO bpulse_app;

COMMENT ON FUNCTION public.bp_project_members(uuid) IS
  'Participant directory for one project. Returns nothing unless the caller is staff or a published participant.';
