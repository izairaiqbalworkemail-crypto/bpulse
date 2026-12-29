-- A structured request is a reply in the original conversation.
ALTER TABLE public.messages ADD COLUMN request_detail jsonb,
  ADD CONSTRAINT request_has_source CHECK (
    request_detail IS NULL OR
    (reply_to_id IS NOT NULL AND jsonb_typeof(request_detail) = 'object')
  );
