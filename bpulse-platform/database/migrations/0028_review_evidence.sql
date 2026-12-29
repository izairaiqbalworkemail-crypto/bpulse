-- A submitted version may pin an exact published file. Withdrawal must
-- remove access even from historical comparisons.
ALTER TABLE public.deliverable_versions
  ADD COLUMN evidence_version_id uuid REFERENCES public.document_versions(id) ON DELETE RESTRICT;
ALTER TABLE public.deliverable_reviews
  ADD COLUMN location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 240);

-- Allow status transitions but never rewrite submitted material.
CREATE FUNCTION public.bp_protect_submission() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status') THEN
    RAISE EXCEPTION 'submitted versions are immutable';
  END IF;
  RETURN NEW;
END
$$;
REVOKE ALL ON FUNCTION public.bp_protect_submission() FROM PUBLIC;
CREATE TRIGGER protect_submission BEFORE UPDATE ON public.deliverable_versions
  FOR EACH ROW EXECUTE FUNCTION public.bp_protect_submission();
