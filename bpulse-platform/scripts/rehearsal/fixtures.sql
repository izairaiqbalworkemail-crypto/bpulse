-- Synthetic Gate 4 fixtures. Addresses use the reserved .invalid TLD.
-- No production snapshot and no real customer data.

INSERT INTO workspace_clients (id, email, display_name, created_at, verified_at, last_seen_at) VALUES
  ('11111111-1111-4111-8111-111111111111', 'alice@northwind.rehearsal.invalid', 'Alice', '2026-01-10T10:00:00Z', '2026-01-10T10:05:00Z', '2026-03-01T09:00:00Z'),
  ('11111111-1111-4111-8111-111111111112', 'bob@northwind.rehearsal.invalid', 'Bob', '2026-01-11T10:00:00Z', '2026-01-11T10:05:00Z', NULL),
  ('11111111-1111-4111-8111-111111111113', 'carol@contoso.rehearsal.invalid', 'Carol', '2026-02-01T10:00:00Z', '2026-02-01T10:05:00Z', NULL),
  ('11111111-1111-4111-8111-111111111114', 'dana@northwind.rehearsal.invalid', 'Dana', '2026-02-15T10:00:00Z', NULL, NULL);

INSERT INTO workspace_sessions (digest, client_id, expires_at) VALUES
  ('session-digest-must-not-migrate', '11111111-1111-4111-8111-111111111111', now() + interval '7 days');
INSERT INTO workspace_links (digest, client_id, expires_at) VALUES
  ('link-digest-must-not-migrate', '11111111-1111-4111-8111-111111111111', now() + interval '15 minutes');
INSERT INTO studio_link_uses (digest, expires_at) VALUES
  ('studio-digest-must-not-migrate', now() + interval '15 minutes');

INSERT INTO submissions (
  id, created_at, client_id, type, source, payload, email, status, request_id,
  landing_path, referrer_host, campaign, outcome, value_usd
) VALUES
  ('21111111-1111-4111-8111-111111111111', '2026-01-10T09:00:00Z',
   '11111111-1111-4111-8111-111111111111', 'project-enquiry', 'website',
   '{"name":"Alice Synthetic","company":"Northwind Synthetic","message":"We need a client workspace rehearsal."}'::jsonb,
   'alice@northwind.rehearsal.invalid', 'received', 'NW-1001',
   '/check', 'example.test', 'spring-rehearsal', 'won', 12000),
  ('21111111-1111-4111-8111-111111111112', '2026-02-01T09:00:00Z',
   '11111111-1111-4111-8111-111111111113', 'contact', 'website',
   '{"name":"Carol Synthetic","company":"Contoso Synthetic","message":"A second tenant for isolation."}'::jsonb,
   'carol@contoso.rehearsal.invalid', 'received', 'CO-2001',
   '/contact', NULL, NULL, 'new', NULL);

INSERT INTO submission_lead (
  submission_id, owner, qualification, next_action, proposal_status, internal_notes, updated_by
) VALUES (
  '21111111-1111-4111-8111-111111111111',
  'studio-owner', 'qualified', 'send proposal', 'draft',
  'INTERNAL commercial note that must not become a client message',
  'studio'
);

INSERT INTO client_project_view (
  submission_id, client_id, status, representative, source_version, sync_state, synced_at
) VALUES (
  '21111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'active', 'ada-lovelace', 3, 'synced', '2026-03-01T08:00:00Z'
);

INSERT INTO client_organizations (id, name) VALUES
  ('31111111-1111-4111-8111-111111111111', 'Northwind Synthetic'),
  ('31111111-1111-4111-8111-111111111112', 'Contoso Synthetic');

INSERT INTO client_memberships (id, organization_id, client_id, role, status, accepted_at, revoked_at) VALUES
  ('41111111-1111-4111-8111-111111111111', '31111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'owner', 'active', '2026-01-12T10:00:00Z', NULL),
  ('41111111-1111-4111-8111-111111111112', '31111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111112', 'member', 'revoked', '2026-01-13T10:00:00Z', '2026-02-20T10:00:00Z'),
  ('41111111-1111-4111-8111-111111111113', '31111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111113', 'owner', 'active', '2026-02-02T10:00:00Z', NULL),
  ('41111111-1111-4111-8111-111111111114', '31111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111114', 'member', 'invited', NULL, NULL);

INSERT INTO engagements (
  id, organization_id, name, summary, stage, visibility, kept_project_ref, time_zone, start_at
) VALUES
  ('51111111-1111-4111-8111-111111111111', '31111111-1111-4111-8111-111111111111',
   'Northwind workspace', 'Published client project', 'active', 'published',
   'kept-proj-northwind', 'UTC', '2026-01-15T00:00:00Z'),
  ('51111111-1111-4111-8111-111111111112', '31111111-1111-4111-8111-111111111111',
   'Northwind internal spike', 'Studio only', 'scoping', 'internal',
   NULL, 'UTC', NULL),
  ('51111111-1111-4111-8111-111111111113', '31111111-1111-4111-8111-111111111112',
   'Contoso workspace', 'Second tenant project', 'paused', 'published',
   'kept-proj-contoso', 'UTC', '2026-02-03T00:00:00Z');

INSERT INTO engagement_participants (engagement_id, client_id, role) VALUES
  ('51111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('51111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('51111111-1111-4111-8111-111111111113', '11111111-1111-4111-8111-111111111113', 'owner');

INSERT INTO engagement_requests (engagement_id, submission_id, client_id) VALUES
  ('51111111-1111-4111-8111-111111111111', '21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('51111111-1111-4111-8111-111111111113', '21111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111113');

INSERT INTO engagement_engineers (engagement_id, name, slug, role, responsibility, position) VALUES
  ('51111111-1111-4111-8111-111111111111', 'Ada Lovelace', 'ada-lovelace', 'engineer', 'Client-visible delivery lead', 0),
  ('51111111-1111-4111-8111-111111111113', 'Alan Turing', 'alan-turing', 'engineer', 'Paused-project contact', 0);

INSERT INTO milestones (
  id, engagement_id, title, detail, status, target_at, delay_reason, recovery_plan, previous_target_at, position
) VALUES
  ('61111111-1111-4111-8111-111111111111', '51111111-1111-4111-8111-111111111111',
   'Workspace rehearsal', 'Synthetic milestone', 'completed', '2026-02-01T00:00:00Z',
   NULL, NULL, NULL, 0),
  ('61111111-1111-4111-8111-111111111112', '51111111-1111-4111-8111-111111111111',
   'Approval loop', 'Slipped once', 'blocked', '2026-03-15T00:00:00Z',
   'Waiting on a synthetic review window', 'Resume after the rehearsal sign-off',
   '2026-03-01T00:00:00Z', 1);

INSERT INTO project_updates (
  id, engagement_id, title, changed, why_it_matters, client_can_test, technical_note,
  engineer_name, engineer_slug, next_step, status, version, published_at
) VALUES
  ('71111111-1111-4111-8111-111111111111', '51111111-1111-4111-8111-111111111111',
   'Rehearsal workspace opened', 'A synthetic workspace is readable.',
   'The customer can see published progress.', 'Open the project.',
   'Internal technical note', 'Ada Lovelace', 'ada-lovelace', 'Wait for review',
   'published', 1, '2026-02-10T12:00:00Z'),
  ('71111111-1111-4111-8111-111111111112', '51111111-1111-4111-8111-111111111111',
   'Draft not for the client', 'Still being written.',
   NULL, NULL, 'staff only', 'Ada Lovelace', 'ada-lovelace', NULL,
   'draft', 1, NULL);

INSERT INTO deliverables (id, engagement_id, milestone_id, title, summary, status, position) VALUES
  ('81111111-1111-4111-8111-111111111111', '51111111-1111-4111-8111-111111111111',
   '61111111-1111-4111-8111-111111111111', 'Rehearsal pack', 'Synthetic deliverable', 'approved', 0);

INSERT INTO deliverable_versions (
  id, deliverable_id, version, notes, demo_url, status, submitted_by, submitted_at, reviewed_by, reviewed_at, review_note
) VALUES
  ('81111111-1111-4111-8111-111111111112', '81111111-1111-4111-8111-111111111111',
   1, 'First synthetic submission', 'https://example.test/demo', 'approved',
   'Ada Lovelace', '2026-02-11T12:00:00Z', 'Alice Synthetic', '2026-02-12T12:00:00Z', 'Looks right');

INSERT INTO deliverable_reviews (
  id, deliverable_version_id, decision, note, actor, actor_name, created_at
) VALUES
  ('81111111-1111-4111-8111-111111111113', '81111111-1111-4111-8111-111111111112',
   'approved', 'Approved against version 1', 'client', 'Alice Synthetic', '2026-02-12T12:00:00Z');

INSERT INTO project_documents (
  id, engagement_id, deliverable_id, name, category, storage_key, byte_size, mime_type, checksum, version, uploaded_by, status
) VALUES
  ('91111111-1111-4111-8111-111111111111', '51111111-1111-4111-8111-111111111111',
   '81111111-1111-4111-8111-111111111111', 'rehearsal-pack.pdf', 'deliverable',
   'legacy/northwind/rehearsal-pack.pdf', 2048, 'application/pdf',
   'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
   1, 'Ada Lovelace', 'available'),
  ('91111111-1111-4111-8111-111111111112', '51111111-1111-4111-8111-111111111111',
   NULL, 'unscanned.bin', 'general',
   'legacy/northwind/unscanned.bin', 16, 'application/octet-stream',
   NULL, 1, 'Ada Lovelace', 'quarantined');

INSERT INTO conversation_messages (
  id, created_at, submission_id, client_id, author, subject, body, channel, delivery, sender_type, read_at
) VALUES
  ('a1111111-1111-4111-8111-111111111111', '2026-01-20T10:00:00Z',
   '21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'studio@breakthrough.rehearsal.invalid', 'Welcome', 'Historical studio letter.',
   'email', 'sent', 'studio', '2026-01-20T11:00:00Z'),
  ('a1111111-1111-4111-8111-111111111112', '2026-01-21T10:00:00Z',
   '21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'alice@northwind.rehearsal.invalid', NULL, 'Historical client reply.',
   'portal', 'sent', 'client', NULL),
  ('a1111111-1111-4111-8111-111111111113', '2026-01-22T10:00:00Z',
   '21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'studio@breakthrough.rehearsal.invalid', 'Follow up', 'Second historical studio letter.',
   'email', 'sent', 'studio', NULL);

INSERT INTO workspace_message_drafts (id, client_id, submission_id, body) VALUES
  ('b1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   '21111111-1111-4111-8111-111111111111', 'Draft that must not migrate');

INSERT INTO decision_records (
  id, engagement_id, decision, rationale, owner_name, decided_at, status
) VALUES
  ('c1111111-1111-4111-8111-111111111111', '51111111-1111-4111-8111-111111111111',
   'Keep the synthetic workspace published', 'The rehearsal needs a published decision.',
   'Ada Lovelace', '2026-02-13T12:00:00Z', 'published');

INSERT INTO client_notifications (id, client_id, kind, title, body, href, delivery) VALUES
  ('d1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'message', 'Studio replied', 'A historical notice', '/workspace', 'sent');

INSERT INTO knowledge_articles (id, engagement_id, slug, title, body, status, internal_note) VALUES
  ('e1111111-1111-4111-8111-111111111111','51111111-1111-4111-8111-111111111111',
   'release-guide','Release guide','Compare the versions before approving.','published','Private editorial note'),
  ('e1111111-1111-4111-8111-111111111112','51111111-1111-4111-8111-111111111111',
   'preview-guide','Preview guide','Unreleased instructions.','draft',NULL),
  ('e1111111-1111-4111-8111-111111111113',NULL,'studio','Studio','Unscoped article','published',NULL);

INSERT INTO handover_items (id, engagement_id, area, label, status, instructions, credential_ref) VALUES
  ('f1111111-1111-4111-8111-111111111111','51111111-1111-4111-8111-111111111111',
   'repository','Source code','transferred','Open the repository.','private-vault-reference');
