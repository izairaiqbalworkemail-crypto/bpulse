-- Keep all history in place. Mission 002 reads the old relation without a
-- sender predicate, including in its notification retry handler.
ALTER TABLE client_replies RENAME TO conversation_messages;

CREATE VIEW client_replies WITH (security_invoker = true) AS
  SELECT * FROM conversation_messages WHERE sender_type = 'studio'
  WITH LOCAL CHECK OPTION;

REVOKE ALL ON client_replies FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON client_replies FROM %I', role_name);
    END IF;
  END LOOP;
END $$;

-- An older publisher only writes the reply. Keep its conversation discoverable
-- on roll-forward, and make message and lifecycle writes one atomic operation.
CREATE FUNCTION record_conversation_activity() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.client_conversations (submission_id, client_id, status, last_message_at)
    VALUES (NEW.submission_id, NEW.client_id, 'open', NEW.created_at)
    ON CONFLICT (submission_id) DO UPDATE SET
      status = 'open',
      last_message_at = greatest(client_conversations.last_message_at, EXCLUDED.last_message_at),
      updated_at = now();
  RETURN NEW;
END $$;

CREATE TRIGGER conversation_message_insert AFTER INSERT ON conversation_messages
  FOR EACH ROW EXECUTE FUNCTION record_conversation_activity();

INSERT INTO client_conversations (submission_id, client_id, last_message_at)
  SELECT submission_id, client_id, max(created_at) FROM conversation_messages
  GROUP BY submission_id, client_id
  ON CONFLICT (submission_id) DO NOTHING;
