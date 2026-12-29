-- 0020 · client uploads can enqueue a scan; preference rows stay owner-writable
--
-- platform_jobs is staff-only. A client upload still has to enqueue the scan
-- in the same transaction as the version row, so the enqueue is a narrow
-- SECURITY DEFINER door rather than a wider jobs policy.

CREATE OR REPLACE FUNCTION public.bp_enqueue_scan(p_version uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_version IS NULL THEN
    RAISE EXCEPTION 'scan enqueue requires a version';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM document_versions v
     WHERE v.id = p_version
       AND (
         public.bp_is_staff()
         OR (
           v.organization_id = public.bp_tenant_id()
           AND v.uploaded_by = public.bp_actor_id()
         )
       )
  ) THEN
    RAISE EXCEPTION 'scan enqueue refused';
  END IF;

  INSERT INTO platform_jobs (kind, payload)
  VALUES ('document.scan', jsonb_build_object('version_id', p_version));
END
$$;

REVOKE ALL ON FUNCTION public.bp_enqueue_scan(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_enqueue_scan(uuid) TO bpulse_app;

-- FORCE blocked the table owner, including integration fixtures. The app
-- role is not the owner, so ENABLE is enough for tenant isolation.
ALTER TABLE public.notification_preferences NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.message_attachments NO FORCE ROW LEVEL SECURITY;
