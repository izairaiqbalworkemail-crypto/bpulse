-- 0014 · workspace activity
--
-- "What changed since your last visit" is a real question and needs a real
-- answer. The only honest source is the time the person was last here.
--
-- One column on the user. It is written by the overview read, never by
-- client input, and it is never exposed to anyone else.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

COMMENT ON COLUMN public.users.last_seen_at IS
  'When this person last opened their workspace. Read once, then advanced.';
