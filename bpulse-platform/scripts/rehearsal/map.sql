-- Map the isolated legacy rehearsal database into the isolated platform
-- rehearsal database. Every insert is idempotent on the preserved source id.
-- This file must never be pointed at bpulse_platform.

CREATE EXTENSION IF NOT EXISTS dblink;
SELECT format('dbname=bpulse_legacy_rehearsal host=127.0.0.1 port=%s user=%s', current_setting('port'),current_user) AS legacy_connection \gset

CREATE TABLE IF NOT EXISTS public.rehearsal_map_log (
  step text PRIMARY KEY,
  source_count integer NOT NULL,
  dest_count integer NOT NULL,
  ran_at timestamptz NOT NULL DEFAULT now()
);

-- Studio tenant. Customer organizations keep their legacy ids.
INSERT INTO public.organizations (id, name, slug, status)
VALUES ('00000000-0000-4000-8000-0000000000aa', 'Breakthrough Pulse', 'breakthrough-pulse', 'active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.organizations (id, name, slug, status, created_at, updated_at)
SELECT id, name,
       trim(both '-' FROM lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || left(id::text, 8),
       'active', created_at, updated_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, name, created_at, updated_at FROM client_organizations$$
  ) AS t(id uuid, name text, created_at timestamptz, updated_at timestamptz)
ON CONFLICT (id) DO NOTHING;

-- Customer identities. Verified when the legacy row proves verification.
INSERT INTO public.users (id, display_name, status, created_at, updated_at)
SELECT id,
       coalesce(nullif(display_name, ''), split_part(email, '@', 1)),
       CASE WHEN verified_at IS NOT NULL THEN 'active' ELSE 'pending' END,
       created_at, created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, email, display_name, verified_at, created_at FROM workspace_clients$$
  ) AS t(id uuid, email text, display_name text, verified_at timestamptz, created_at timestamptz)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.identities (user_id, email, email_normalized, verified_at, created_at)
SELECT id, email, lower(email), verified_at, created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, email, verified_at, created_at FROM workspace_clients$$
  ) AS t(id uuid, email text, verified_at timestamptz, created_at timestamptz)
ON CONFLICT (email) DO NOTHING;

-- Engineers have names, not user ids. Create stable studio users.
INSERT INTO public.users (id, display_name, status)
SELECT md5('bpulse-rehearsal-engineer:' || coalesce(slug, lower(name)))::uuid,
       name, 'active'
  FROM dblink(
    :'legacy_connection',
    $$SELECT DISTINCT name, slug FROM engagement_engineers$$
  ) AS t(name text, slug text)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.identities (user_id, email, email_normalized, verified_at)
SELECT md5('bpulse-rehearsal-engineer:' || coalesce(slug, lower(name)))::uuid,
       coalesce(slug, lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))) || '@engineers.rehearsal.invalid',
       coalesce(slug, lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))) || '@engineers.rehearsal.invalid',
       now()
  FROM dblink(
    :'legacy_connection',
    $$SELECT DISTINCT name, slug FROM engagement_engineers$$
  ) AS t(name text, slug text)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.organization_memberships (organization_id, user_id, role, status)
SELECT '00000000-0000-4000-8000-0000000000aa',
       md5('bpulse-rehearsal-engineer:' || coalesce(slug, lower(name)))::uuid,
       'engineer', 'active'
  FROM dblink(
    :'legacy_connection',
    $$SELECT DISTINCT name, slug FROM engagement_engineers$$
  ) AS t(name text, slug text)
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- Membership. Invited is not access. Revoked stays revoked.
INSERT INTO public.organization_memberships (id, organization_id, user_id, role, status, created_at, revoked_at)
SELECT id, organization_id, client_id,
       CASE role WHEN 'owner' THEN 'owner' ELSE 'client' END,
       CASE status WHEN 'revoked' THEN 'revoked' ELSE 'active' END,
       created_at, revoked_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, organization_id, client_id, role, status, created_at, revoked_at
        FROM client_memberships WHERE status IN ('active', 'revoked')$$
  ) AS t(id uuid, organization_id uuid, client_id uuid, role text, status text, created_at timestamptz, revoked_at timestamptz)
ON CONFLICT (organization_id, user_id) DO NOTHING;

INSERT INTO public.enquiries (
  id, reference, name, email, email_normalized, company, message, source,
  landing_path, referrer_host, campaign, status, organization_id,
  workspace_consent, created_at, updated_at
)
SELECT s.id, s.request_id,
       coalesce(s.payload->>'name', split_part(s.email, '@', 1), 'Unknown'),
       s.email, lower(s.email),
       s.payload->>'company',
       coalesce(s.payload->>'message', ''),
       coalesce(s.source, 'website'),
       s.landing_path, s.referrer_host, s.campaign,
       CASE s.outcome
         WHEN 'won' THEN 'won'
         WHEN 'lost' THEN 'lost'
         ELSE 'received'
       END,
       r.organization_id,
       false,
       s.created_at, s.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, request_id, payload, email, source, landing_path, referrer_host, campaign, outcome, created_at, client_id
        FROM submissions
       WHERE email IS NOT NULL
         AND type IN ('contact','project-enquiry','mission-builder','second-chair','direct','pulse-check',
                      'start','rescue','work','about','read','check-intake','match-email')$$
  ) AS s(id uuid, request_id text, payload jsonb, email text, source text, landing_path text,
         referrer_host text, campaign text, outcome text, created_at timestamptz, client_id uuid)
  LEFT JOIN dblink(
    :'legacy_connection',
    $$SELECT er.submission_id, e.organization_id
        FROM engagement_requests er
        JOIN engagements e ON e.id = er.engagement_id$$
  ) AS r(submission_id uuid, organization_id uuid) ON r.submission_id = s.id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (
  id, organization_id, reference, name, summary, stage, timezone, started_at, target_end_at, created_at, updated_at, enquiry_id
)
SELECT e.id, e.organization_id,
       'P-' || replace(e.id::text, '-', ''),
       e.name, e.summary,
       CASE e.stage
         WHEN 'completed' THEN 'launched'
         WHEN 'archived' THEN 'closed'
         ELSE e.stage
       END,
       coalesce(e.time_zone, 'UTC'),
       e.start_at, e.target_at, e.created_at, e.updated_at,
       r.submission_id
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, organization_id, name, summary, stage, time_zone, start_at, target_at, created_at, updated_at
        FROM engagements$$
  ) AS e(id uuid, organization_id uuid, name text, summary text, stage text, time_zone text,
         start_at timestamptz, target_at timestamptz, created_at timestamptz, updated_at timestamptz)
  LEFT JOIN dblink(
    :'legacy_connection',
    $$SELECT engagement_id, submission_id FROM engagement_requests$$
  ) AS r(engagement_id uuid, submission_id uuid) ON r.engagement_id = e.id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.project_participants (project_id, organization_id, user_id, role, visibility, created_at)
SELECT p.engagement_id, e.organization_id, p.client_id,
       CASE p.role WHEN 'owner' THEN 'owner' WHEN 'observer' THEN 'observer' ELSE 'stakeholder' END,
       CASE WHEN e.visibility = 'published' THEN 'published' ELSE 'internal' END,
       p.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT engagement_id, client_id, role, created_at FROM engagement_participants$$
  ) AS p(engagement_id uuid, client_id uuid, role text, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id, visibility FROM engagements$$
  ) AS e(id uuid, organization_id uuid, visibility text) ON e.id = p.engagement_id
ON CONFLICT (project_id, user_id) DO NOTHING;

INSERT INTO public.staff_assignments (project_id, organization_id, user_id, responsibility, assigned_at)
SELECT eng.engagement_id, e.organization_id,
       md5('bpulse-rehearsal-engineer:' || coalesce(eng.slug, lower(eng.name)))::uuid,
       coalesce(eng.responsibility, ''),
       eng.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT engagement_id, name, slug, responsibility, created_at FROM engagement_engineers$$
  ) AS eng(engagement_id uuid, name text, slug text, responsibility text, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = eng.engagement_id
ON CONFLICT (project_id, user_id) DO NOTHING;

INSERT INTO public.integration_bindings (
  organization_id, provider, external_id, status, metadata, last_sync_at
)
SELECT e.organization_id, 'kept', e.kept_project_ref, 'linked',
       jsonb_build_object('engagement_id', e.id),
       now()
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, organization_id, kept_project_ref FROM engagements WHERE kept_project_ref IS NOT NULL$$
  ) AS e(id uuid, organization_id uuid, kept_project_ref text)
ON CONFLICT (organization_id, provider, external_id) DO NOTHING;

INSERT INTO public.integration_bindings (
  organization_id, provider, external_id, status, external_revision, metadata, last_sync_at
)
SELECT e.organization_id, 'kept', 'enquiry:' || v.submission_id::text,
       CASE v.sync_state WHEN 'synced' THEN 'linked' WHEN 'failed' THEN 'stale' ELSE 'pending' END,
       v.source_version::text,
       jsonb_build_object('status', v.status, 'representative', v.representative, 'submission_id', v.submission_id),
       v.synced_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT v.submission_id, v.status, v.representative, v.source_version, v.sync_state, v.synced_at, er.engagement_id
        FROM client_project_view v
        JOIN engagement_requests er ON er.submission_id = v.submission_id$$
  ) AS v(submission_id uuid, status text, representative text, source_version bigint, sync_state text, synced_at timestamptz, engagement_id uuid)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = v.engagement_id
ON CONFLICT (organization_id, provider, external_id) DO NOTHING;

INSERT INTO public.milestones (
  id, project_id, organization_id, title, detail, status, target_at, is_estimate, completed_at, created_at, updated_at
)
SELECT m.id, m.engagement_id, e.organization_id, m.title, m.detail,
       CASE m.status
         WHEN 'active' THEN 'in_progress'
         WHEN 'awaiting_review' THEN 'in_progress'
         WHEN 'blocked' THEN 'deferred'
         WHEN 'completed' THEN 'completed'
         ELSE 'planned'
       END,
       m.target_at, m.is_estimate, m.completed_at, m.created_at, m.updated_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, title, detail, status, target_at, is_estimate, completed_at, created_at, updated_at
        FROM milestones$$
  ) AS m(id uuid, engagement_id uuid, title text, detail text, status text, target_at timestamptz,
         is_estimate boolean, completed_at timestamptz, created_at timestamptz, updated_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = m.engagement_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.milestone_delays (milestone_id, organization_id, previous_at, revised_at, reason, recovery_plan)
SELECT m.id, e.organization_id, m.previous_target_at, m.target_at, m.delay_reason, m.recovery_plan
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, previous_target_at, target_at, delay_reason, recovery_plan
        FROM milestones
       WHERE delay_reason IS NOT NULL AND previous_target_at IS NOT NULL$$
  ) AS m(id uuid, engagement_id uuid, previous_target_at timestamptz, target_at timestamptz, delay_reason text, recovery_plan text)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = m.engagement_id
 WHERE NOT EXISTS (
   SELECT 1 FROM public.milestone_delays d WHERE d.milestone_id = m.id AND d.reason = m.delay_reason
 );

INSERT INTO public.project_updates (
  id, project_id, organization_id, title, body, author_name, client_visible, published_at, created_at, updated_at,
  why, can_test, technical, next_action
)
SELECT u.id, u.engagement_id, e.organization_id, u.title, u.changed, coalesce(u.engineer_name, ''),
       (u.status IN ('published', 'corrected')),
       CASE WHEN u.status IN ('published', 'corrected') THEN u.published_at ELSE NULL END,
       u.created_at, u.updated_at, u.why_it_matters, u.client_can_test, u.technical_note, u.next_step
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, title, changed, why_it_matters, client_can_test, technical_note,
             engineer_name, next_step, status, published_at, created_at, updated_at
        FROM project_updates$$
  ) AS u(id uuid, engagement_id uuid, title text, changed text, why_it_matters text, client_can_test text,
         technical_note text, engineer_name text, next_step text, status text, published_at timestamptz,
         created_at timestamptz, updated_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = u.engagement_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.deliverables (id, project_id, organization_id, milestone_id, title, summary, status, created_at, updated_at)
SELECT d.id, d.engagement_id, e.organization_id, d.milestone_id, d.title, coalesce(d.summary, ''),
       CASE d.status
         WHEN 'approved' THEN 'approved'
         WHEN 'changes_requested' THEN 'changes_requested'
         ELSE 'in_review'
       END,
       d.created_at, d.updated_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, milestone_id, title, summary, status, created_at, updated_at
        FROM deliverables
       WHERE status <> 'draft'$$
  ) AS d(id uuid, engagement_id uuid, milestone_id uuid, title text, summary text, status text, created_at timestamptz, updated_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = d.engagement_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.deliverable_versions (
  id, deliverable_id, organization_id, number, what_changed, demo_url, testing_notes, status, submitted_by_name, submitted_at
)
SELECT v.id, v.deliverable_id, d.organization_id, v.version,
       coalesce(nullif(v.notes, ''), 'Historical submission'),
       coalesce(v.demo_url, ''),
       coalesce(v.review_guide, ''),
       CASE v.status
         WHEN 'approved' THEN 'approved'
         WHEN 'changes_requested' THEN 'changes_requested'
         ELSE 'submitted'
       END,
       coalesce(v.submitted_by, ''),
       coalesce(v.submitted_at, v.created_at)
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, deliverable_id, version, notes, demo_url, review_guide, status, submitted_by, submitted_at, created_at
        FROM deliverable_versions$$
  ) AS v(id uuid, deliverable_id uuid, version integer, notes text, demo_url text, review_guide text,
         status text, submitted_by text, submitted_at timestamptz, created_at timestamptz)
  JOIN public.deliverables d ON d.id = v.deliverable_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.deliverable_reviews (
  id, version_id, deliverable_id, organization_id, action, note, actor_name, created_at
)
SELECT r.id, r.deliverable_version_id, v.deliverable_id, d.organization_id,
       r.decision, coalesce(r.note, ''), coalesce(r.actor_name, r.actor), r.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, deliverable_version_id, decision, note, actor, actor_name, created_at FROM deliverable_reviews$$
  ) AS r(id uuid, deliverable_version_id uuid, decision text, note text, actor text, actor_name text, created_at timestamptz)
  JOIN public.deliverable_versions v ON v.id = r.deliverable_version_id
  JOIN public.deliverables d ON d.id = v.deliverable_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.documents (id, project_id, organization_id, title, category, status, created_at, updated_at)
SELECT doc.id, doc.engagement_id, e.organization_id, doc.name,
       CASE doc.category
         WHEN 'design' THEN 'design'
         WHEN 'handover' THEN 'handover'
         WHEN 'deliverable' THEN 'report'
         WHEN 'document' THEN 'report'
         ELSE 'other'
       END,
       CASE WHEN doc.status = 'available' THEN 'published' ELSE 'private' END,
       doc.created_at, doc.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, name, category, status, created_at FROM project_documents$$
  ) AS doc(id uuid, engagement_id uuid, name text, category text, status text, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = doc.engagement_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.document_versions (
  document_id, organization_id, number, filename, content_type, byte_size, storage_key, checksum_sha256,
  scan_status, uploaded_by_name, uploaded_at
)
SELECT doc.id, e.organization_id, doc.version, doc.name, doc.mime_type, doc.byte_size,
       'rehearsal/' || doc.storage_key,
       coalesce(doc.checksum, ''),
       'pending',
       coalesce(doc.uploaded_by, ''),
       doc.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, name, mime_type, byte_size, storage_key, checksum, version, uploaded_by, created_at
        FROM project_documents$$
  ) AS doc(id uuid, engagement_id uuid, name text, mime_type text, byte_size bigint, storage_key text,
           checksum text, version integer, uploaded_by text, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = doc.engagement_id
 WHERE NOT EXISTS (
   SELECT 1 FROM public.document_versions dv WHERE dv.document_id = doc.id AND dv.number = doc.version
 );

INSERT INTO public.decisions (
  id, project_id, organization_id, title, decision, reason, decided_by_name, decided_at, created_at
)
SELECT rec.id, rec.engagement_id, e.organization_id, rec.decision, rec.decision,
       coalesce(rec.rationale, rec.decision), coalesce(rec.owner_name, ''),
       coalesce(rec.decided_at, rec.created_at), rec.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, engagement_id, decision, rationale, owner_name, decided_at, created_at
        FROM decision_records WHERE status = 'published'$$
  ) AS rec(id uuid, engagement_id uuid, decision text, rationale text, owner_name text, decided_at timestamptz, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = rec.engagement_id
ON CONFLICT (id) DO NOTHING;

-- Never infer a tenant for a studio-wide article. Exclude working notes,
-- raw editor identities and credential references from customer content.
CREATE TEMP TABLE scoped_articles AS
SELECT a.*, p.organization_id
FROM dblink(:'legacy_connection',
  $$SELECT id, engagement_id, slug, title, category, body, status, created_at, updated_at
    FROM knowledge_articles WHERE engagement_id IS NOT NULL$$
) AS a(id uuid, engagement_id uuid, slug text, title text, category text,
       body text, status text, created_at timestamptz, updated_at timestamptz)
JOIN public.projects p ON p.id=a.engagement_id;

INSERT INTO public.knowledge_categories (organization_id, slug, title)
SELECT DISTINCT organization_id, replace(category,'_','-'), initcap(replace(category,'_',' '))
FROM scoped_articles ON CONFLICT (organization_id, slug) DO NOTHING;

-- A slug collision across two projects is an error requiring reconciliation.
INSERT INTO public.knowledge_articles
  (id, project_id, organization_id, category_id, slug, title, body, status, created_at, updated_at)
SELECT a.id, a.engagement_id, a.organization_id, c.id, a.slug, a.title, a.body, a.status, a.created_at, a.updated_at
FROM scoped_articles a JOIN public.knowledge_categories c
  ON c.organization_id=a.organization_id AND c.slug=replace(a.category,'_','-')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.knowledge_revisions (article_id, organization_id, revision, title, body, created_at)
SELECT id, organization_id, 1, title, body, updated_at FROM scoped_articles
ON CONFLICT (article_id, revision) DO NOTHING;

INSERT INTO public.handover_items
  (id, project_id, organization_id, area, title, status, owner_name, detail, created_at, updated_at)
SELECT h.id, h.engagement_id, p.organization_id,
       CASE h.area WHEN 'repository' THEN 'source_code' WHEN 'domain' THEN 'domains'
         WHEN 'database' THEN 'infrastructure' WHEN 'deployment' THEN 'infrastructure'
         WHEN 'accounts' THEN 'services' WHEN 'third_party' THEN 'services'
         WHEN 'maintenance' THEN 'responsibilities' WHEN 'issues' THEN 'instructions'
         ELSE h.area END,
       h.label, CASE WHEN h.status='transferred' THEN 'done' ELSE h.status END,
       coalesce(h.owner_party,''), coalesce(h.instructions,''), h.created_at, h.updated_at
FROM dblink(:'legacy_connection',
  $$SELECT id, engagement_id, area, label, status, owner_party, instructions, created_at, updated_at
    FROM handover_items$$
) AS h(id uuid, engagement_id uuid, area text, label text, status text, owner_party text,
       instructions text, created_at timestamptz, updated_at timestamptz)
JOIN public.projects p ON p.id=h.engagement_id
ON CONFLICT (id) DO NOTHING;

-- Conversations: one per legacy request thread. Id equals the submission id.
INSERT INTO public.conversations (
  id, organization_id, project_id, kind, status, last_message_at, created_at, updated_at
)
SELECT c.submission_id,
       coalesce(e.organization_id, m.organization_id),
       r.engagement_id,
       CASE WHEN r.engagement_id IS NULL THEN 'direct' ELSE 'project' END,
       CASE WHEN c.status = 'resolved' THEN 'closed' ELSE 'open' END,
       c.last_message_at, c.created_at, c.updated_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT submission_id, client_id, status, last_message_at, created_at, updated_at FROM client_conversations$$
  ) AS c(submission_id uuid, client_id uuid, status text, last_message_at timestamptz, created_at timestamptz, updated_at timestamptz)
  LEFT JOIN dblink(
    :'legacy_connection',
    $$SELECT submission_id, engagement_id FROM engagement_requests$$
  ) AS r(submission_id uuid, engagement_id uuid) ON r.submission_id = c.submission_id
  LEFT JOIN dblink(
    :'legacy_connection',
    $$SELECT id, organization_id FROM engagements$$
  ) AS e(id uuid, organization_id uuid) ON e.id = r.engagement_id
  LEFT JOIN dblink(
    :'legacy_connection',
    $$SELECT client_id, organization_id FROM client_memberships WHERE status = 'active'$$
  ) AS m(client_id uuid, organization_id uuid) ON m.client_id = c.client_id
 WHERE coalesce(e.organization_id, m.organization_id) IS NOT NULL
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.conversation_participants (conversation_id, user_id, role)
SELECT c.submission_id, c.client_id, 'member'
  FROM dblink(
    :'legacy_connection',
    $$SELECT submission_id, client_id FROM client_conversations$$
  ) AS c(submission_id uuid, client_id uuid)
  JOIN public.conversations conv ON conv.id = c.submission_id
ON CONFLICT (conversation_id, user_id) DO NOTHING;

INSERT INTO public.messages (
  id, conversation_id, organization_id, author_id, author_kind, author_name, body, status, created_at
)
SELECT msg.id, msg.submission_id, conv.organization_id,
       CASE WHEN msg.sender_type = 'client' THEN msg.client_id ELSE NULL END,
       CASE WHEN msg.sender_type = 'client' THEN 'client' ELSE 'staff' END,
       msg.author, msg.body, 'published', msg.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, submission_id, client_id, author, body, sender_type, created_at FROM conversation_messages$$
  ) AS msg(id uuid, submission_id uuid, client_id uuid, author text, body text, sender_type text, created_at timestamptz)
  JOIN public.conversations conv ON conv.id = msg.submission_id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.notifications (id, organization_id, user_id, kind, title, body, href, created_at)
SELECT n.id, m.organization_id, n.client_id,
       CASE n.kind
         WHEN 'approval' THEN 'deliverable'
         WHEN 'changes_requested' THEN 'deliverable'
         WHEN 'security' THEN 'system'
         WHEN 'account' THEN 'system'
         ELSE n.kind
       END,
       n.title, n.body, n.href, n.created_at
  FROM dblink(
    :'legacy_connection',
    $$SELECT id, client_id, kind, title, body, href, created_at FROM client_notifications$$
  ) AS n(id uuid, client_id uuid, kind text, title text, body text, href text, created_at timestamptz)
  JOIN dblink(
    :'legacy_connection',
    $$SELECT client_id, organization_id FROM client_memberships WHERE status = 'active'$$
  ) AS m(client_id uuid, organization_id uuid) ON m.client_id = n.client_id
 WHERE n.kind IN ('message', 'deliverable', 'update', 'decision', 'milestone', 'invitation', 'system',
                  'approval', 'changes_requested', 'security', 'account')
ON CONFLICT (id) DO NOTHING;

-- Consent is evidence. The legacy schema has no consent table, so this
-- migration writes none. Fabricating a grant would be a false record.

INSERT INTO public.rehearsal_map_log (step, source_count, dest_count, ran_at)
VALUES (
  'map',
  (SELECT count(*) FROM dblink(:'legacy_connection',
     $$SELECT id FROM workspace_clients$$) AS t(id uuid)),
  (SELECT count(*) FROM public.users),
  now()
)
ON CONFLICT (step) DO UPDATE
  SET source_count = EXCLUDED.source_count,
      dest_count = EXCLUDED.dest_count,
      ran_at = now();
