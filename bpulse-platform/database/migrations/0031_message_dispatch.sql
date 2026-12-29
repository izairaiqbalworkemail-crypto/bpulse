-- Bound the fanout lookup to one newly persisted message.
CREATE INDEX notification_message_dispatch_idx
  ON public.notifications (organization_id, resource_id)
  WHERE kind = 'message';

CREATE INDEX invitation_pending_org_idx
  ON public.invitations (organization_id, created_at DESC, id)
  WHERE status = 'pending';
