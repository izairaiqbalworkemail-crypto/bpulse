-- 0003 · consent and intake
--
-- Consent is evidence, not a flag. Every record names the purpose, the
-- exact terms version, the source form and when it was captured. A person
-- can enquire without ever becoming an account.

CREATE TABLE public.legal_documents (
  id           uuid PRIMARY KEY DEFAULT public.uuidv7(),
  slug         text NOT NULL,
  version      text NOT NULL,
  kind         text NOT NULL CHECK (kind IN ('terms', 'privacy', 'cookies', 'acceptable_use')),
  url          text NOT NULL,
  published_at timestamptz NOT NULL,
  UNIQUE (slug, version)
);

-- Consent evidence is append-only. Withdrawing consent writes a new row.
CREATE TABLE public.consent_records (
  id               uuid PRIMARY KEY DEFAULT public.uuidv7(),
  subject_type     text NOT NULL CHECK (subject_type IN ('identity', 'enquiry', 'user', 'pending_registration')),
  subject_id       uuid NOT NULL,
  purpose          text NOT NULL
                     CHECK (purpose IN ('workspace_access', 'account_security', 'marketing', 'research')),
  granted          boolean NOT NULL,
  document_slug    text NOT NULL,
  document_version text NOT NULL,
  source_form      text NOT NULL,
  ip               inet,
  user_agent       text,
  note             text,
  recorded_by      uuid,
  recorded_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX consent_subject_idx ON public.consent_records (subject_type, subject_id, recorded_at DESC);
CREATE INDEX consent_purpose_idx ON public.consent_records (purpose, granted, recorded_at DESC);

-- An enquiry is the front door. It is platform-level until a staff member
-- attaches it to an organization, and it never creates an account by itself.
CREATE TABLE public.enquiries (
  id             uuid PRIMARY KEY DEFAULT public.uuidv7(),
  reference      text NOT NULL UNIQUE,
  name           text NOT NULL,
  email          citext NOT NULL,
  email_normalized text NOT NULL,
  company        text,
  role           text,
  message        text NOT NULL,
  source         text NOT NULL DEFAULT 'website',
  landing_path   text,
  referrer_host  text,
  campaign       text,
  status         text NOT NULL DEFAULT 'received'
                   CHECK (status IN ('received', 'triaged', 'assessing', 'proposal', 'won', 'lost', 'closed')),
  organization_id uuid REFERENCES public.organizations (id) ON DELETE SET NULL,
  workspace_consent boolean NOT NULL DEFAULT false,
  workspace_consent_at timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiries_email_idx ON public.enquiries (email_normalized, created_at DESC);
CREATE INDEX enquiries_status_idx ON public.enquiries (status, created_at DESC);
CREATE INDEX enquiries_organization_idx ON public.enquiries (organization_id) WHERE organization_id IS NOT NULL;

-- A pending registration is a consented but unverified account. The
-- identity row is created before verification and stays unverified, so a
-- returning enquiry can resolve to the same person without exposing
-- whether the address already exists.
CREATE TABLE public.pending_registrations (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  identity_id     uuid REFERENCES public.identities (id) ON DELETE SET NULL,
  email_normalized text NOT NULL,
  enquiry_id      uuid REFERENCES public.enquiries (id) ON DELETE SET NULL,
  consent_id      uuid REFERENCES public.consent_records (id) ON DELETE SET NULL,
  status          text NOT NULL DEFAULT 'awaiting_verification'
                    CHECK (status IN ('awaiting_verification', 'verified', 'expired', 'abandoned')),
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  verified_at     timestamptz
);

CREATE UNIQUE INDEX pending_registrations_open_idx
  ON public.pending_registrations (email_normalized)
  WHERE status = 'awaiting_verification';

-- A client contact is a person the studio knows, independent of whether
-- they have ever signed in.
CREATE TABLE public.client_contacts (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id         uuid REFERENCES public.users (id) ON DELETE SET NULL,
  email_normalized text NOT NULL,
  name            text NOT NULL,
  title           text,
  phone           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, email_normalized)
);

-- An invitation is a request to join, never access. Accepting it and
-- verifying the address is what creates membership.
CREATE TABLE public.invitations (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  email_normalized text NOT NULL,
  role            text NOT NULL
                    CHECK (role IN ('owner', 'admin', 'project_lead', 'engineer', 'support', 'client')),
  invited_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  credential_id   uuid REFERENCES public.credentials (id) ON DELETE SET NULL,
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at      timestamptz NOT NULL,
  accepted_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- At most one open invitation per address per organization. Revoked and
-- accepted rows do not block a later invitation, so this is a partial
-- index rather than a table constraint.
CREATE UNIQUE INDEX invitations_open_idx
  ON public.invitations (organization_id, email_normalized)
  WHERE status = 'pending';
