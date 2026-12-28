# Mission 007 · Production launch review

29 December 2026, Asia/Karachi

**NOT READY — GitHub credential revocation is unconfirmed, Kept production is unverified, file scanning is unavailable and Resend events are missing.** The authenticated staging run with those services, production migrations, scheduled reconciliation and cutover remain gated. The founder confirmed receipt and successful workspace sign-in. No additional production test messages were requested.

[Founder guide](FOUNDER-OPERATING-GUIDE.md) · [Release manifest](MISSION-007-MANIFEST.txt) · [Browser and workflow evidence](screenshots/mission-007/verification.json)

## Release identity

| Scope | Result | Revision or location |
| --- | --- | --- |
| Mission 006 | PASS | The 114 original paths in `529740b03f60f53864eafcdd2c69deccecd2fcdb` are already in main. The manifest includes this change set and the new candidate separately. |
| bpulse production | PASS | Local main, fetched origin/main and the active Vercel production revision agreed on `03b7cc8718efe1fc05bd6c687b2cdbde6c874189`. [Public site](https://www.bpulse.dev) · [Workspace](https://www.bpulse.dev/workspace) · [Studio](https://www.bpulse.dev/admin/login) · [Status](https://www.bpulse.dev/api/status) |
| bpulse candidate | PASS | Local `mission/007-launch` at `87eab136370eeb58f2c4ca7a6d114fb656c42173`. 58 changed paths. The documentation commit follows the application commit. |
| Protected preview | PASS | [Vercel preview](https://bpulse-enu6wwkd5-zairaiqbals-projects.vercel.app/workspace) · [Deployment](https://vercel.com/zairaiqbals-projects/bpulse/5PmxDGkD5LB22nosbuWJwcpvepsf). Built from a Git archive with project linkage. Mail, Redis, database and storage deliberately isolated. READY with the candidate SHA in deployment metadata. Anonymous access redirected to protection. Through Vercel, workspace and studio login returned 200 with the expected forms. Anonymous studio returned 404. The isolated rate limiter blocked cron with 429 before handler authentication. |
| Kept source | PASS | Fetched main `048dc3cbf1016f6e0fdfc3e4b3737b7705796b3f` is included in `c80f528117ee67e06e28366a24fb25d0268ad743`. Local `mission/007-kept` at `cd85b2688154b8c603016cfc3d118fd790004a8b` preserves that history. The existing checkout stayed on its original branch. |
| Kept production | BLOCKED | [Kept](https://kept.bpulse.dev) returned 401 on an unsigned integration probe. Vercel project inspection returned 403. Deployed SHA, ledger and signed access remain unknown. |
| Main push and production deployment | BLOCKED | Neither candidate was pushed to main or deployed to production. No production migration, deletion, DNS change or paid service was performed. |

## Blocker register

| Capability | Result | Resolution class | Evidence or next gate |
| --- | --- | --- | --- |
| A · Database | PASS | Autonomous | Production ledger and backup verified. Two additive migrations rehearsed. Applying them remains gated. |
| B · Passwordless email | PASS | Autonomous | One authorized founder request returned 202 after the key refresh. The founder confirmed Gmail receipt and sign-in. The supplied Resend domain view showed `notify.bpulse.dev` verified. Purelymail and MX records were untouched. |
| B · Delivery events | FAIL | Account authentication, then provider processing | No production `RESEND_WEBHOOK_SECRET`. Live status reported database, Redis, email configuration and intake true, with `emailDelivered=false`, `emailReason=delivery_pending` and overall `ok=false`. Other live notification types remain unverified. |
| C · Object storage | PASS | Autonomous | Created the private 4 MiB `bpulse-project-files` bucket in the linked Supabase project. A temporary probe round-tripped matching bytes. Anonymous read failed. A 3-second signed URL worked, then failed at 6 seconds. The probe was removed. |
| C · Document clearance | BLOCKED | Explicit owner decision | Select a supported deployment for maintained ClamAV or approve a private scanner service and data boundary. No compatible scanner was available. Production keeps uploads quarantined. |
| D · Kept | BLOCKED | Account authentication | Need access to Kept's Vercel team, deployment, database and isolated Neon Auth environment. The three bpulse integration settings exist. A matching Kept key and organization have yet to be established. |
| E · Historical Git credentials | BLOCKED | Account authentication | HTTPS remotes cleaned in bpulse2, bpulse, Kept and Scout. GitHub CLI authentication was invalid. Local cleanup cannot prove revocation. |
| F · Dependency advisories | PASS | Autonomous | Registry audits fell from 22 advisories including 2 critical in bpulse and 34 including 6 critical in Kept to zero on both candidate lockfiles. This covers the tested lockfiles, not the running deployments. |
| G · Background sync | PASS | Autonomous | Local signed reconciliation, idempotency, bounded retries, failure queue recovery and representative removal passed. Unauthenticated cron returned 401 locally. |
| G · Production cron | NOT TESTED | Autonomous after release gates | Schedule is daily at 06:00 UTC. Verify a real protected invocation and resulting queue state after release. |
| H · Production settings | BLOCKED | Account authentication and owner decision | Added server-only `DOCUMENT_STORAGE_ADAPTER=supabase`, `DOCUMENT_STORAGE_BUCKET`, `DOCUMENT_STORAGE_URL`, `DOCUMENT_STORAGE_SERVICE_KEY` and `CRON_SECRET` to Vercel Production for the next deployment. Webhook, scanner and Kept pairing remain outstanding. The old local environment references a different Supabase project. |

## Database and recovery evidence

- **PASS** — The linked production `public._bpulse_migrations` ledger matched all 19 filenames and checksums from 0000 through 0018, including 0010–0017. The legacy reply view was writable. Review fields and private file row security were present. No invalid indexes, unvalidated foreign keys, missing conversation backfills, orphan engagement owners or dead-letter jobs were found in the checks.
- **PASS** — Restored the existing encrypted production public schema and data into a disposable PostgreSQL 17 cluster with TCP disabled and a private socket. Verified 19 checksums, applied both candidate SQL files in isolation, compared counts for submissions, customers, projects, messages and delivery versions, and confirmed anonymous and authenticated API roles could not read staff redemption records. The temporary cluster was discarded. The backup excludes object bytes and provider configuration.
- **PASS** — Separately restored a synthetic 0018 database from a custom dump, ran the migration runner and preserved four projects and seven delivery versions. A clean installation through 0020 also passed.
- **BLOCKED** — Only `0019_milestone_recovery.sql` and `0020_studio_link_use.sql` remain unapplied in production. They add optional delay fields, then a restricted staff-link redemption table and expiry index. Refresh the encrypted backup just before release. Keep the recovery key separately under owner control. Existing local backup material and keys are outside Git.

## Product and security verification

| Capability | Result | Scope |
| --- | --- | --- |
| Application checks | PASS | bpulse 452 tests across 68 files, plus 5 IndexNow tests. Kept 813 passed across 84 files. Both typechecks, lints and production builds passed. bpulse generated 276 static pages. |
| Kept HTTP authorization | NOT TESTED | Eight tests in one suite require an isolated deployment with seeded Neon admin and developer accounts and `AUTH_INTEGRATION_URL`. Run them only on disposable data. |
| Layouts and accessibility | PASS | 494 checks across 38 views. Chromium 342, Firefox 76 and WebKit 76. No layout failures or reported axe findings. Menu, zoom, keyboard focus, short-screen feedback retention and document preview passed in all three. One Firefox fetch was cancelled during the final run. An earlier WebKit load warning cleared on a serial rerun. Physical devices and screen readers were not tested. |
| Targeted UX | PASS | Optional delay reason, recovery plan and revised date. Short redacted message excerpt, sender, timestamp and per-thread unread count. Authorized full-size viewer with zoom, Escape and focus return. Retained the existing direct approved demo action. |
| Fixture isolation | PASS | Five reserved test identities were counted on production. Candidate filters reserved addresses from customer and lead lists, counts and reconciliation without deleting history. The signed-in production UI after release remains unverified. |
| Authentication and permissions | PASS | Staff single-use redemption under concurrent clicks, expiry, allowlist removal and captured browser sign-in. Customer replay and expired link denied, expired session returned the sign-in screen, sign-out revoked file access. Secure cookie settings, rate limits, tenant and role boundaries, membership revocation and audit writes checked locally. |
| Logs, analytics and artifacts | PASS | Replaced raw failure details with fixed messages and restricted database error classes. Verified private path, attribution, referrer and analytics queue handling, including public-to-private navigation. Scanned the Git archive, changed Kept files, browser bundles and selected evidence against known local secret values and key patterns. Used synthetic captures. This is a scoped check. Production log contents were not inspected. |
| Private files | PASS | Local tests covered unauthorized and malformed uploads, concurrent versions, quarantine, revocation, image decoding, download bytes and cross-customer denial. Application requests recheck authorization. Local filesystem storage is disabled on Vercel. The cloud bucket probe and local workflow were separate tests. |
| Live staff and project emails | NOT TESTED | Only the founder workspace email had live inbox confirmation. The mail capture recorded enquiry confirmation, intake, workspace and studio access, updates, client message, staff reply, review, changes, approval and decision notices. A forced outage retained a published reply. Retrying captured one email and a duplicate retry sent none. |

[Mobile overview](screenshots/mission-007/client-home-390.png) · [Roadmap](screenshots/mission-007/client-project-roadmap-390.png) · [Revision request at 320px](screenshots/mission-007/feedback-320.png)

## Two-customer rehearsal

**PASS in isolation.** The write journey used local Next development with a guarded mail capture, PostgreSQL, private test files and the Kept service. Staff used a test session for the journey and completed a separate captured sign-in. The local production build was tested separately over HTTPS. A first run paused on file clearance during development refresh. The rerun resumed the original enquiry and verified persistence.

1. Submitted an enquiry through intake, opened a captured one-time email in Chromium and rejected replay.
2. Reconciled the signed Kept enquiry, bound it using the Kept service, removed and restored the approved representative. Linked the enquiry in the studio and checked the assigned engineer and responsibility as the client.
3. Published a milestone and daily update. Exchanged a client question and a published reply. Checked database rows and client views.
4. Uploaded an actual booking screenshot, cleared it locally, checked a byte-identical private download and exercised the demonstration. A second customer could not open the project or download the file.
5. Requested changes on version 1, submitted a revision and approved version 2. A database check found exactly `1 changes_requested` and `2 approved`. Feedback remained visible.
6. Published a decision and handbook entry, transferred a handover item, signed out, confirmed file denial and signed back in to the retained approval.

**BLOCKED on hosted staging.** Repeat with isolated hosted data, real scanning, Redis, authorized mailboxes and a verified Kept deployment. The protected signed-out preview cannot validate this journey. Do not promote the isolated preview with its disabled service overrides.

## Owner actions and release order

1. **GitHub** — In Settings → Developer settings → Personal access tokens, check both token types, revoke affected credentials and review the account security log. Remove stale credential-manager entries. Authenticate the correct account through the GitHub CLI or credential manager. Verify repository access and retain revocation evidence without token values.
2. **Resend** — In the account owning `notify.bpulse.dev`, configure a signed webhook at `https://www.bpulse.dev/api/webhooks/resend` for `email.delivered`, `email.bounced`, `email.failed` and `email.suppressed`. Store the signing secret as server-only `RESEND_WEBHOOK_SECRET` in the matching Vercel environment. Use a separate staging endpoint and secret. Verify signed event processing, provider message correlation and actual receipt with authorized test mailboxes. After cutover check the production event and status. Preserve the existing MX configuration.
3. **Storage** — Provide a maintained executable at an absolute `DOCUMENT_CLAMSCAN_PATH` with signatures at most seven days old, or approve and test a private integration before release. Verify clean, failed, stale and unavailable scans. Keep the bucket private and test membership removal against the actual staging adapter.
4. **Kept** — Grant the release operator access to the correct Vercel team and Neon project. Check the deployed SHA, preserve newer work, take a backup, inspect the actual ledger and apply `034_client_enquiries.sql` then `035_enquiry_binding.sql` only if absent and compatible. Check any historical 031 entry by name and contents. Match the bpulse `KEPT_ORIGIN`, `KEPT_INTEGRATION_KEY` and `KEPT_INTEGRATION_SECRET` to Kept's `KEPT_INTEGRATIONS` entry with the correct organization. Run the eight HTTP tests and signed staging journey. Deploy the compatible Kept release first after its gates pass.
5. **bpulse** — After all gates clear, fetch both repositories, reconcile any drift, verify the signed Kept contract and take a fresh encrypted backup. Target the confirmed production database through a secure environment, run `pnpm db:migrate` once and verify 21 ledger matches. Stop on any checksum mismatch. Push the reviewed code through main and deploy with production bindings. Confirm the live SHA, domain, Redis, status, webhook, staff and customer access, private file authorization and scheduled queue progress. Use authorized accounts only.

## Rollback

If the preview fails, leave production unchanged. During cutover, stop further releases and sync if ownership is uncertain. Retain queue rows and evidence. Use the last verified Vercel production deployment at `03b7cc8718efe1fc05bd6c687b2cdbde6c874189` for application rollback. Keep the additive columns and redemption table. Restrict staff access during rollback because the older verifier lacks the new replay guard. Require fresh staff links after cutover. Recheck compatibility before reverting Kept independently.

For data recovery, restore the verified backup into a new isolated target, check checksums, row counts, ownership, permissions and private object references, then reconcile writes made after the snapshot. Obtain owner authorization before redirecting traffic. Never restore over the live database, drop the new tables or discard live records as a routine rollback.
