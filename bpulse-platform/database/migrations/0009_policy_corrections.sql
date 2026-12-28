-- 0009 · policy corrections for the public and worker paths
--
-- Three paths cannot use the staff bypass and must not:
--
--   1. Public intake inserts an enquiry but must not read any enquiry.
--   2. A client sending a message writes an audit row and an outbox event
--      for their own organization.
--   3. The worker relays outbox rows into jobs.
--
-- Each is handled explicitly rather than by widening the staff policy.

-- ── Public enquiry insert ──────────────────────────────────────────
-- RETURNING is subject to SELECT policies, so a plain INSERT cannot work for
-- a role that may not read enquiries. A SECURITY DEFINER function gives the
-- one operation the form needs without opening the table.
ALTER TABLE public.enquiries NO FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.bp_insert_enquiry(
  p_reference   text,
  p_name        text,
  p_email       text,
  p_company     text,
  p_role        text,
  p_message     text,
  p_source      text,
  p_landing     text,
  p_referrer    text,
  p_campaign    text,
  p_consent     boolean
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO enquiries
    (reference, name, email, email_normalized, company, role, message, source,
     landing_path, referrer_host, campaign, workspace_consent, workspace_consent_at)
  VALUES
    (p_reference, p_name, p_email, lower(p_email),
     NULLIF(p_company, ''), NULLIF(p_role, ''), p_message,
     COALESCE(NULLIF(p_source, ''), 'website'),
     NULLIF(p_landing, ''), NULLIF(p_referrer, ''), NULLIF(p_campaign, ''),
     p_consent, CASE WHEN p_consent THEN now() ELSE NULL END)
  RETURNING id
$$;

REVOKE ALL ON FUNCTION public.bp_insert_enquiry(text, text, text, text, text, text, text, text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bp_insert_enquiry(text, text, text, text, text, text, text, text, text, text, boolean) TO bpulse_app;

-- ── Outbox: readable by staff, writable by the owning tenant ───────

DROP POLICY outbox_staff ON public.outbox_events;

CREATE POLICY outbox_read ON public.outbox_events
  FOR SELECT USING (public.bp_is_staff());

CREATE POLICY outbox_insert ON public.outbox_events
  FOR INSERT
  WITH CHECK (public.bp_is_staff()
              OR (organization_id IS NOT NULL AND organization_id = public.bp_tenant_id()));

-- ── Audit: readable by staff, appendable by the owning tenant ──────

DROP POLICY audit_staff ON public.audit_events;

CREATE POLICY audit_read ON public.audit_events
  FOR SELECT USING (public.bp_is_staff());

CREATE POLICY audit_insert ON public.audit_events
  FOR INSERT
  WITH CHECK (public.bp_is_staff()
              OR (organization_id IS NOT NULL AND organization_id = public.bp_tenant_id()));

-- ── Jobs: staff only, including the worker ─────────────────────────
-- The worker runs with a staff-scoped transaction, which is infrastructure
-- trust, not a user grant. No change to the policy is needed; this comment
-- records why.
COMMENT ON TABLE public.platform_jobs IS
  'Claimed and completed by a staff-scoped worker transaction.';
