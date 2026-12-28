# Mission 006 · Customer workspace and delivery review

**Local customer journey PASS · Production migrations PASS**

28 December 2026 · Branch `mission/006-client-delivery` · Base `f1737db975388e228e9e340fa937cb715bebe7d6`.

The owner authorized publication to main and deployment following the local audit. GitHub main and the live deployment both pointed to `4a90f05eb74cbaaa839c13a1a0cf36bbfaa539d0`. The linked Supabase project matches the production recovery record. The local environment points to an obsolete project. A read-only production query confirmed all 13 checksums through 0012 and no unexpected ledger entries. Migrations 0013 through 0018 passed a combined local rehearsal from that baseline. An encrypted backup of the four affected existing tables was verified before applying 0013 through 0018 in one transaction. A separate read-only check confirmed all 19 live checksums, the writable legacy replies view, the new review fields and document row security. The previous database blocker is resolved. The original audit below records the pre-release findings.

## Before and after

| Screen | Mission 005 | Mission 006 |
| --- | --- | --- |
| Workspace | [Desktop](screenshots/mission-006/workspace-before/new-overview-1440.png) · [Mobile](screenshots/mission-006/workspace-before/new-overview-390.png) | [Desktop](screenshots/mission-006/client-home-1440.png) · [Mobile](screenshots/mission-006/client-home-390.png) |
| Delivery review | [Desktop](screenshots/mission-006/workspace-before/new-deliverables-1440.png) · [Mobile](screenshots/mission-006/workspace-before/new-deliverables-390.png) | [Desktop](screenshots/mission-006/client-project-deliverables-1440.png) · [Mobile](screenshots/mission-006/client-project-deliverables-390.png) · [Feedback](screenshots/mission-006/feedback-320.png) · [Approval](screenshots/mission-006/journey/approved-version.png) |
| Customer tools | | [Roadmap](screenshots/mission-006/client-project-roadmap-1440.png) · [Journal](screenshots/mission-006/client-project-updates-390.png) · [Messages](screenshots/mission-006/client-thread-390.png) · [Account](screenshots/mission-006/client-account-390.png) |
| Staff tools | | [Project](screenshots/mission-006/admin-project-overview-1440.png) · [Team](screenshots/mission-006/admin-project-people-1440.png) · [Deliveries](screenshots/mission-006/admin-project-deliverables-1440.png) · [Documents](screenshots/mission-006/admin-project-documents-1440.png) |

The earlier captures come from Mission 005. The final layout captures use the local production build. The booking application in the images is a working [isolated fixture](../scripts/qa/fixtures/booking.html). Its HTTP demo link is available during development and deliberately omitted by production link validation. The approval capture comes from the signed-in development journey. The linked screenshots and [per-route evidence](screenshots/mission-006/verification.json) contain only isolated test data.

## What changed

- One project takes priority on the homepage. Customers see the latest work, the decision it needs, the next milestone, recent messages and their assigned team. The project switcher, breadcrumbs and mobile drawer replace repeated navigation. An enquiry-only customer gets the request context.
- A cleared project image accompanies version notes, review guidance and approved links. A text layout works without an image. Feedback opens on request, survives a failed action or a step back, and stays attached to its version. Customers can compare recorded versions and deliberately confirm approval.
- The journal pairs public team identities with changes, test guidance and milestones. Staff can preview, publish, correct and withdraw posts. Changes to dates retain the previous commitment and require an explanation. Overdue work stays visible, with calendar dates evaluated in the project time zone.
- Staff manage the work from the existing project screens. Private previews use authenticated routes. Uploads remain quarantined until cleared. Profile and email preferences persist separately from the verified address. Optional email failures leave an in-app record. Demo hiring data requires explicit local opt-in.

## Capability audit

PASS applies to the local scope described in each row. The database is PostgreSQL. Staff actions require a staff session. Customer reads and decisions are scoped to the signed-in account and applicable project permissions. A view check covers an authenticated route, layout and content. Only the actions named below were exercised. The last column records what was checked after a fresh sign-in.

| Capability | Result | Persistent backend, staff and customer access | Browser evidence | Fresh sign-in |
| --- | --- | --- | --- | --- |
| Authentication | PASS | Verified client session and single-use access. Staff used a signed fixture session | Redeemed captured link, cleared cookies and signed in again | PASS |
| Onboarding | PASS | Intake saved, staff linked enquiry to project, customer gained access | API intake then authenticated browser | PASS for linked project |
| Overview and navigation | PASS | Reads customer projects, messages and current priorities | Desktop, drawer, keyboard and narrow screens | NOT TESTED separately |
| Project workroom and team | PASS | Staff assigned public engineer and responsibility, member saw both | Staff creation, client view and second client denial | PASS for project access |
| Roadmap | PASS | Member read published timeline and progress | Published dates visible | NOT TESTED |
| Milestones | PASS | Staff edits, ownership, dependencies, client actions, past and revised dates | Staff edit and client view. Stale edits tested in database suite | NOT TESTED |
| Engineering updates | PASS | Staff published under assigned engineer, members read published content | Draft to client journal. Corrections and withdrawal tested in PostgreSQL | NOT TESTED |
| Messages | PASS | Linked conversation stores customer question and staff reply | Both sides read thread | NOT TESTED |
| Notifications | PASS | Recipient-scoped records and preferences. Failed email retains notice | List rendered across engines. Full read-state and retry journey NOT TESTED | NOT TESTED |
| Deliverables | PASS | Staff published versions with cleared evidence, client opened demo | Completed booking and viewed delivery | PASS |
| Approvals | PASS | Version-specific decisions reject observers, duplicates and stale submissions | Approved version 2, returned to saved result | PASS |
| Revisions | PASS | Staff could see feedback and publish another version | Requested changes on version 1, retained feedback on version 2 | NOT TESTED separately |
| Documents | PASS | Local private bytes, version metadata, authorization and quarantine | Upload, blocked download, clearance, preview and other-client denial | NOT TESTED |
| Decisions | PASS | Staff records visible to members | Published decision shown | NOT TESTED |
| Handbook | PASS | Staff publishing controls and customer read | Published content shown | NOT TESTED |
| Handover | PASS | Staff transfer state persists for project | Customer saw transfer | NOT TESTED |
| Account | PASS | Customer edits own display name and optional preferences. Verified email protected | View tested. Writes and ownership tested in PostgreSQL | NOT TESTED |
| Admin operations | PASS | Staff project management and audited publication controls | 24 routes and linked project workflow. Preview covers updates and delivery content | NOT TESTED |
| Kept | BLOCKED | Local queue and project reference exist. Remote compatibility unknown | Staff sync view only. No live Kept round trip | NOT TESTED |
| Email delivery | BLOCKED | Local capture received access, delivery, change and approval mail | Local link redeemed. External inbox delivery unconfirmed | PASS locally |
| Private object storage | BLOCKED | Supabase adapter implemented. Hosted bucket and scanner unverified | Local isolated adapter only | NOT TESTED |

## Verification

- **PASS** · 363 unit tests. Full run with PostgreSQL 17 passed 446 tests in 66 files, including 83 integration cases. The previous baseline was 413. TypeScript, ESLint, diff whitespace check and production build passed. Next generated 276 static pages.
- **PASS** · [Layout checks](../scripts/qa/mission006-layouts.cjs) covered 14 client and 24 admin routes. Chromium passed 342 checks at widths 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920. Firefox and WebKit passed 152 combined at 390 and 1440. All three passed menu and Escape, request feedback retention at 320 × 480 and private preview decoding. Local HTTPS used secure cookies and an isolated rate-limit fixture. No live Upstash dependency was tested.
- **PASS** · Chromium axe checks across 38 routes at desktop width reported no WCAG 2.0/2.1 A or AA violations. Three visual passes covered navigation and image loading, contrast and labels, then final desktop and mobile screenshots. Server-formatted timestamps resolved a WebKit hydration mismatch. Interrupted development script downloads were checked again on the production build.
- **PASS** · [Booking journey](../scripts/qa/booking-workflow.cjs) used synthetic accounts, the real intake endpoint, captured mail and PostgreSQL. Staff linked the enquiry, assigned an engineer and published milestones and progress. The customer exchanged messages, tried the booking flow, reviewed shared evidence, requested changes and approved the revision. A decision, handbook and handover were visible. Another customer could access neither the project nor its file. The original customer signed in again and saw the approval.
- **PASS** · Regression cases cover expired staff access, revoked membership, cross-project references, quarantined or missing bytes, competing approvals, simultaneous publication, duplicate notices and unavailable email. Local clearance was manual. Redis unavailability caused protected API requests to return 429.
- **NOT TESTED** · Physical mobile keyboards, screen readers, every mutation after a fresh login, separate engineer sign-in, external delivery retries and invitations, and full provider outage recovery. A project without an accessible linked thread sends questions to the contact page. Staff preview does not impersonate a customer.

### Repeat the local journey

Use a fresh disposable PostgreSQL instance on loopback port 55526 with database `m006_dev`. Keep seed cookies, mail and temporary files in a private directory named by `D` outside the repository. Set a local-only `STUDIO_AUTH_SECRET`, `STUDIO_ADMIN_ALLOWLIST=staff@example.test`, a test founder address and `DOCUMENT_STORAGE_DIR=$D/files`. Clear hosted credentials. Supply Playwright, the three browser engines and axe-core through the local test environment. Run migrations and redirect `node scripts/seed-platform.mjs` to `$D/seed.json`.

Start Next development on port 3366 with `RESEND_API_KEY=re_isolated_mail_capture`, `RESEND_FROM=studio@example.test` and `NODE_OPTIONS=--require=$PWD/scripts/qa/local-mail.cjs`. Run `node scripts/qa/mission006-layouts.cjs smoke` to create the demo evidence, then `node scripts/qa/booking-workflow.cjs`. Layout modes are `final`, `compat` and `interact`. The optional `--https` flag selects a separate loopback production build on HTTPS port 3387 with local TLS PostgreSQL, test rate limiting and `DOCUMENT_STORAGE_ADAPTER=local-test`. Never use live keys or customer data.

## Original release checks and owner sequence

1. **FAIL · Security review.** Embedded credentials were detected in Git remotes for this checkout and adjacent bpulse, Kept and Scout checkouts. Revoke and rotate affected credentials, remove them from URLs, use a credential manager and review access logs. Dependency audit reported 2 critical, 8 high, 11 moderate and 1 low finding. Address affected dependency chains including cross-spawn and Vite, repeat the audit and regression checks, then obtain security clearance.
2. **BLOCKED · Establish the live baseline.** Vercel reported bpulse READY at `4a90f05eb74cbaaa839c13a1a0cf36bbfaa539d0`. Its relationship to this branch remains unverified. Health returned HTTP 200 for the service, with database, Redis and intake available. Confirm the live project and deployment ancestry. Both database ports and the documented session connection returned XX000. Have the database owner verify the Supabase project, pooler tenant, credentials and trusted CA, then read the ledger in a read-only transaction.

   ```sql
   BEGIN READ ONLY;
   SELECT name, checksum FROM public._bpulse_migrations ORDER BY name;
   ROLLBACK;
   ```

   Compare filenames and SHA-1 checksums with all 19 repository SQL files. Live status of **0010 through 0018 is unknown**. Stop on drift. Never replay applied files. The new [0018_product_review.sql](../drizzle/0018_product_review.sql) adds project time zone and cover, milestone revisions and actions, journal references, version evidence, walkthrough and review guidance, and engineer responsibility.
3. **PASS locally · BLOCKED for production upgrade.** Fresh installation through 0018 passed. A local 0017 backup restored with 18 ledger entries and two seeded projects, then upgraded through 0018. Before release, make an encrypted production backup, restore into an isolated environment, sanitize it, verify counts, rehearse only outstanding migrations and test both builds. Rollback with the previous application against the additive schema remains **NOT TESTED**. Verify it before migration and preserve newer data.
4. **BLOCKED · Storage.** Create a private Supabase bucket without anonymous or direct customer access. Configure `DOCUMENT_STORAGE_ADAPTER=supabase`, `DOCUMENT_STORAGE_BUCKET`, HTTPS `NEXT_PUBLIC_SUPABASE_URL` and server-only `SUPABASE_SERVICE_ROLE_KEY`. Supply an executable absolute `DOCUMENT_CLAMSCAN_PATH` and signatures no older than seven days on a compatible runtime. Verify quarantine, scanning, authorized preview, revocation and denial across clients. Upload limits are 4 MiB on Vercel and 25 MiB elsewhere. Keep sharing blocked if scanning is unavailable.
5. **BLOCKED · Email.** Resend domain lookup returned 401. Health indicated configuration, without confirmed delivery. Check `notify.bpulse.dev` in the correct Resend account, publish the exact dashboard DNS records including DKIM and required return-path MX and SPF, and confirm verification. Set a verified `RESEND_FROM` and scoped `RESEND_API_KEY`. Verify receipt in authorized test inboxes, expiry, retries, deduplication and webhook delivery before customer use.
6. **BLOCKED · Kept and scheduled sync.** Kept deployment lookup returned 403. Obtain project read access and verify the deployed revision and signed integration contract. Confirm matching `KEPT_ORIGIN`, `KEPT_INTEGRATION_KEY` and `KEPT_INTEGRATION_SECRET`. Production metadata lacked `CRON_SECRET`. Configure it and verify the authenticated daily 06:00 UTC request to `/api/cron/sync` in staging, including correction, withdrawal and retry behavior.
7. **BLOCKED · Release.** After the gates clear, rerun the two-customer journey against staging with real private storage, scanning, Redis, Kept and authorized mailboxes. Obtain approval for an explicit-path commit and deployment. Back up first, apply only verified missing migrations before the application release, then verify the ledger, sign-in, file isolation, approvals, mail and cron. On regression, pause writes and use the rehearsed rollback procedure.
