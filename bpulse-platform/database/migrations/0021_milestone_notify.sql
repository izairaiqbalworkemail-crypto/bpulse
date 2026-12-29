-- Route milestone changes through the same durable notification relay as
-- journal and delivery events. Unknown types still dead-letter.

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
    SELECT id, organization_id, event_type, payload
      FROM outbox_events
     WHERE relayed_at IS NULL
     ORDER BY occurred_at
     LIMIT p_limit
  ), inserted AS (
    INSERT INTO platform_jobs (kind, payload)
    SELECT CASE
             WHEN p.event_type = 'message.created' THEN 'email.message_notification'
             WHEN p.event_type IN ('deliverable.submitted', 'deliverable.reviewed',
                                   'document.published', 'handover.confirmed',
                                   'update.published', 'milestone.updated')
               THEN 'email.event_notification'
             ELSE 'dead.unrouted_event'
           END,
           CASE
             WHEN p.event_type = 'message.created' THEN jsonb_build_object(
               'organization_id', p.organization_id,
               'message_id',      p.payload->>'message_id',
               'conversation_id', p.payload->>'conversation_id',
               'author_name',     p.payload->>'author_name',
               'excerpt',         p.payload->>'excerpt',
               'notification_id', p.payload->>'notification_id',
               'recipient_id',    p.payload->>'recipient_id')
             ELSE jsonb_build_object(
               'organization_id', p.organization_id,
               'event_type',      p.event_type,
               'notification_id', p.payload->>'notification_id',
               'recipient_id',    p.payload->>'recipient_id')
           END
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
