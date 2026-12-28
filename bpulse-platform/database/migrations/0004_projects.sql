-- 0004 · projects, participants, milestones
--
-- Membership is not access. A person must also be a participant on the
-- project, which is the single place project access is granted.

CREATE TABLE public.projects (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  reference       text NOT NULL,
  name            text NOT NULL,
  summary         text,
  stage           text NOT NULL DEFAULT 'scoping'
                    CHECK (stage IN ('scoping', 'active', 'paused', 'launched', 'closed')),
  health          text NOT NULL DEFAULT 'unknown'
                    CHECK (health IN ('on_track', 'at_risk', 'blocked', 'unknown')),
  timezone        text NOT NULL DEFAULT 'UTC',
  started_at      timestamptz,
  target_end_at   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, reference)
);

CREATE INDEX projects_organization_idx ON public.projects (organization_id, created_at DESC);

CREATE TABLE public.project_participants (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  role            text NOT NULL
                    CHECK (role IN ('owner', 'stakeholder', 'engineer', 'lead', 'observer')),
  visibility      text NOT NULL DEFAULT 'published'
                    CHECK (visibility IN ('published', 'internal')),
  granted_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  revoked_at      timestamptz,
  UNIQUE (project_id, user_id)
);

-- Access is only current while the membership is active and the
-- participant row is published. Revoking either is enough.
CREATE INDEX project_participants_user_idx
  ON public.project_participants (user_id) WHERE revoked_at IS NULL;

CREATE TABLE public.staff_assignments (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id      uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  responsibility  text NOT NULL DEFAULT '',
  assigned_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

CREATE TABLE public.milestones (
  id               uuid PRIMARY KEY DEFAULT public.uuidv7(),
  project_id       uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  organization_id  uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  title            text NOT NULL,
  detail           text,
  status           text NOT NULL DEFAULT 'planned'
                     CHECK (status IN ('planned', 'in_progress', 'completed', 'deferred')),
  owner_id         uuid REFERENCES public.users (id) ON DELETE SET NULL,
  target_at        timestamptz,
  is_estimate      boolean NOT NULL DEFAULT false,
  completed_at     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX milestones_project_idx ON public.milestones (project_id, target_at);

-- A published delay must explain itself. Without a reason and a recovery
-- plan the platform shows the slip as unexplained rather than hiding it.
CREATE TABLE public.milestone_delays (
  id            uuid PRIMARY KEY DEFAULT public.uuidv7(),
  milestone_id  uuid NOT NULL REFERENCES public.milestones (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  previous_at   timestamptz NOT NULL,
  revised_at    timestamptz,
  reason        text NOT NULL,
  recovery_plan text,
  recorded_by   uuid REFERENCES public.users (id) ON DELETE SET NULL,
  recorded_at   timestamptz NOT NULL DEFAULT now()
);
