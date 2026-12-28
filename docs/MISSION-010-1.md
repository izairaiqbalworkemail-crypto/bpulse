# Mission 010.1 · Release evidence, 29 December 2026

**Pre-release record.** At the time of the workspace tests, production served f5df032caa993b140430ea542bb0d1b611b504d3. The earlier 67ca100 baseline predates the Mission 010 release. Vercel deployment dpl_857vPbAhi4RWCNPH7zyVZUHFgVfr activated the production webhook secret from the existing source. That environment-only deployment excluded the local changes below. No new paid service or migration was added.

## Operational evidence

- The previous release restored encrypted public schema and data to an isolated PostgreSQL cluster, rehearsed 0021, checked row counts, applied it and verified 22/22 checksums, draft RLS and denied direct API reads. Backup and key still need separate owner-controlled escrow. Include object storage and provider configuration in a recovery drill.
- The live webhook rejected an unsigned POST with 401. One owner-approved workspace email was accepted at 22:28:11 UTC on 28 December. The ledger showed no provider event and no matching delivery audit at recheck. Check the Resend endpoint at https://www.bpulse.dev/api/webhooks/resend, its delivered subscription and attempts. Replay the genuine provider event and match it to the accepted provider ID. Rotate the signing secret shared in chat in Resend and Vercel together.
- Seven queue records and zero dead letters were observed. The current Vercel team cannot locate Kept. The only observed sync request in 48 hours was a 401. Obtain the correct team access, reconcile a test enquiry and verify an authenticated scheduled run before replaying jobs.
- Confirm staff link redemption, two authorized hosted test organizations and session revocation. Verify managed scanner maintenance, fail-closed quarantine, and historical token revocation through owner records. Keep the [founder checklist](FOUNDER-OPERATING-GUIDE.md) in force.

## Local candidate

Today replaces the duplicate detailed project preview with up to five priority summaries, recovery actions, published changes, review links, journal evidence and commitments. Project lifecycle is independent of schedule risk. Timestamps use the browser zone. Date-only commitments stay on the agreed project day. The editor shows existing milestone context and uses the shared next-step field for client-safe blockers and commitments. The existing review and publication path remains authoritative. No live Kept import was verified.

Private conversations remain between the submitting client and authorized studio staff. Every linked project must be published with active membership and explicit participation. Other project members do not inherit the conversation. Inbox groups matching notices and separates unread state from requests awaiting a response and reviews. Older requests and alerts use separate source cursors. Search and saved pages use timestamp and UUID ordering. The thread itself still loads full history. Draft comparisons use prior content and reply target under a lock. A competing editor can preserve a separate copy. Recovery only covers saved edits. Five recent drafts are displayed and old rows still need a retention job.

## Performance

Local Chromium navigation loadEventEnd in milliseconds. Each size used the same synthetic base project plus additional projects with one milestone and five updates each. Five new contexts each performed a first and repeat navigation. The server remained running. These are browser-context medians, with no claim about server cold starts.

| Projects | Fresh baseline → candidate | Repeat baseline → candidate |
| --- | --- | --- |
| 1 | 96 → 96 | 83 → 62 |
| 10 | 95 → 86 | 83 → 58 |
| 100 | 103 → 97 | 88 → 63 |

The first individual observation worsened from 320 to 365 ms. The historical 216 to 374 ms single-run difference remains unexplained. Today avoids a second project detail fetch, selects only the latest published update per project, groups ready deliveries in SQL, reuses identity within the request and groups related rows in memory. Repeat measurements improved. Production latency and human understanding remain unmeasured.

## Verification

Production build passed. 461 Vitest and five IndexNow tests passed. Changed TypeScript files passed ESLint. Chromium, Firefox and WebKit covered four routes at four widths with no overflow. Eight Chromium axe scans reported no violations under the selected tags.

[Desktop recording](screenshots/mission-010-1/tasks-1280.webm) · [Phone recording](screenshots/mission-010-1/tasks-390.webm) · [Today](screenshots/mission-010-1/today-1440.png) · [Inbox](screenshots/mission-010-1/inbox-390.png)

Automated tasks located the actual risk, reached decisions and the revision form, restored an interrupted draft and retained both competing tab edits. A lost response on the isolated development origin retried with one persisted reply and the correct parent. The production-mode loopback origin was rejected with 403 as configured. A second client could neither open nor search the thread. Revocation during an active local session removed project, conversation and search access on the next request. Synthetic membership was restored. Integration tests covered two organizations, stale deletion and equal-timestamp pagination.

No human participant completed a timed study. Run the same tasks unaided on both builds in counterbalanced order. Ask participants to explain the blocker and next action within 30 seconds, locate an earlier decision or message within 20 seconds, submit a specific request within 60 seconds, complete a version review and recover an interrupted draft verbatim. Record duration, errors, completion and assistance separately. Suppress small cohorts. A recorded browser path cannot establish these targets.

## Separate public demonstration specification

After core certification and separate approval, publish a static build on an isolated origin with no shared cookies, environment secrets, application database, server actions, analytics, outbound mail or service worker. Bundle a schema-validated synthetic fixture and local media. Deny network connections and forms by CSP. Use hash navigation, keyboard support and a permanent “Demo · fictional data” banner. Reset restores the bundled state without writing to browser storage.

Use a fictional storefront. Start at a delayed checkout milestone with reason and revised commitment. Link a dated engineering update to a local test image, its anchored discussion, a versioned delivery and a documented decision with alternatives. A visitor can filter messages, inspect the reply parent, compare versions, preview requesting changes and open the handbook. All choices stay in memory. No actual submission is possible.

Release tests must fail on any external request, mutation, real identifier, production URL, credential or retained session. Test the full path with networking disabled after loading, a second fresh context, phone layout and keyboard-only navigation. Keep this deliverable at specification stage until separately approved.

## Studio access release follow-up

The subsequent release request includes the workspace, email identity and Studio fixes. Signed-in visits to the login page redirect to the overview. Verification and dashboard loading now have separate states. The browser stops waiting on a sign-in request after 12 seconds. A timeout can occur after the server has consumed the link. Reopen Studio in the same browser or request a fresh link if needed.

Local synthetic mail capture verified confirmation, secure session cookie and replay denial. Chromium also passed signed-in redirect, expired-link recovery, stalled-response recovery and 320, 390 and 1440 pixel layouts. Production build and 468 tests passed. The [mobile login](screenshots/studio-access/login-390.png) and [desktop confirmation](screenshots/studio-access/confirm-1440.png) use the original paper artwork. These release checks do not establish hosted delivery events, scheduled reconciliation, scanner readiness or the unresolved owner checks above.
