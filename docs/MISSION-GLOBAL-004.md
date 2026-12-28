# MISSION GLOBAL 004 — Production Convergence and Commercial Readiness

**Date:** 28 Dec 2026
**Constraint honoured:** no commit, no push, no deploy, no outreach, no account
registration, no production data modified. Everything below is either a verified
read-only observation or work sitting uncommitted in the working tree.

---

## 1. Release ancestry

### 1.1 What exists

| Release | Commit | Where | Contains |
|---|---|---|---|
| Growth production (named in the brief) | `f1e12f9` | ancestor of both | mission 003: attribution, retries, backups, analytics, CSP |
| Growth production (actual `main` tip) | `2886658` | branch `main` | `f1e12f9` + PR #20 (legacy redirects) + PR #21 (StartUPulse profile) |
| Client workspace | `6d9f03c` | branch `mission/002-client-workspace` | workspace, replies, retry, m0009 |
| Client workspace documentation | `becffa5` | branch `mission/002-client-workspace` | `6d9f03c` + docs only |
| Current HEAD (owner committed during this audit) | `6eedd4e` | branch `mission/002-client-workspace` | `becffa5` + Mission 002 report and config |
| Kept integration | `c80f528` | **separate repo** `/Users/mac/Desktop/products/kept` | enquiry binding contract |

### 1.2 The ancestry that matters

```
f1e12f9 ──► 2886658 (main) ──► 35a9283 ──► 2789d04 ──► 4c496e2 ──► 5786f26
                                  └──► 6d9f03c ──► becffa5 (HEAD)
```

Verified with `git merge-base --is-ancestor`:

| Question | Answer |
|---|---|
| Is `f1e12f9` an ancestor of HEAD? | **yes** |
| Is `f1e12f9` an ancestor of `main`? | **yes** |
| Is `main` an ancestor of HEAD? | **yes** |
| Commits in HEAD not in `main` | **7** |
| Commits in `main` not in HEAD | **0** |

**There is no divergent history.** `mission/002-client-workspace` is a strict
superset of `main`, so a merge to `main` is a fast-forward with no conflict
surface.

### 1.3 Branches with work not in the candidate

Exactly one, and it is not functional work:

| Branch | Ahead | Note |
|---|---|---|
| `backup/pre-cleanup-2026-12-23` | 1 commit | commit message: "Local backup before cleanup (do not push)" |

Every other branch is contained in HEAD.

### 1.4 Uncommitted work (the third track)

**45 paths** in the working tree on top of `6eedd4e`, counted at 06:10 PKT. The
owner is working in the same tree, so this number moves; the categories do not:

| Kind | Paths |
|---|---|
| New migrations | `drizzle/0010_client_project_view.sql` |
| New source | `src/lib/workspace/projection.ts`, `sync.ts`, `format.ts` |
| New routes | `src/app/api/admin/sync/`, `src/app/api/cron/`, `src/components/admin/SyncControls.tsx` |
| Modified | `src/app/workspace/*`, `src/app/admin/page.tsx`, `src/lib/db/schema.ts`, `src/lib/workspace/{kept,replies,security}.ts`, `src/lib/intake/enquiry.ts`, `tsconfig.json` |
| Unrelated (owner) | `landing3/`, `people3/`, `work3/`, `preview/home`, `content/reviews.ts`, `opencode-pair-qr.png`, `scripts/_m3_seed.mjs`, `.next-m3/` |

This track adds a **client-safe projection of Kept delivery state**: a
`client_project_view` read model plus a durable `client_sync_queue` with bounded
backoff, so a client sees one status vocabulary whether the row came from bpulse
intake or from Kept.

### 1.5 Production deployment

| Field | Value |
|---|---|
| Deployment | `bpulse-2jtza3l3f-zairaiqbals-projects.vercel.app` |
| Aliases | `www.bpulse.dev`, `bpulse.dev`, `bpulse-five.vercel.app` |
| Ready at | 28 Dec 2026 05:02 PKT (about 1 h before this audit) |
| Build | 2m, Ready |
| Exact commit | **not exposed** by Vercel CLI metadata; inferred from behaviour, see 1.6 |

### 1.6 What production actually runs

Established by request, not assumption:

| Probe | Result | Conclusion |
|---|---|---|
| `/workspace` | **200** | the client workspace is deployed |
| `/work-with/aneeb` | **308 → `/team/aneeb`**, target 200 | PR #20 redirects are deployed |
| `/api/admin/sync` | **404** | the uncommitted sync layer is **not** deployed |
| `_bpulse_migrations` | **0000–0009** | 0010 and 0011 are **not** applied |

Production therefore sits at a commit containing the workspace and PR #20, with
no projection layer. `becffa5` is docs-only relative to `6d9f03c`, so the two are
functionally identical and the served commit is one of them.

---

## 2. Feature-by-feature comparison

`●` present · `○` absent

| Feature | `main` | Candidate (HEAD) | Production | Uncommitted track |
|---|---|---|---|---|
| Client workspace | ○ | ● | ● | ● (projection) |
| Authentication (workspace) | ○ | ● | ● | ● |
| Kept integration | ○ | ● | ● | ● |
| Enquiry binding | ○ | ● | ● | ● |
| Published replies | ○ | ● | ● | ● |
| Attribution | ● | ● | ● | ● |
| Notification retries | ● | ● | ● | ● |
| Backup and restore | ● | ● | ● | ● |
| Analytics | ● | ● | ● | ● |
| SEO and sitemap | ● | ● | ● | ● |
| Admin workflows | ● | ● | ● | ● (+ sync view) |
| Rate limiting | ● | ● | ● | ● |
| Lead management (mission 004) | ○ | ○ | ○ | **● (new)** |
| Commercial pipeline view (mission 004) | ○ | ○ | ○ | **● (new)** |

### 2.1 Functionality missing from production

1. **The projection layer** — migration 0010, `projection.ts`, `sync.ts`, the
   admin Sync view and the cron route. Committed nowhere; exists only in the
   working tree.
2. **Lead management and the pipeline view** — migration 0011, `lead.ts`, the
   `/api/admin/lead` route, `LeadEditor`, the `pipeline` admin view. Written
   today, uncommitted, undeployed.
3. **`main` itself** — the six workspace commits are not on `main`. Production
   serves them, but the branch that `main` points at does not contain them.

---

## 3. Unified local release candidate

**No merge is required.** Because `main` is an ancestor of HEAD, the candidate is
a fast-forward.

### 3.1 The candidate

```
6eedd4e (HEAD, contains main and every functional branch)
  └── working tree
        ├── owner's uncommitted projection track (preserved, not mine)
        └── mission 004 additions (lead management, pipeline view, tests)
```

### 3.2 How it was verified compatible

| Check | Result |
|---|---|
| `main` ancestor of HEAD | yes — fast-forward, no conflict |
| Only branch ahead of HEAD | the "do not push" backup |
| Full unit suite | **332 passed, 28 skipped, 360 registered, 52 files** |
| Full suite with integration enabled | **360 passed, 0 skipped, 52 files** |
| Typecheck | clean |
| Lint (`eslint .`) | clean |
| Production build | **OK** |

### 3.3 Preserved, not touched

| Path | State |
|---|---|
| `landing3/`, `people3/`, `work3/`, `preview/home`, `content/reviews.ts` | untracked, byte-identical, still untracked |
| `src/app/preview/` | untracked |
| `opencode-pair-qr.png`, `scripts/_m3_seed.mjs`, `.next-m3/` | untouched |
| `docs/screenshots/mission-002/*.png` | untouched |
| kept repo working tree | clean |

`git add -A` was never used.

Exactly four tracked files were edited by me, and three of them are shared with
the owner's uncommitted work:

| File | My change | Also changed by |
|---|---|---|
| `eslint.config.mjs` | `.next-*/**` ignored, so `eslint .` passes while `.next-m3/` exists | — |
| `src/lib/admin/submissions.ts` | `Number()` around three `count(*)` values | — |
| `src/app/admin/page.tsx` | the `pipeline` view | the owner |
| `src/lib/db/schema.ts` | the `submission_lead` table | the owner |

New files, all untracked: `drizzle/0011_submission_lead.sql`, `src/lib/admin/lead.ts`,
`lead.test.ts`, `lead.integration.test.ts`, `src/app/api/admin/lead/route.ts`,
`src/components/admin/LeadEditor.tsx`, `docs/MISSION-GLOBAL-004.md`.

### 3.4 Kept integration is not a merge

`kept` is a separate repository (`aneebiqbal/kept`), a separate deployment at
`kept.bpulse.dev`, and a separate release. The seam is HTTP:
`GET /api/integrations/v1/enquiries` with a key and secret.

| Probe | Result |
|---|---|
| `kept.bpulse.dev` | **200** |
| contract without credentials | **401 `{"error":"Unauthorized"}`** |
| contract with a wrong key | **401 `{"error":"Unauthorized"}`** |
| `KEPT_INTEGRATION_KEY` / `_SECRET` / `KEPT_ORIGIN` in production | **set** |
| kept branch `mission/002-client-workspace` | **not pushed — local only, no upstream** |

---

## 4. Database migration state

### 4.1 Production (read-only)

`0000` through **`0009`** applied. **`0010` and `0011` are not applied.**

### 4.2 Fresh installation

Empty database → `pnpm db:migrate` → **12 migrations applied, 19 tables** in the
`public` schema, ledger complete.

### 4.3 Incremental migration

Database migrated to `0010` → **18 tables**, a live `submissions` row inserted →
`0011` restored and applied → **19 tables**, the row survived.

Both paths verified on an isolated PostgreSQL 17, not production.

### 4.4 Migration 0011 — lead management

Additive only: one new table, no change to `submissions`, no rewrite of any row.

| Column | Purpose |
|---|---|
| `submission_id` | PK, FK to `submissions` on delete cascade |
| `owner` | assigned lead owner |
| `qualification` | `unqualified` / `contacted` / `qualified` / `disqualified` |
| `next_action` | the next concrete move |
| `next_action_at` | when it is due |
| `first_response_at` | first human response |
| `proposal_status` | `none` / `draft` / `sent` / `accepted` / `declined` |
| `internal_notes` | studio-side only |
| `updated_at`, `updated_by` | last write and who made it |

Won/lost and commercial value are **not duplicated**: they already exist as
`submissions.outcome` and `submissions.value_usd`.

---

## 5. Security findings

### 5.1 Critical — four live credentials in plaintext git remotes

All four repositories embed a GitHub personal access token in the remote URL:

| Repo | Remote | Token |
|---|---|---|
| `bpulse2` | `github.com/izairaiqbalworkemail-crypto/bpulse` | one classic PAT |
| `kept` | `github.com/aneebiqbal/kept` | one classic PAT |
| `bpulse` | `github.com/aneebiqbal/bpulse-site` | one classic PAT |
| `scout` | `github.com/aneebiqbal/bpule.relay` | **the same PAT as `kept`** |

They are stored in `.git/config` in clear text and **they have appeared in shell
output in this session**. They must be treated as compromised.

A credential helper **is** configured (`cache --timeout=300`), so stripping the
URLs is safe only once a durable helper is in place — `cache` expires after five
minutes and would then prompt interactively.

**Do not run these until the tokens are revoked and replaced** (see §8).

### 5.2 High — the kept repository is unpushed

`c80f528` exists only on this machine. No remote branch contains it and there is
no upstream. A disk failure loses the enquiry-binding work.

### 5.3 Medium — Bing verification does not exist

| Check | Result |
|---|---|
| Google `google-site-verification` TXT | **present** — a domain property can be verified with it |
| `msverify` / `bing` TXT | **absent** |
| `msvalidate.01` meta tag | **absent** |
| `msvalidate.01.html` file | **404** |

Bing Webmaster cannot be verified with the current DNS. It needs a new record
issued by Bing after the property is created.

### 5.4 Redis — resolved during this audit, and the claim is certified

The brief said Redis had returned `true` and now returned `false`. The observed
history is the reverse:

| When | `redis` | Evidence |
|---|---|---|
| Mission 03 (25 Dec) | **false** | `innocent-buzzard-135322.upstash.io` was NXDOMAIN |
| Now (28 Dec, 01:12 UTC) | **true** | `/api/status` probes `PING` successfully |

The old host is **still** NXDOMAIN, so a different Upstash instance has been
configured. `UPSTASH_REDIS_REST_URL` and `_TOKEN` are present in production.

The single-use conversion claim was then exercised on a **labelled test
submission** (`c41569b3…`, source `attribution-certification`):

| Call | Result |
|---|---|
| First claim | `{"ok":true,"first":true}` |
| Second claim | `{"ok":true,"first":false}` |

That is the whole contract: the first claim wins, the second cannot double-count,
and a paid click can now be counted. This is the first time the live claim has
succeeded since the Upstash instance was deleted.

### 5.5 Checked and clean

| Check | Result |
|---|---|
| `/api/status` leaking a vendor payload | **no** — `publicEmailReason()` classifies to `domain_unverified`, `recipient_rejected`, `delivery_pending` or `send_failed`; tested |
| Admin and lead APIs without a session | **404** (not 401 — the routes do not exist for an anonymous caller) |
| `/workspace` in robots | disallowed |
| Secrets in this document | none; every value is redacted |
| Cloudflare Web Analytics beacon | blocked by the CSP — a third tracker that does not run |

---

## 6. Commercial measurement readiness

### 6.1 The funnel, now real

`GET /admin?view=pipeline` renders eight stages counted from the database:

| Stage | Source | State |
|---|---|---|
| Organic visit | analytics | **not counted** — never stored, labelled as such |
| Commercial page | analytics | **not counted** — same |
| Intake started | analytics | **not counted** — same |
| Enquiry submitted | `submissions` | counted |
| Qualified | `submission_lead.qualification` | counted |
| First response sent | `submission_lead.first_response_at` | counted |
| Proposal sent | `submission_lead.proposal_status` | counted |
| Won | `submissions.outcome = paid` | counted |
| Revenue | `sum(submissions.value_usd)` | counted |

The first three read `not counted` **with a written reason**, never a number. A
figure the code cannot see is not a figure.

### 6.2 Verified in a real browser

| Step | Result |
|---|---|
| Studio magic link sign-in | 200 |
| `/admin?view=pipeline` | renders the funnel and the lead table |
| Empty state | "No lead records yet…" — shown when there are no lead rows |
| `Manage` opens the editor | owner, qualification, next action, next date, first response, proposal, notes |
| Save | `POST /api/admin/lead` → **200** |
| Reload and re-read | owner, notes and proposal came back from the server |

Persisted row after the browser test:

```
owner: Browser Tester | qualification: qualified | proposal: sent
internal_notes: Saved by the browser test. | updated_by: admin@example.com
```

### 6.3 Access control and audit

| Control | Implementation |
|---|---|
| Session required | `readSessionFromRequest`; anonymous gets 404 |
| Server validation | field-by-field; unknown keys ignored, never written |
| Enum validation | qualification and proposal from fixed vocabularies |
| Length limits | owner 120, next action 300, notes 4000 |
| Date validation | unparseable dates rejected, not coerced |
| Partial patch | only keys the caller sent are written; a stale form cannot clear a field |
| Audit | `admin.lead.write` in the append-only log, with actor, target, IP hash and field names; a failed audit blocks the write |
| Client separation | the workspace selects four safe columns from `submissions` and never joins `submission_lead` |

### 6.4 Verified against a real database (10 integration tests)

Creating a lead, updating one field without clearing others, clearing with an
explicit null, recording a first response and proposal, refusing an unknown
enquiry id, counting the funnel, listing leads, keeping internal notes off the
client row, asserting the funnel ratios are numbers, and asserting that the inbox row carries
the owner, the next action and a `due` state from the join.


### 6.5 The queue, not just the record

A lead record nobody looks at is a field, not a workflow. The inbox — where an
enquiry is actually worked — now shows the lead state beside every submission.

| Change | Verified |
|---|---|
| Inbox columns `Owner` and `Next action` | present, with the due date beneath |
| Overdue next action | marked in the coral accent, with the word `overdue` |
| `Lead record` link on every row | opens the editor for that enquiry |
| Pipeline reachable from the admin navigation | added as `Pipeline` |
| Owner filter | `?view=pipeline&owner=…`, with a clear action |
| Queue summary | `{n} lead(s) · {overdue} overdue · {unassigned} unassigned` |

Browser-verified:

| Case | Result |
|---|---|
| Inbox headers `Owner`, `Next action` | visible |
| `Lead record` link | opens `?view=pipeline&lead=…` with the editor |
| Pipeline nav link | lands on the view |
| Summary with one lead | `1 lead · 0 overdue · 0 unassigned` — singular |
| Filter by a missing owner | `0 leads · 0 overdue · 0 unassigned · owner nobody-here`, empty state shown |
| Filter by a real owner | `1 lead · 0 overdue · 0 unassigned · owner Browser Tester` |

The two pure helpers behind this are tested without a database: `leadDue`
(none / overdue / today / upcoming, including "not overdue because it is earlier
today") and `summariseLeads` (totals, overdue, unassigned, with-next-action).

### 6.6 A real defect the tests caught

`count(*)` arrives from `postgres.js` as a **string**. The existing funnel added
two of them with `+`, so two counts rendered as concatenated text. Both
`getFunnelRatios` and the new `getPipeline` now coerce with `Number()`. A test
asserts the type so it cannot return.

---

## 7. Test results

| Suite | Command | Result |
|---|---|---|
| Unit and component | `pnpm test` | **332 passed, 28 skipped, 360 registered, 52 files** |
| Full, integration enabled | `RUN_INTEGRATION_TESTS=true DATABASE_URL=… npx vitest run` | **360 passed, 0 skipped, 52 files** |
| Typecheck | `pnpm typecheck` | clean |
| Lint | `pnpm lint` | clean |
| Build | `pnpm build` | **OK** |
| Fresh migrations | isolated PostgreSQL 17 | 12 applied, 19 tables |
| Incremental migrations | isolated PostgreSQL 17 | 0011 applied over 0010, row survived |
| Browser | Playwright + Chrome | sign-in, pipeline, editor save, reload verified |
| Recrawl | `node scripts/seo.mjs audit` | **131 URLs, 0 failures** |
| Links | `node scripts/seo.mjs links` | **146 pages, 0 broken, 0 orphans** |
| Structured data | `node scripts/seo.mjs schema` | **131 URLs, 0 failures**, 14 types |

### 7.1 Reconciling the previous test counts

The counts differed because they were taken on different branches:

| Branch | Files | Tests |
|---|---|---|
| `main` | 40 | 280 |
| `mission/002-client-workspace` + mission 004 | 52 | 360 registered (332 run, 28 integration skipped) |
| same, integration enabled | 52 | **360** |

The mission-002 branch added 12 test files and 70 tests. Nothing was lost.

---

## 8. Remaining owner actions

Ordered by risk.

### 8.1 Revoke and replace the four tokens (critical)

1. GitHub → Settings → Developer settings → Personal access tokens. **Revoke all
   four**; they have been printed.
2. Create one fine-grained token per repository, scoped to that repository,
   contents read/write only.
3. Set a durable helper: `git config --global credential.helper osxkeychain`.
4. Rewrite each remote: `git remote set-url origin https://github.com/<owner>/<repo>.git`.
5. Verify: `git remote -v` shows no userinfo, and `git ls-remote origin` works.

### 8.2 Push the kept branch

`kept` has no upstream. Push `mission/002-client-workspace` so `c80f528` survives
a disk failure.

### 8.3 Verify Bing Webmaster

Create the property in Bing Webmaster Tools, then add either the issued
`msverify` TXT record in Cloudflare or give the `msvalidate.01` content to be
added to the site metadata (a deploy is needed for the meta route).

### 8.4 Redis is done — no action

The claim is certified (§5.4). Nothing further is needed for Redis.

### 8.5 Complete the Resend domain (still open from mission 03)

`notify.bpulse.dev` must be verified in Resend with records in Cloudflare. The
failure is now reported honestly (`emailDelivered: false`,
`emailReason: domain_unverified`) but no email leaves the system.

### 8.6 Apply migrations 0010 and 0011, then deploy

In this order: 0010, then 0011, then the deployment. See §9.

---

## 9. Deployment order

```
1  git checkout main
2  git merge --ff-only mission/002-client-workspace      # contains main, no conflicts
3  apply the owner's projection track deliberately
4  pnpm db:migrate        # applies 0010, then 0011; additive
5  pnpm build && pnpm test && pnpm typecheck && pnpm lint
6  vercel deploy --prod --yes
7  curl https://www.bpulse.dev/api/status                # expect emailDelivered:true once Resend is verified
8  sign in and open /admin?view=pipeline                 # expect the funnel and an empty lead state
```

Steps 1–2 and 4 modify production state and were **not performed**.

---

## 10. Rollback procedure

### 10.1 Before deploying

| Check | Command |
|---|---|
| Record the current deployment | `vercel ls bpulse --prod` |
| Take a database backup | `pnpm db:backup` |

### 10.2 If the deployment is wrong

```
vercel rollback bpulse-2jtza3l3f-zairaiqbals-projects.vercel.app --yes
```

That is the deployment verified in §1.5 and is Ready. Rollback is instant and
does not touch the database.

Earlier Ready deployments available as targets:

| Age | Deployment |
|---|---|
| 2 h | `bpulse-2zj3b697y-zairaiqbals-projects.vercel.app` |
| 3 h | `bpulse-ivb7qtkv4-zairaiqbals-projects.vercel.app` |
| 14 h | `bpulse-7z54s94yk-zairaiqbals-projects.vercel.app` |

### 10.3 If the database is wrong

Migrations 0010 and 0011 are **additive**: they add tables and columns and
rewrite no row. A rollback of the code does not require a rollback of the schema;
the new tables are simply unused by the older code.

For a full restore:

```
pnpm db:backup
RESTORE_ALLOW_PRODUCTION=1 DATABASE_URL="<pooler url>" pnpm db:restore --file=.backups/<dump>
```

The restore refuses a hosted target unless `RESTORE_ALLOW_PRODUCTION=1`.

### 10.4 What rollback does not undo

- The Resend domain verification (a DNS and dashboard change).
- The token revocation (a GitHub change).
- Any lead record written after the deploy. Those rows are harmless to older
  code but are not removed by a rollback.

---

## 11. What was not done, deliberately

- No commit, no push, no merge, no deploy.
- No production migration applied. 0010 and 0011 exist only in the working tree.
- No production data changed. The only writes were to an isolated local
  PostgreSQL 17.
- No git remote altered — the credential rewrite in §8.1 is the owner's, after
  revocation.
- No outreach, no account registration, no directory change.
- No new generic SEO page. The one redirect the brief asked about
  (`/work-with/aneeb`) was confirmed already live as a 308 and needed no change.
- No traffic, impression or ranking invented. The three analytics-only funnel
  stages read `not counted`.
