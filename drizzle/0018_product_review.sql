-- Existing assignments, commitments and submissions remain valid.
ALTER TABLE engagements
  ADD COLUMN time_zone text NOT NULL DEFAULT 'UTC',
  ADD COLUMN cover_id uuid REFERENCES project_documents(id) ON DELETE SET NULL;
ALTER TABLE milestones
  ADD COLUMN previous_target_at timestamptz,
  ADD COLUMN revision_reason text,
  ADD COLUMN client_action text;
ALTER TABLE project_updates
  ADD COLUMN screenshot_id uuid REFERENCES project_documents(id) ON DELETE SET NULL,
  ADD COLUMN milestone_id uuid REFERENCES milestones(id) ON DELETE SET NULL;
ALTER TABLE deliverable_versions
  ADD COLUMN screenshot_id uuid REFERENCES project_documents(id) ON DELETE SET NULL,
  ADD COLUMN walkthrough_url text,
  ADD COLUMN review_guide text;
ALTER TABLE engagement_engineers ADD COLUMN responsibility text;
