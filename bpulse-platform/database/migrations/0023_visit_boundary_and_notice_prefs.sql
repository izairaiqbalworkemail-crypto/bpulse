-- 0023 · visit boundary and in-app notice preference
--
-- Ordinary reads no longer advance the visit clock. The previous visit is
-- stored separately so a later read, a second tab, or a delayed write cannot
-- hide activity that arrived since the person was last here.
--
-- In-app notices stay in the table when a preference is off. suppressed_at
-- records that the notice was withheld at publication. Presentation also
-- honours the current preference, so turning notices off does not delete
-- messages or project history.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS previous_seen_at timestamptz,
  ADD COLUMN IF NOT EXISTS visit_started_at timestamptz;

COMMENT ON COLUMN public.users.previous_seen_at IS
  'The visit before the current one. Overview reads this and does not advance it.';
COMMENT ON COLUMN public.users.visit_started_at IS
  'When the current workspace visit was recorded. Advanced only by an explicit visit.';

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS event_type text,
  ADD COLUMN IF NOT EXISTS suppressed_at timestamptz;

CREATE INDEX IF NOT EXISTS notifications_inbox_idx
  ON public.notifications (user_id, organization_id, created_at DESC)
  WHERE suppressed_at IS NULL;

-- Publication runs as the actor, who cannot read another person's
-- preference row. This function answers only the boolean.
CREATE OR REPLACE FUNCTION public.bp_in_app_allowed(p_user uuid, p_org uuid, p_event text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((
    SELECT in_app
      FROM notification_preferences
     WHERE user_id = p_user
       AND organization_id = p_org
       AND event_type = p_event
  ), true);
$$;

REVOKE ALL ON FUNCTION public.bp_in_app_allowed(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_in_app_allowed(uuid, uuid, text) TO bpulse_app;
