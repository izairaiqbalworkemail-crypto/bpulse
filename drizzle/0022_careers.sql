-- Existing role IDs, application IDs, scores and history remain authoritative.
alter table roles add column if not exists profile jsonb not null default '{}';
alter table applications
  add column if not exists introduction text,
  add column if not exists portfolio text,
  add column if not exists state text not null default 'active',
  add column if not exists assignee text,
  add column if not exists interview_at timestamptz,
  add column if not exists sample jsonb,
  add column if not exists offer jsonb,
  add column if not exists onboarding jsonb,
  add column if not exists privacy_request text;
-- Do not force a unique constraint over historical duplicates. Serialize new
-- applications by normalized address and role inside the write transaction.
create index if not exists application_address on applications(lower(email), role_id);
create index if not exists application_queue on applications(role_id, state, submitted_at desc, id);
create index if not exists application_recency on applications(submitted_at desc, id);
create index if not exists application_workload on applications(state, assignee);
create index if not exists diagnostic_application on diagnostics(application_id);
create index if not exists gate_history on gate_events(application_id, occurred_at);
create table if not exists career_messages (
  id uuid primary key default gen_random_uuid(),
  application_id text not null references applications(id),
  kind text not null, body text not null, created_at timestamptz not null default now(),
  available_at timestamptz not null default now(), attempts int not null default 0,
  state text not null default 'queued', provider_id text,
  access_digest text unique, expires_at timestamptz, used_at timestamptz
);
create index if not exists career_delivery on career_messages(state,available_at);
create index if not exists career_thread on career_messages(application_id,created_at);
create table if not exists career_sessions (
  digest text primary key, application_id text not null references applications(id),
  expires_at timestamptz not null
);
create index if not exists career_expiry on career_sessions(expires_at);
create table if not exists career_reviews (
  id uuid primary key default gen_random_uuid(), application_id text not null references applications(id),
  reviewer text not null, decision text, assessment jsonb, submitted_at timestamptz,
  unique(application_id,reviewer)
);
create index if not exists reviewer_queue on career_reviews(reviewer,submitted_at);
