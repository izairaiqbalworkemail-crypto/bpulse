-- 0005 · conversations and messages
--
-- A message is durable before the API acknowledges it. The row and its
-- outbox event are written in one transaction, so an email outage can
-- never lose a message and a retry can never duplicate one.

CREATE TABLE public.conversations (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  project_id      uuid REFERENCES public.projects (id) ON DELETE SET NULL,
  kind            text NOT NULL CHECK (kind IN ('project', 'topic', 'direct', 'organization')),
  topic           text,
  status          text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
  created_by      uuid REFERENCES public.users (id) ON DELETE SET NULL,
  last_message_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX conversations_organization_idx
  ON public.conversations (organization_id, last_message_at DESC NULLS LAST);
CREATE INDEX conversations_project_idx
  ON public.conversations (project_id) WHERE project_id IS NOT NULL;

CREATE TABLE public.conversation_participants (
  conversation_id uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  role            text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator')),
  joined_at       timestamptz NOT NULL DEFAULT now(),
  left_at         timestamptz,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX conversation_participants_user_idx
  ON public.conversation_participants (user_id) WHERE left_at IS NULL;

CREATE TABLE public.messages (
  id              uuid PRIMARY KEY DEFAULT public.uuidv7(),
  conversation_id uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  author_id       uuid REFERENCES public.users (id) ON DELETE SET NULL,
  author_kind     text NOT NULL CHECK (author_kind IN ('client', 'staff', 'system')),
  author_name     text NOT NULL DEFAULT '',
  body            text NOT NULL,
  format          text NOT NULL DEFAULT 'text' CHECK (format IN ('text', 'markdown')),
  reply_to_id     uuid REFERENCES public.messages (id) ON DELETE SET NULL,
  status          text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'withdrawn')),
  revision        integer NOT NULL DEFAULT 1,
  -- Client-supplied idempotency key. A retry of the same send returns the
  -- original row instead of creating a second message.
  operation_id    uuid,
  created_at      timestamptz NOT NULL DEFAULT now(),
  edited_at       timestamptz,
  UNIQUE (author_id, operation_id)
);

CREATE INDEX messages_conversation_idx ON public.messages (conversation_id, created_at, id);
CREATE INDEX messages_organization_idx ON public.messages (organization_id, created_at DESC);
CREATE INDEX messages_reply_idx ON public.messages (reply_to_id) WHERE reply_to_id IS NOT NULL;

-- Every edit keeps its previous text. A client reading history sees what
-- was actually said at the time.
CREATE TABLE public.message_revisions (
  id          uuid PRIMARY KEY DEFAULT public.uuidv7(),
  message_id  uuid NOT NULL REFERENCES public.messages (id) ON DELETE CASCADE,
  revision    integer NOT NULL,
  body        text NOT NULL,
  edited_by   uuid REFERENCES public.users (id) ON DELETE SET NULL,
  edited_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, revision)
);

-- Per-conversation read position. Unread counts are derived, never stored
-- separately, so they cannot drift from the messages themselves.
CREATE TABLE public.read_cursors (
  conversation_id    uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  user_id            uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  last_read_at       timestamptz NOT NULL,
  last_read_message_id uuid REFERENCES public.messages (id) ON DELETE SET NULL,
  updated_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

-- Drafts survive refresh and network loss. They expire because an
-- abandoned draft is a privacy liability, not an asset.
CREATE TABLE public.message_drafts (
  conversation_id uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  body            text NOT NULL DEFAULT '',
  revision        integer NOT NULL DEFAULT 1,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX message_drafts_expiry_idx ON public.message_drafts (expires_at);

CREATE TABLE public.message_reactions (
  message_id uuid NOT NULL REFERENCES public.messages (id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('ack', 'thanks', 'eyes', 'question')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id, kind)
);

CREATE TABLE public.saved_messages (
  user_id    uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  message_id uuid NOT NULL REFERENCES public.messages (id) ON DELETE CASCADE,
  saved_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id)
);
