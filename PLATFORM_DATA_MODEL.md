# PLATFORM DATA MODEL

**Scope:** what exists, what is missing, and what to add — with the exact
migration order. No destructive change is proposed.

**Sources:** `bpulse2/src/lib/db/schema.ts`, `bpulse2/drizzle/0000–0008`,
`kept/src/infrastructure/db/schema/index.ts`, `kept/drizzle/023_client_enquiries.sql`
(on `mission/001-client-integration`), `kept/db/dev/0000_full_schema_baseline.sql`.

---

## 1. bpulse — current tables

### 1.1 Identity and sessions

```sql
workspace_clients (
  id           uuid pk default gen_random_uuid(),
  email        text not null unique check (email = lower(btrim(email))),
  created_at   timestamptz not null default now(),
  verified_at  timestamptz
)

workspace_links (
  digest       text pk,                 -- sha256 of the opaque token
  client_id    uuid not null references workspace_clients(id) on delete cascade,
  expires_at   timestamptz not null     -- 15 minutes
)
index workspace_links_expiry (expires_at)

workspace_sessions (
  digest       text pk,
  client_id    uuid not null references workspace_clients(id) on delete cascade,
  expires_at   timestamptz not null     -- 7 days
)
index workspace_sessions_expiry (expires_at)

transactional_mail (
  provider_id  text pk,                 -- Resend id
  accepted_at  timestamptz not null default now(),
  outcome      text not null default 'accepted'
               check (outcome in ('accepted','delivered','failed')),
  event_at     timestamptz
)
```

Notes:
- The token itself is never stored; only `sha256(token)`. Redemption is a
  `DELETE … RETURNING`, so a race yields exactly one winner.
- `workspace_clients` has **no organisation column** and **no role column**. This
  is the multi-org gap (F5).
- `workspace_sessions` has no `created_at` and no user-agent. Fine for the
  threat model; not auditable.

### 1.2 Enquiries

```sql
submissions (
  id              uuid pk default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  client_id       uuid references workspace_clients(id),
  request_digest  text,                  -- sha256 of canonicalised payload
  type            text not null,         -- 13 known enquiry types
  source          text,
  payload         jsonb not null,
  email           text,
  status          text not null default 'received',
  budget          text,
  timeline        text,
  state           text,
  outcome         text not null default 'new',
  outcome_at      timestamptz,
  value_usd       numeric(12,2),
  request_id      text not null unique,
  landing_path    text,
  referrer_host   text,
  campaign        text
)
index submissions_client_time (client_id, created_at desc, id)
```

`status` vocabulary (studio pipeline): `received, triaged, contacted,
awaiting_client, qualified, closed` (`src/lib/admin/submissions.ts:17`).

`payload` is the raw validated field set. It contains names, emails, project
descriptions and sometimes repository URLs. **The workspace never selects it**
(`src/app/workspace/page.tsx:34`).

### 1.3 Supporting tables

| Table | Key columns | Owner |
|---|---|---|
| `reads` | `token` uuid pk, `source`, `email`, `title`, `document` jsonb | bpulse |
| `match_events` | `id` uuid pk, `input_hash`, `description`, `stack` jsonb, `results` jsonb, `session` | bpulse |
| `match_outcomes` | `id`, `match_event_id`, `outcome`, `occurred_at` | bpulse |
| `ops_audit_log` | `id`, `actor`, `action`, `target`, `ip_hash`, `metadata` | bpulse, append-only |
| `ops_report_meta` | `slug` pk, `company`, `status`, `view_count` | bpulse |
| `roles`, `applications`, `diagnostics`, `gate_events` | careers flow | bpulse |
| `legal_docs` | `slug` pk, `version`, `status`, `changelog` jsonb | **schema only, no migration (F7)** |

---

## 2. bpulse — dead schema (do not extend)

`supabase/migrations/20260906120000_portal_schema.sql` defines 12 tables:

```
organisations, memberships, engagements, documents, findings,
scope_versions, change_orders, progress, updates, assignments,
handover, audit_log
```

with RLS in `20260906120100_portal_rls.sql` keyed on `auth.uid()` and helper
functions `is_portal_admin()`, `can_read_org()`, `can_read_engagement()`.

**Nothing in `src/` uses it.** There is no Supabase client, no `SUPABASE_*` read
in `src/lib/env.ts`, and `src/lib/portal/seed.ts` returns `src/content/demo.ts`
sample data. It is a prior design that was abandoned in favour of
`workspace_clients` + Kept.

Two risks:
1. A future agent reads `memberships (user_id, org_id, role)` and assumes
   multi-org exists. It does not.
2. The RLS helper names (`can_read_engagement`) imply a portal that never
   shipped.

**Action:** leave the files, but mark them. Add a one-line header to each
migration: `-- SUPERSEDED: see drizzle/0008 and PLATFORM_ARCHITECTURE.md. Not applied.`

---

## 3. Kept — current tables (41)

### 3.1 Tenancy and people

```sql
organizations (
  id uuid pk, name text, slug text unique, timezone text default 'UTC',
  trial_started_at timestamptz, trial_ends_at timestamptz,
  created_at, updated_at
)

people (
  id uuid pk,
  org_id uuid references organizations(id),      -- NULL until onboarded
  auth_user_id text,                             -- provider identity
  name text, email text,
  role person_role not null default 'developer', -- owner|ceo|admin|manager|team_lead|developer|qa|bd
  active boolean default true,
  search_vector tsvector generated
)
unique people_email_idx (email)          -- GLOBAL, not per-org
index people_auth_user_idx (auth_user_id)

organization_invites (
  id uuid pk, org_id, email, role, team_id,
  token_hash text unique, invited_by, expires_at,
  accepted_at, revoked_at, created_at
)
```

The global unique email is the structural reason a person cannot be staff in two
organisations, and the reason a client cannot be modelled as a `people` row.

### 3.2 Delivery

```sql
clients (
  id uuid pk, org_id, name, contact_name, email,
  technical_level client_technical_level default 'moderate',
  communication_tone, preferred_detail, preferred_language,
  terminology_notes, communication_notes, notes,
  search_vector tsvector generated
)

projects (
  id uuid pk, org_id, client_id, name, slug,
  description, status project_status default 'active',
  created_from_lead boolean, primary_owner_id uuid references people(id),
  search_vector tsvector generated
)
unique projects_org_slug_idx (org_id, slug)

project_assignments (
  id uuid pk, org_id, project_id, person_id,
  role project_assignment_role default 'contributor', assigned_by
)
unique project_assignments_project_person_idx (project_id, person_id)

tasks (id, org_id, project_id, assigned_to, created_by, type, title, context,
       priority, requires_daily_update, source, planned_week, start_date,
       due_date, checklist jsonb, time_estimate, time_spent,
       seen_at, acknowledged_at, started_at, submitted_at,
       acknowledgement_required, created_at, updated_at, completed_at)

task_state (task_id unique, org_id, status, last_update_at, last_update_note,
            open_blocker_id, updated_at)

task_updates (id, org_id, task_id, person_id, work_date, choice,
              note, waiting_on_type, waiting_on_person_id, ai_suggested,
              created_at, edited_at)
unique task_updates_task_date_idx (task_id, work_date)

blockers (id, org_id, project_id, task_id, opened_by, description,
          waiting_on_type, waiting_on_person_id, status, opened_at, resolved_at)

commitments (id, org_id, project_id, task_id, owner_id, text, due_at,
             source_message_id, status, confirmed_by_human, created_at, updated_at)
```

### 3.3 Communication and evidence

```sql
client_messages (
  id uuid pk, org_id, project_id, client_id,
  direction message_direction,      -- inbound | outbound
  channel message_channel,          -- email | slack | github
  text, sent_by, inbound_message_id, occurred_at, created_at
)

reply_drafts (
  id uuid pk, org_id, project_id, inbound_message_id, developer_id, ai_run_id,
  draft_text, final_text, instructions, version, superseded_at, sent_message_id,
  claim_flags jsonb,               -- {claim, class, evidenceFound, evidenceRefs}[]
  status reply_draft_status        -- draft|approved|discarded|sent
)

activity_events (
  id uuid pk, org_id, project_id, task_id, actor_id,
  event_type text, payload jsonb, occurred_at
)

external_events (
  id uuid pk, org_id, source, external_event_id, external_type,
  project_id, raw_payload jsonb, normalized_event_id, processed, received_at
)
unique external_events_source_event_idx (source, external_event_id)
```

### 3.4 Knowledge

```sql
project_facts (id, org_id, project_id, fact_type, fact, source,
               source_type default 'manual', confidence, added_by, created_at, updated_at)

project_imports (id, org_id, client_id, target_project_id, status,
                 file_type, …)

imported_knowledge (id, org_id, project_id, import_id, topic, content,
                    search_vector tsvector generated, source_file,
                    source_type default 'import', tags jsonb, embedding jsonb,
                    created_at, updated_at)

source_files (id, org_id, project_id, source_type, path, content_hash,
              repository_id, repository_owner, repository_name, branch,
              blob_sha, commit_sha, status, last_processed_at)
unique source_files_project_source_path_idx (org_id, project_id, source_type, path)

imported_knowledge_sources (knowledge_id, source_file_id)  -- m:n
project_fact_sources      (fact_id, source_file_id)        -- m:n

project_overviews (id, org_id, project_id, content, model, prompt_version,
                   sources jsonb, created_at, updated_at)
unique project_overviews_org_project_idx (org_id, project_id)

knowledge_proposals (id, org_id, project_id, change_type, kind,
                     target_fact_id, target_knowledge_id, proposed_*,
                     provenance jsonb, rationale, confidence, status,
                     reviewed_by, reviewed_at)
```

`knowledge_proposals` is the "AI proposes, human approves" boundary. Nothing is
applied until `status` moves off `pending` by a person.

### 3.5 Operations

`teams`, `team_members`, `notifications`, `work_sessions`, `break_sessions`,
`qa_tasks`, `qa_task_attachments`, `task_attachments`, `task_context_links`,
`weekly_plans`, `project_integrations`, `github_installations`,
`github_sync_jobs`, `organization_ai_providers`, `organization_ai_routing`,
`ai_runs`, `organization_billing`, `billing_events`.

---

## 4. Integration tables (Kept, on `mission/001-client-integration`)

```sql
create unique index clients_org_id_pair on clients(org_id, id);
create unique index projects_client_triple on projects(org_id, client_id, id);

integration_clients (
  org_id      uuid not null,
  integration text not null,          -- 'bpulse'
  subject_id  uuid not null,          -- bpulse workspace_clients.id
  client_id   uuid not null,
  primary key (org_id, integration, subject_id),
  unique (org_id, integration, client_id),
  foreign key (org_id, client_id) references clients(org_id, id) on delete cascade
);

integration_enquiries (
  org_id      uuid not null,
  integration text not null,
  event_id    uuid not null,          -- bpulse submissions.id
  client_id   uuid not null,
  project_id  uuid,                   -- ← NEVER WRITTEN (F3)
  received_at timestamptz not null default now(),
  primary key (org_id, integration, event_id),
  foreign key (org_id, integration, client_id)
    references integration_clients(org_id, integration, client_id) on delete cascade,
  foreign key (org_id, client_id, project_id)
    references projects(org_id, client_id, id) on delete set null (project_id)
);

integration_representatives (
  org_id      uuid not null references organizations(id) on delete cascade,
  integration text not null,
  person_id   uuid not null references people(id) on delete cascade,
  public_slug text not null check (public_slug ~ '^[a-z0-9-]{1,64}$'),
  primary key (org_id, integration, person_id)
);
```

RLS: `ENABLE` + `FORCE`, policy
`org_id = nullif(current_setting('app.current_org_id',''),'')::uuid`, grants
`SELECT` on all three to `kept_app`, `INSERT` on `integration_clients` and
`integration_enquiries` only.

**The composite FK is the elegant part.** `(org_id, client_id, project_id)` means
an enquiry can only ever point at a project that belongs to the same client in
the same org. A cross-client link is rejected by the database, not by application
code. This is the pattern to preserve when adding the binding writer.

---

## 5. Entity relationships

```
bpulse
  workspace_clients 1───* workspace_links
  workspace_clients 1───* workspace_sessions
  workspace_clients 1───* submissions 1───0..1 reads
                                     1───* client_replies        (proposed)
                                     1───0..1 enquiry_binding    (proposed)

Kept
  organizations 1───* people
  organizations 1───* clients 1───* projects 1───* tasks
  projects      1───* project_assignments *───1 people
  tasks         1───* task_updates
  tasks         1───1 task_state
  tasks         1───* blockers
  projects      1───* commitments
  projects      1───* client_messages 1───* reply_drafts
  projects      1───* imported_knowledge
  projects      1───1 project_overviews
  projects      1───* activity_events

Bridge
  workspace_clients.id  ──subject_id──▶  integration_clients.subject_id
  integration_clients.client_id ─────────▶ clients.id
  integration_enquiries.event_id ────────▶ submissions.id
  integration_enquiries.project_id ──────▶ projects.id
  integration_representatives.person_id ─▶ people.id
```

---

## 6. Identity resolution rules

| Situation | Rule | Where |
|---|---|---|
| New email, new enquiry | Insert `workspace_clients`, link submission | `enquiry.ts:73` |
| Known email, new enquiry | `ON CONFLICT (email) DO UPDATE`, same client id | `enquiry.ts:73` |
| Same `request_id`, same payload | Return original id, write nothing | `enquiry.ts:83` |
| Same `request_id`, different payload | `409 DuplicateConflict` | `enquiry.ts:86` |
| First Kept contact for a subject | Insert `integration_clients` | branch `enquiries.ts:44` |
| Subject exists, email changed | `409 BindingConflict` | branch `:38` |
| Two Kept clients share the email | `409` | branch `:41` |
| Kept client already mapped to another subject | `409` | branch `:43` |
| Email already a Kept client | Reuse it, insert binding | branch `:40` |

Email normalisation is `trim().toLowerCase()` on both sides, with a
`CHECK (email = lower(btrim(email)))` on `workspace_clients`. Kept compares with
`lower(btrim(...))`. The two are equivalent.

---

## 7. Proposed additions

Each is additive and independently reversible. Migration numbers assume Kept
`031` and bpulse `0009` are next.

### 7.1 Kept `031_enquiry_binding.sql` — make status resolvable

No new table is required. The column exists. What is missing is a writer and an
audit trail.

```sql
-- Guard: an enquiry may bind to a project of its own client, in its own org.
-- The composite FK already enforces the relationship; this adds the audit row.
create or replace function bind_integration_enquiry(
  p_org uuid, p_integration text, p_event uuid, p_project uuid, p_actor uuid
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update integration_enquiries e
     set project_id = p_project
   where e.org_id = p_org
     and e.integration = p_integration
     and e.event_id = p_event
     and e.project_id is null;

  if not found then
    raise exception 'enquiry already bound or not found';
  end if;

  insert into activity_events (org_id, project_id, actor_id, event_type, payload)
  values (p_org, p_project, p_actor, 'integration.enquiry.bound',
          jsonb_build_object('event_id', p_event, 'integration', p_integration));
end;
$$;

revoke execute on function bind_integration_enquiry(uuid,text,uuid,uuid,uuid) from public;
grant execute on function bind_integration_enquiry(uuid,text,uuid,uuid,uuid) to kept_app;
```

A unique partial index makes "one enquiry, one project" a database fact:

```sql
create unique index integration_enquiries_bound_idx
  on integration_enquiries(org_id, integration, event_id)
  where project_id is not null;
```

> Shortcut: the function is `security definer` so the app role can write an
> audit row without a new grant matrix. Upgrade when Kept introduces a general
> "staff action" audit helper.

### 7.2 bpulse `0009_client_replies.sql` — make replies readable

```sql
create table if not exists client_replies (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  submission_id uuid not null references submissions(id) on delete cascade,
  client_id     uuid not null references workspace_clients(id) on delete cascade,
  author        text not null,             -- studio email from the session
  subject       text not null,
  body          text not null,
  channel       text not null default 'email',
  delivery      text not null default 'pending'
                check (delivery in ('pending','sent','failed')),
  sent_at       timestamptz
);
create index client_replies_submission_idx on client_replies(submission_id, created_at desc);
create index client_replies_client_idx on client_replies(client_id, created_at desc);

alter table client_replies enable row level security;
revoke all on client_replies from public;
```

`client_id` is denormalised on purpose: the workspace lists replies by client
without joining through `submissions`, and the row is self-contained if a
submission is ever archived.

### 7.3 bpulse `0010_client_project_view.sql` — stop calling Kept on every render

**Implemented in Mission 003** (`drizzle/0010_client_project_view.sql`). The
projection is read on every workspace render and Kept is never called during a
render. Synchronization is durable work in `client_sync_queue` with bounded
retries, a version guard, and scheduled reconciliation; the workspace shows a
freshness indicator and keeps the last confirmed status through an outage. See
`docs/MISSION-003.md`.

```sql
create table if not exists client_project_view (
  submission_id  uuid primary key references submissions(id) on delete cascade,
  client_id      uuid not null references workspace_clients(id) on delete cascade,
  status         text,
  representative text,
  synced_at      timestamptz not null default now(),
  source         text not null default 'kept'
);
create index client_project_view_client_idx on client_project_view(client_id, synced_at desc);
```

Write on read (upsert after a successful `syncRequests`), read from the table,
and fall back to a live call only on a miss. This turns Kept availability from a
page-load dependency into a freshness indicator.

### 7.4 Future: `workspace_client_orgs` (multi-org, only when a second studio exists)

```sql
create table if not exists workspace_client_orgs (
  client_id uuid not null references workspace_clients(id) on delete cascade,
  org_key   text not null,               -- matches Kept integration key
  role      text not null default 'client' check (role in ('client','viewer')),
  joined_at timestamptz not null default now(),
  primary key (client_id, org_key)
);
```

Then `submissions.org_key text` and a partial unique on
`(client_id, org_key, request_id)`. Not now — no second tenant exists, and the
contract already supports it via the composite PK on `integration_clients`.

---

## 8. Lifecycle, retention, deletion

| Data | Written by | Read by | Deleted when |
|---|---|---|---|
| `workspace_clients` | intake | workspace, admin | never today — **no erasure path (F11)** |
| `workspace_links` | `issueLink` | `redeem` | on redeem, on next issue (expiry sweep) |
| `workspace_sessions` | `redeem` | `currentClient` | on logout, on next issue |
| `submissions` | intake | admin, workspace (4 cols) | never |
| `client_replies` (new) | admin reply | workspace | with submission (`on delete cascade`) |
| `integration_enquiries` | Kept reconcile | workspace via API | never; `on delete set null` on project |
| `integration_clients` | Kept reconcile | every reconcile | with client (`on delete cascade`) |
| `activity_events` | Kept mutations | timeline | never (append-only) |

**Gap:** there is no GDPR-style erasure for a client. Deleting
`workspace_clients` would orphan submissions (FK has no cascade). The correct
path is an anonymisation function that replaces email with a hash and blanks
`payload`, not a delete. Not required for the first release, but must be
designed before the first enterprise client asks.

---

## 9. Migration order and rollback

| # | Migration | Type | Rollback |
|---|---|---|---|
| 1 | Kept `023_client_enquiries.sql` | additive tables + 2 unique indexes | `drop table integration_enquiries, integration_clients, integration_representatives; drop index clients_org_id_pair, projects_client_triple;` |
| 2 | bpulse `0009_client_replies.sql` | additive table | `drop table client_replies;` |
| 3 | Kept `031_enquiry_binding.sql` | function + partial index | `drop function bind_integration_enquiry; drop index integration_enquiries_bound_idx;` |
| 4 | bpulse `0010_client_project_view.sql` | additive table | `drop table client_project_view;` |

All four are safe to apply while the app is running: no table is locked for a
long period, no column is dropped, no type is changed. `023` adds indexes to
`clients` and `projects`; on a large table that is a brief write lock — take it
off-peak, or use `create unique index concurrently` if the table is large.

**Ledger:** bpulse records in `_bpulse_migrations` (name + sha1). Kept records in
`kept_schema_migrations` and refuses to run `db:migrate` against a non-empty
database. Do not add these to `db/dev/0000_full_schema_baseline.sql` until the
next baseline refresh; apply forward only.

---

## 10. Index and RLS checklist

New queries and the index they need:

| Query | Index |
|---|---|
| workspace list by client, newest first | `submissions_client_time` ✓ exists |
| replies for a submission | `client_replies_submission_idx` (new) |
| replies for a client | `client_replies_client_idx` (new) |
| reconcile by subject | PK `(org_id, integration, subject_id)` ✓ |
| reconcile by event | PK `(org_id, integration, event_id)` ✓ |
| bound enquiries for a project | partial unique `integration_enquiries_bound_idx` (new) |
| representative lookup | PK `(org_id, integration, person_id)` ✓ |

RLS expectations after the change:

| Table | RLS | Client-readable |
|---|---|---|
| `workspace_clients` | enabled, owner connection | no |
| `submissions` | enabled | via app, 4 columns |
| `client_replies` (new) | enabled | via app, filtered by `client_id` |
| `integration_*` | enabled + forced | never |

**The client never connects to either database.** Every read is a server
component query scoped to `currentClient().id`. There is no anon key, no
PostgREST, no client-side database handle.
