-- Published guides may cite records in their own project. Revision metadata
-- is a snapshot, so changing a related title cannot rewrite an older guide.
ALTER TABLE public.knowledge_articles
  ADD COLUMN technical text NOT NULL DEFAULT '',
  ADD COLUMN review_on date,
  ADD COLUMN decision_id uuid REFERENCES public.decisions(id) ON DELETE RESTRICT,
  ADD COLUMN deliverable_id uuid REFERENCES public.deliverables(id) ON DELETE RESTRICT,
  ADD CONSTRAINT scoped_guide_links CHECK (
    project_id IS NOT NULL OR (decision_id IS NULL AND deliverable_id IS NULL)
  );
ALTER TABLE public.knowledge_revisions
  ADD COLUMN context jsonb NOT NULL DEFAULT '{}';

-- A proposal can cite a message without copying a private thread to the room.
ALTER TABLE public.decisions
  ADD COLUMN message_id uuid REFERENCES public.messages(id) ON DELETE RESTRICT;
