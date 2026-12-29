-- An enquiry can precede an organization. Drafts stay with the verified
-- identity. A submission is final and available to intake reviewers.
CREATE TABLE public.project_briefs (
 enquiry_id uuid PRIMARY KEY REFERENCES public.enquiries(id) ON DELETE RESTRICT,
 user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
 answers jsonb NOT NULL CHECK (jsonb_typeof(answers)='object'),
 revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now(),
 submitted_at timestamptz
);
ALTER TABLE public.project_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_briefs FORCE ROW LEVEL SECURITY;
CREATE POLICY brief_owner ON public.project_briefs
 USING (user_id = public.bp_actor_id() AND NOT public.bp_is_staff()
  AND EXISTS (SELECT FROM public.enquiries e JOIN public.identities i ON i.email_normalized=e.email_normalized
    WHERE e.id=project_briefs.enquiry_id AND e.workspace_consent AND i.verified_at IS NOT NULL
    AND i.user_id=public.bp_actor_id()));
CREATE POLICY brief_intake ON public.project_briefs FOR SELECT
 USING (submitted_at IS NOT NULL AND public.bp_is_staff() AND EXISTS (
   SELECT FROM public.studio_grants g WHERE g.user_id=public.bp_actor_id()
   AND g.role='founder' AND g.revoked_at IS NULL));
CREATE POLICY brief_lock ON public.project_briefs AS RESTRICTIVE FOR UPDATE
 USING (submitted_at IS NULL) WITH CHECK (true);
GRANT SELECT,INSERT,UPDATE ON public.project_briefs TO bpulse_app;
