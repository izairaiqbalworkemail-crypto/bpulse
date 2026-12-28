-- 0011 · outbox relay
--
-- The outbox is append-only for the application role: it may insert events
-- but not update them. Relaying has to set relayed_at, so it is a single
-- SECURITY DEFINER operation rather than a broad UPDATE grant.
--
-- The advisory lock makes two relays safe to run at once: the loser does
-- nothing rather than creating duplicate jobs.

CREATE OR REPLACE FUNCTION public.bp_relay_outbox(p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_moved integer := 0;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 500 THEN
    p_limit := 200;
  END IF;

  IF NOT pg_try_advisory_xact_lock(424242) THEN
    RETURN 0;
  END IF;

  WITH picked AS (
    SELECT id, organization_id, payload
      FROM outbox_events
     WHERE relayed_at IS NULL
     ORDER BY occurred_at
     LIMIT p_limit
  ), inserted AS (
    INSERT INTO platform_jobs (kind, payload)
    SELECT 'email.message_notification', jsonb_build_object(
             'organization_id', p.organization_id,
             'message_id',      p.payload->>'message_id',
             'conversation_id', p.payload->>'conversation_id',
             'author_name',     p.payload->>'author_name',
             'excerpt',         p.payload->>'excerpt',
             'notification_id', p.payload->>'notification_id',
             'recipient_id',    p.payload->>'recipient_id')
      FROM picked p
    RETURNING 1
  )
  UPDATE outbox_events o
     SET relayed_at = now()
    FROM picked p
   WHERE o.id = p.id;

  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved;
END
$$;

REVOKE ALL ON FUNCTION public.bp_relay_outbox(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_relay_outbox(integer) TO bpulse_app;
