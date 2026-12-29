-- Match signed receipts arriving before the worker persists provider acceptance.
CREATE INDEX inbound_resend_email_idx
  ON public.inbound_events ((payload->>'email_id'),received_at,id)
  WHERE provider='resend';
