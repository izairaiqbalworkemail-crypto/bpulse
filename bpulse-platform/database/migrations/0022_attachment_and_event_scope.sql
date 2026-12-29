-- Conversation participants may read a private file that was attached to a
-- message they can open. The scan gate still applies: an unclean version stays
-- hidden from everyone except the uploader and staff.
-- Workspace hints stay inside the projects and conversations the subscriber
-- can already open. Identifiers for another project are not replayed.

DROP POLICY IF EXISTS documents_read ON public.documents;
CREATE POLICY documents_read ON public.documents
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.project_participants pp
         WHERE pp.project_id = documents.project_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published')
      AND (
        status = 'published'
        OR created_by = public.bp_actor_id()
        OR EXISTS (
          SELECT 1
            FROM public.message_attachments a
            JOIN public.messages m ON m.id = a.message_id
            JOIN public.conversation_participants cp ON cp.conversation_id = m.conversation_id
           WHERE a.document_id = documents.id
             AND cp.user_id = public.bp_actor_id()
             AND cp.left_at IS NULL)
      )
    )
  );

DROP POLICY IF EXISTS document_versions_read ON public.document_versions;
CREATE POLICY document_versions_read ON public.document_versions
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND EXISTS (
        SELECT 1 FROM public.documents d
          JOIN public.project_participants pp ON pp.project_id = d.project_id
         WHERE d.id = document_versions.document_id
           AND pp.user_id = public.bp_actor_id()
           AND pp.revoked_at IS NULL
           AND pp.visibility = 'published'
           AND (
             d.created_by = public.bp_actor_id()
             OR (
               document_versions.scan_status = 'clean'
               AND (
                 d.status = 'published'
                 OR EXISTS (
                   SELECT 1
                     FROM public.message_attachments a
                     JOIN public.messages m ON m.id = a.message_id
                     JOIN public.conversation_participants cp ON cp.conversation_id = m.conversation_id
                    WHERE a.document_id = d.id
                      AND a.version_id = document_versions.id
                      AND cp.user_id = public.bp_actor_id()
                      AND cp.left_at IS NULL)
               )
             )
           )
      )
    )
  );

DROP POLICY IF EXISTS document_versions_update ON public.document_versions;
CREATE POLICY document_versions_update ON public.document_versions
  FOR UPDATE
  USING (public.bp_is_staff())
  WITH CHECK (public.bp_is_staff());

DROP POLICY IF EXISTS workspace_events_read ON public.workspace_events;
CREATE POLICY workspace_events_read ON public.workspace_events
  FOR SELECT
  USING (
    public.bp_is_staff()
    OR (
      organization_id = public.bp_tenant_id()
      AND (
        audience = 'org'
        OR (audience = 'user' AND audience_user_id = public.bp_actor_id())
      )
      AND (
        project_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.project_participants pp
           WHERE pp.project_id = workspace_events.project_id
             AND pp.user_id = public.bp_actor_id()
             AND pp.revoked_at IS NULL
             AND pp.visibility = 'published')
      )
      AND (
        conversation_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.conversation_participants cp
           WHERE cp.conversation_id = workspace_events.conversation_id
             AND cp.user_id = public.bp_actor_id()
             AND cp.left_at IS NULL)
      )
    )
  );
