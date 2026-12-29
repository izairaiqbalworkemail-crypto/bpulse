-- Assertions for the synthetic Gate 4 rehearsal. Any failure raises.

DO $$
DECLARE
  n integer;
  msg_body text;
BEGIN
  SELECT count(*) INTO n FROM users;
  IF n <> 6 THEN RAISE EXCEPTION 'users expected 6, got %', n; END IF;

  SELECT count(*) INTO n FROM identities;
  IF n <> 6 THEN RAISE EXCEPTION 'identities expected 6, got %', n; END IF;

  SELECT count(*) INTO n FROM identities WHERE email = 'alice@northwind.rehearsal.invalid' AND verified_at IS NOT NULL;
  IF n <> 1 THEN RAISE EXCEPTION 'alice identity not verified'; END IF;

  SELECT count(*) INTO n FROM identities WHERE email = 'dana@northwind.rehearsal.invalid' AND verified_at IS NULL;
  IF n <> 1 THEN RAISE EXCEPTION 'dana should remain unverified'; END IF;

  SELECT count(*) INTO n FROM organizations;
  IF n <> 3 THEN RAISE EXCEPTION 'organizations expected 3, got %', n; END IF;

  SELECT count(*) INTO n FROM organization_memberships;
  IF n <> 5 THEN RAISE EXCEPTION 'memberships expected 5, got %', n; END IF;

  SELECT count(*) INTO n FROM organization_memberships
   WHERE user_id = '11111111-1111-4111-8111-111111111112' AND status = 'revoked';
  IF n <> 1 THEN RAISE EXCEPTION 'bob membership must stay revoked'; END IF;

  SELECT count(*) INTO n FROM organization_memberships
   WHERE user_id = '11111111-1111-4111-8111-111111111114';
  IF n <> 0 THEN RAISE EXCEPTION 'invited membership must not become access'; END IF;

  SELECT count(*) INTO n FROM projects;
  IF n <> 3 THEN RAISE EXCEPTION 'projects expected 3, got %', n; END IF;

  SELECT count(*) INTO n FROM projects WHERE id = '51111111-1111-4111-8111-111111111111'
    AND enquiry_id = '21111111-1111-4111-8111-111111111111';
  IF n <> 1 THEN RAISE EXCEPTION 'northwind project lost enquiry link'; END IF;

  SELECT count(*) INTO n FROM project_participants;
  IF n <> 3 THEN RAISE EXCEPTION 'participants expected 3, got %', n; END IF;

  SELECT count(*) INTO n FROM project_participants
   WHERE project_id = '51111111-1111-4111-8111-111111111112' AND visibility = 'internal';
  IF n <> 1 THEN RAISE EXCEPTION 'internal project must not become client-visible'; END IF;

  SELECT count(*) INTO n FROM project_participants
   WHERE user_id = '11111111-1111-4111-8111-111111111112';
  IF n <> 0 THEN RAISE EXCEPTION 'revoked bob must not hold a project grant'; END IF;

  SELECT count(*) INTO n FROM staff_assignments;
  IF n <> 2 THEN RAISE EXCEPTION 'staff assignments expected 2, got %', n; END IF;

  SELECT count(*) INTO n FROM staff_assignments
   WHERE project_id = '51111111-1111-4111-8111-111111111111'
     AND responsibility = 'Client-visible delivery lead';
  IF n <> 1 THEN RAISE EXCEPTION 'engineer responsibility lost'; END IF;

  SELECT count(*) INTO n FROM enquiries;
  IF n <> 2 THEN RAISE EXCEPTION 'enquiries expected 2, got %', n; END IF;

  SELECT count(*) INTO n FROM enquiries
   WHERE id = '21111111-1111-4111-8111-111111111111'
     AND campaign = 'spring-rehearsal'
     AND landing_path = '/check'
     AND workspace_consent = false
     AND status = 'won';
  IF n <> 1 THEN RAISE EXCEPTION 'enquiry attribution or consent flag wrong'; END IF;

  SELECT count(*) INTO n FROM consent_records;
  IF n <> 0 THEN RAISE EXCEPTION 'consent records were fabricated: %', n; END IF;

  SELECT count(*) INTO n FROM sessions;
  IF n <> 0 THEN RAISE EXCEPTION 'sessions must not migrate'; END IF;

  SELECT count(*) INTO n FROM credentials;
  IF n <> 0 THEN RAISE EXCEPTION 'credentials must not migrate'; END IF;

  SELECT count(*) INTO n FROM message_drafts;
  IF n <> 0 THEN RAISE EXCEPTION 'drafts must not migrate'; END IF;

  SELECT count(*) INTO n FROM conversations;
  IF n <> 1 THEN RAISE EXCEPTION 'conversations expected 1, got %', n; END IF;

  SELECT count(*) INTO n FROM messages;
  IF n <> 3 THEN RAISE EXCEPTION 'messages expected 3, got %', n; END IF;

  SELECT messages.body INTO msg_body FROM messages WHERE id = 'a1111111-1111-4111-8111-111111111111';
  IF msg_body <> 'Historical studio letter.' THEN RAISE EXCEPTION 'historical studio message lost'; END IF;

  SELECT messages.body INTO msg_body FROM messages WHERE id = 'a1111111-1111-4111-8111-111111111112';
  IF msg_body <> 'Historical client reply.' THEN RAISE EXCEPTION 'historical client message lost'; END IF;

  SELECT count(*) INTO n FROM messages WHERE body ILIKE '%INTERNAL commercial note%';
  IF n <> 0 THEN RAISE EXCEPTION 'commercial lead note leaked into messages'; END IF;

  SELECT count(*) INTO n FROM milestones;
  IF n <> 2 THEN RAISE EXCEPTION 'milestones expected 2, got %', n; END IF;

  SELECT count(*) INTO n FROM milestone_delays;
  IF n <> 1 THEN RAISE EXCEPTION 'milestone delay expected 1, got %', n; END IF;

  SELECT count(*) INTO n FROM project_updates;
  IF n <> 2 THEN RAISE EXCEPTION 'project updates expected 2, got %', n; END IF;

  SELECT count(*) INTO n FROM project_updates
   WHERE id = '71111111-1111-4111-8111-111111111112' AND (client_visible OR published_at IS NOT NULL);
  IF n <> 0 THEN RAISE EXCEPTION 'draft update became client-visible'; END IF;

  SELECT count(*) INTO n FROM deliverables;
  IF n <> 1 THEN RAISE EXCEPTION 'deliverables expected 1, got %', n; END IF;

  SELECT count(*) INTO n FROM deliverable_reviews
   WHERE id = '81111111-1111-4111-8111-111111111113' AND action = 'approved'
     AND version_id = '81111111-1111-4111-8111-111111111112'
     AND deliverable_id = '81111111-1111-4111-8111-111111111111';
  IF n <> 1 THEN RAISE EXCEPTION 'approval history lost'; END IF;

  SELECT count(*) INTO n FROM documents;
  IF n <> 2 THEN RAISE EXCEPTION 'documents expected 2, got %', n; END IF;

  SELECT count(*) INTO n FROM document_versions
   WHERE document_id = '91111111-1111-4111-8111-111111111111'
     AND storage_key = 'rehearsal/legacy/northwind/rehearsal-pack.pdf'
     AND checksum_sha256 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
     AND scan_status = 'pending';
  IF n <> 1 THEN RAISE EXCEPTION 'document metadata mismatch'; END IF;

  SELECT count(*) INTO n FROM document_versions WHERE scan_status = 'clean';
  IF n <> 0 THEN RAISE EXCEPTION 'migrated files must not be marked clean without a scan'; END IF;

  SELECT count(*) INTO n FROM integration_bindings WHERE provider = 'kept';
  IF n <> 3 THEN RAISE EXCEPTION 'kept bindings expected 3, got %', n; END IF;

  SELECT count(*) INTO n FROM decisions;
  IF n <> 1 THEN RAISE EXCEPTION 'decisions expected 1, got %', n; END IF;

  SELECT count(*) INTO n FROM notifications;
  IF n <> 1 THEN RAISE EXCEPTION 'notifications expected 1, got %', n; END IF;

  -- Access rule: alice may see the published project; the internal project stays internal.
  SELECT count(*) INTO n
    FROM project_participants pp
    JOIN organization_memberships m
      ON m.user_id = pp.user_id AND m.organization_id = pp.organization_id
   WHERE pp.user_id = '11111111-1111-4111-8111-111111111111'
     AND m.status = 'active'
     AND pp.revoked_at IS NULL
     AND pp.visibility = 'published';
  IF n <> 1 THEN RAISE EXCEPTION 'alice published access expected 1, got %', n; END IF;

  -- Tenant isolation: carol cannot see northwind rows by organization.
  SELECT count(*) INTO n FROM projects
   WHERE organization_id = '31111111-1111-4111-8111-111111111111'
     AND id = '51111111-1111-4111-8111-111111111113';
  IF n <> 0 THEN RAISE EXCEPTION 'contoso project leaked into northwind org'; END IF;
  IF (SELECT count(*) FROM knowledge_articles) <> 2 OR
     (SELECT count(*) FROM knowledge_revisions) <> 2 OR
     (SELECT count(*) FROM knowledge_articles a JOIN knowledge_revisions r ON r.article_id=a.id
      JOIN projects p ON p.id=a.project_id AND p.organization_id=a.organization_id
      WHERE a.status='published' AND a.slug='release-guide' AND r.body='Compare the versions before approving.') <> 1
     OR EXISTS (SELECT FROM knowledge_articles WHERE slug='studio' OR (slug='preview-guide' AND status<>'draft'))
     THEN RAISE EXCEPTION 'handbook scope, publication or revision mismatch'; END IF;
  IF (SELECT count(*) FROM handover_items WHERE area='source_code' AND status='done'
      AND project_id='51111111-1111-4111-8111-111111111111' AND detail='Open the repository.') <> 1
     OR EXISTS (SELECT FROM handover_confirmations)
     THEN RAISE EXCEPTION 'handover or receipt mismatch'; END IF;
END
$$;
