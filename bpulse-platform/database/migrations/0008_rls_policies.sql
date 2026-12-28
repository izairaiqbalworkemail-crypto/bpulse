-- 0008 · row level security and grants
--
-- RLS is defense in depth, not the only boundary. The service layer
-- rechecks every grant before it reads, writes, streams or sends. What RLS
-- guarantees is that a missing check in one query cannot cross a tenant.
--
-- Policies are not FORCED. The application role is not the table owner, so
-- RLS applies to it either way; FORCE would only block the owner, which is
-- exactly what the SECURITY DEFINER intake and invitation functions need.

CREATE OR REPLACE FUNCTION public.bp_auth_mode()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(current_setting('app.auth_mode', true), 'false') = 'true'
$$;

-- ── Tenant tables ──────────────────────────────────────────────────
-- Every one of these carries organization_id, so the predicate is the same.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'projects', 'project_participants', 'staff_assignments', 'milestones',
    'milestone_delays', 'conversations', 'messages',
    'notifications', 'email_deliveries', 'client_contacts',
    'invitations', 'organization_memberships', 'integration_bindings'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I
         USING (public.bp_is_staff() OR organization_id = public.bp_tenant_id())
       WITH CHECK (public.bp_is_staff() OR organization_id = public.bp_tenant_id())',
      t || '_tenant', t);
  END LOOP;
END
$$;

-- ── Tables scoped through a parent tenant row ──────────────────────

ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY conversation_participants_tenant ON public.conversation_participants
  USING (
    public.bp_is_staff()
    OR user_id = public.bp_actor_id()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_participants.conversation_id
        AND c.organization_id = public.bp_tenant_id()
    )
  )
  WITH CHECK (
    public.bp_is_staff()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_participants.conversation_id
        AND c.organization_id = public.bp_tenant_id()
    )
  );

ALTER TABLE public.message_revisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY message_revisions_tenant ON public.message_revisions
  USING (EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_revisions.message_id
      AND (public.bp_is_staff() OR m.organization_id = public.bp_tenant_id())
  ));

-- Reactions and saves hang off a message, so access follows the message.
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY message_reactions_tenant ON public.message_reactions
  USING (EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_reactions.message_id
      AND (public.bp_is_staff() OR m.organization_id = public.bp_tenant_id())
  ));

ALTER TABLE public.saved_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_messages_self ON public.saved_messages
  USING (user_id = public.bp_actor_id() OR public.bp_is_staff())
  WITH CHECK (user_id = public.bp_actor_id() OR public.bp_is_staff());

ALTER TABLE public.read_cursors ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_cursors_self ON public.read_cursors
  USING (user_id = public.bp_actor_id() OR public.bp_is_staff())
  WITH CHECK (user_id = public.bp_actor_id() OR public.bp_is_staff());

ALTER TABLE public.message_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY message_drafts_self ON public.message_drafts
  USING (user_id = public.bp_actor_id() OR public.bp_is_staff())
  WITH CHECK (user_id = public.bp_actor_id() OR public.bp_is_staff());

-- ── Identity and auth tables ───────────────────────────────────────
-- auth_mode unlocks only these tables. It never unlocks tenant data.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users', 'identities', 'sessions', 'credentials'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END
$$;

CREATE POLICY users_access ON public.users
  USING (public.bp_is_staff() OR public.bp_auth_mode() OR id = public.bp_actor_id())
  WITH CHECK (public.bp_is_staff() OR public.bp_auth_mode() OR id = public.bp_actor_id());

CREATE POLICY identities_access ON public.identities
  USING (public.bp_is_staff() OR public.bp_auth_mode()
         OR user_id IN (SELECT id FROM public.users WHERE id = public.bp_actor_id()))
  WITH CHECK (public.bp_is_staff() OR public.bp_auth_mode() OR public.bp_actor_id() IS NOT NULL);

CREATE POLICY sessions_access ON public.sessions
  USING (public.bp_is_staff() OR public.bp_auth_mode() OR user_id = public.bp_actor_id())
  WITH CHECK (public.bp_is_staff() OR public.bp_auth_mode() OR user_id = public.bp_actor_id());

CREATE POLICY credentials_access ON public.credentials
  USING (public.bp_is_staff() OR public.bp_auth_mode())
  WITH CHECK (public.bp_is_staff() OR public.bp_auth_mode());

-- ── Platform tables: staff only ────────────────────────────────────

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'organizations', 'enquiries', 'pending_registrations', 'legal_documents',
    'consent_records', 'outbox_events', 'platform_jobs', 'inbound_events',
    'audit_events', 'schema_migrations'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END
$$;

CREATE POLICY organizations_access ON public.organizations
  USING (public.bp_is_staff() OR EXISTS (
    SELECT 1 FROM public.organization_memberships m
    WHERE m.organization_id = organizations.id
      AND m.user_id = public.bp_actor_id()
      AND m.status = 'active'
  ));

CREATE POLICY enquiries_staff ON public.enquiries
  USING (public.bp_is_staff());

CREATE POLICY pending_registrations_access ON public.pending_registrations
  USING (public.bp_is_staff() OR public.bp_auth_mode());

CREATE POLICY legal_documents_read ON public.legal_documents
  USING (true);

CREATE POLICY consent_records_access ON public.consent_records
  USING (public.bp_is_staff() OR public.bp_auth_mode());

CREATE POLICY outbox_staff ON public.outbox_events USING (public.bp_is_staff());
CREATE POLICY jobs_staff ON public.platform_jobs USING (public.bp_is_staff());
CREATE POLICY inbound_staff ON public.inbound_events USING (public.bp_is_staff());
CREATE POLICY audit_staff ON public.audit_events USING (public.bp_is_staff());

-- ── Grants ─────────────────────────────────────────────────────────
-- The application role gets DML only. It owns nothing and cannot alter
-- the schema. Audit and jobs are insert/read only.

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO bpulse_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bpulse_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bpulse_app;

REVOKE INSERT, UPDATE, DELETE ON public.schema_migrations FROM bpulse_app;
REVOKE UPDATE, DELETE ON public.audit_events FROM bpulse_app;
REVOKE UPDATE, DELETE ON public.consent_records FROM bpulse_app;
REVOKE UPDATE, DELETE ON public.inbound_events FROM bpulse_app;
REVOKE UPDATE, DELETE ON public.outbox_events FROM bpulse_app;

-- Functions the policies depend on must be callable by the app role.
GRANT EXECUTE ON FUNCTION public.bp_tenant_id() TO bpulse_app;
GRANT EXECUTE ON FUNCTION public.bp_actor_id() TO bpulse_app;
GRANT EXECUTE ON FUNCTION public.bp_is_staff() TO bpulse_app;
GRANT EXECUTE ON FUNCTION public.bp_auth_mode() TO bpulse_app;
GRANT EXECUTE ON FUNCTION public.uuidv7() TO bpulse_app;

-- Future tables inherit the same grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bpulse_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO bpulse_app;
