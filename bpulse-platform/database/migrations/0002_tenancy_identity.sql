-- 0002 · tenancy and identity
--
-- Organizations own everything. Users are people; identities are the
-- verified ways a person proves who they are. A user is never attached to
-- an organization implicitly.

CREATE TABLE public.organizations (
  id            uuid PRIMARY KEY DEFAULT public.uuidv7(),
  name          text NOT NULL,
  slug          text NOT NULL UNIQUE,
  status        text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'suspended', 'closed')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- One person, many verified emails, many organizations.
CREATE TABLE public.users (
  id            uuid PRIMARY KEY DEFAULT public.uuidv7(),
  display_name  text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'active', 'suspended', 'deleted')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- The email is the lookup key for passwordless sign-in. Uniqueness is on
-- the normalized (lowercased) address so two people cannot hold the same
-- inbox under different casing.
CREATE TABLE public.identities (
  id             uuid PRIMARY KEY DEFAULT public.uuidv7(),
  user_id        uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  email          citext NOT NULL UNIQUE,
  email_normalized text NOT NULL UNIQUE,
  verified_at    timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX identities_user_idx ON public.identities (user_id);

CREATE TABLE public.organization_memberships (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  role            text NOT NULL
                    CHECK (role IN ('owner', 'admin', 'project_lead', 'engineer', 'support', 'client')),
  status          text NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'revoked')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  revoked_at      timestamptz,
  UNIQUE (organization_id, user_id)
);

CREATE INDEX organization_memberships_user_idx
  ON public.organization_memberships (user_id) WHERE status = 'active';

-- Sessions hold only a digest of the presented token. The raw token exists
-- in the cookie and nowhere else, so a database read cannot forge a session.
CREATE TABLE public.sessions (
  id             uuid PRIMARY KEY DEFAULT public.uuidv7(),
  user_id        uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  token_digest   text NOT NULL UNIQUE,
  kind           text NOT NULL CHECK (kind IN ('client', 'staff')),
  ip             inet,
  user_agent     text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  last_seen_at   timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz NOT NULL,
  revoked_at     timestamptz
);

CREATE INDEX sessions_user_idx ON public.sessions (user_id, created_at DESC);
CREATE INDEX sessions_expiry_idx ON public.sessions (expires_at) WHERE revoked_at IS NULL;

-- Single-use, purpose-bound credentials. We store a digest, never the token.
-- The expiry is short because a token in transit is a liability.
CREATE TABLE public.credentials (
  id           uuid PRIMARY KEY DEFAULT public.uuidv7(),
  identity_id  uuid NOT NULL REFERENCES public.identities (id) ON DELETE CASCADE,
  purpose      text NOT NULL
                 CHECK (purpose IN ('sign_in', 'invitation', 'recovery', 'reauth')),
  token_digest text NOT NULL UNIQUE,
  expires_at   timestamptz NOT NULL,
  consumed_at  timestamptz,
  attempts     integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX credentials_identity_idx ON public.credentials (identity_id, created_at DESC);
CREATE INDEX credentials_expiry_idx ON public.credentials (expires_at) WHERE consumed_at IS NULL;
