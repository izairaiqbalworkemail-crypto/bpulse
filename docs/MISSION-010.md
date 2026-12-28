# Mission 010 · Customer operations

Pre-release baseline 67ca100. The owner subsequently authorized 0021 and production rollout with the outstanding checks tracked in the [founder guide](FOUNDER-OPERATING-GUIDE.md). This report records evidence collected before that authorization.

## Authority and reuse map

| Entity or operation | Owner and key | Projection and access | Current disposition |
| --- | --- | --- | --- |
| Identity and enquiry | bpulse workspace_clients.id, submissions.id | Verified email, single-use link, session digest and ownership | Operational intake and founder sign-in previously confirmed |
| Organization and project access | bpulse client_memberships and engagement participants | Explicit membership and project permissions. Never infer access from a domain | Implemented, hosted revocation rehearsal pending |
| Execution and staffing | Kept internal organization, project and assignment keys | Signed v1 enquiries projection, opt-in fields only. Keep Kept authoritative for execution | Local round trip previously passed. Production pairing unverified |
| Intake sync | bpulse submission ID, client_sync_queue, client_project_view | Durable retry, bounded dead letters, last successful projection and sync warning | Partial. Scheduled progress unconfirmed |
| Published delivery | bpulse engagement ID, milestones, project updates, deliverable version ID | Client publication boundary. Preserve each review and feedback. Never write Kept execution state from a customer view | Implemented, missing live migration check identified |
| Thread | bpulse submission ID and immutable message UUID | Client ownership and allowed staff. Server operation stores first and notifies afterward | Implemented. Request lists and alerts overlap |
| Notifications | bpulse notification ID and permittedNotice | Receipt belongs to customer. A notice and a message read state have different semantics | Implemented, hosted email evidence missing |
| Files | bpulse document ID, private object key and version | Authorize per read. Quarantine until a trusted scanner clears the bytes | Partial. Storage configured, scanner unavailable |
| Knowledge | bpulse published handbook and decisions | Authorized projects only. Keep historical reasoning attached to source | Implemented per project, global retrieval incomplete |
| Commercial | Existing signed agreement or external billing system | No approved authoritative invoice feed | Missing customer ledger. No processor or invented balance |
| Public attribution | Relay acquisition boundary | No private searches, documents, thread content or identifiers in public analytics | Keep separate |
| Creator workflows | Clipdesk | No workspace import authority | Outside scope |

Use the existing authenticated enquiry contract in src/lib/workspace/kept.ts and the Kept v1 enquiries handler. Extend it only through an agreed schema with stable external IDs, signed requests, replay checks, organization scoping, a monotonic source revision and explicit publication state. Preserve the last valid projection on errors. Reconcile by source ID and version. An unavailable source cannot imply deletion. Keep customer content, execution records and commercial obligations under their respective owners.

## Research and product decisions

This review uses public product documentation and self-selected user reports. The second column is a design judgment about the risks of adopting the pattern here. The reports illustrate failure modes and cannot establish prevalence.

| Source and strength | Where a client can still lose context | bpulse response |
| --- | --- | --- |
| [Slack threads](https://slack.com/help/articles/115000769927-Use-threads-to-organize-discussions) keep follow-ups together | A [user reported missing replies](https://www.reddit.com/r/Slack/comments/hwnnf5/not_getting_notifications_when_someone_replies_to/) despite following a thread | Store a parent message ID, show a return link and keep unread state in the thread independently of email |
| [Linear Inbox](https://linear.app/docs/inbox) consolidates issue notifications | Treating all unread items as tasks creates busywork | Separate unread from requests awaiting a reply and ready versions |
| [Basecamp](https://basecamp.com/features) uses recurring check-ins | Asking engineers to repeat delivery facts in check-ins creates stale copies | Summarize published updates and the next milestone in place |
| [Notion backlinks](https://www.notion.com/help/create-links-and-backlinks) expose document relationships | [Search frustration](https://www.reddit.com/r/Notion/comments/1ukl8n0/is_anyone_else_frustrated_with_notion_search/) illustrates the cost of remembering the exact title | Give each result a stable destination, project or request context and date |
| [Figma comments](https://help.figma.com/hc/en-us/articles/360039825314-Guide-to-comments-in-Figma) tie discussion to an artifact | A [reviewer describes manually reporting resolution](https://www.reddit.com/r/FigmaDesign/comments/wlvn8p) | Separate acknowledgment from acceptance. Preserve approval on the exact version and publish resolution events in D |
| [Stripe search](https://docs.stripe.com/dashboard/search) supports direct resource lookup | A charge alone does not explain agreed scope | In F, retain provider reference and link to the originating approved scope change |
| [Intercom checklists](https://www.intercom.com/help/en/articles/6661022-design-your-checklist) guide onboarding | Static steps can ask returning clients to repeat work | Show the next real request step, contact and target when available. C will only ask for missing information |
| [GitHub reviews](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) distinguish comments, change requests and approval | A later revision can hide why an earlier one failed | Preserve the existing immutable delivery review and compare versions in D |
| [ManyRequests](https://manyrequests.com/agency-project-management-software) connects briefs, queues and proofing | Customers can lose the source discussion when filling a form | C will start from a specific message and preserve its source |
| [Loom comments](https://support.atlassian.com/loom/docs/react-to-videos-with-emojis-and-in-video-comments) capture feedback in time | An external video may vanish or be replaced | Store an authorized version and optional time offset alongside feedback in D |

## Inventory and customer journey

The [baseline gallery](screenshots/mission-009/Workspace-tour.html) contains 43 states. The grouped audit below covers those views. This pass visually reviewed an overview of all captures and exercised the changed flows in depth. Historical screenshots do not certify every control.

| Screens | Source and access | Status and reuse |
| --- | --- | --- |
| Client and studio entry | Workspace one-time digest and studio token plus allowlist, proxy and redemption transaction | Client previously confirmed. Studio captured locally. Production staff test pending |
| Empty account, enquiry, active home, projects | Workspace session, owned submission rows and Kept projection, published engagement permissions | Different lifecycle states retained. Today derives priority from reviews, unread and milestone evidence |
| Requests, thread, notifications, account | Conversation messages, client notifications, workspace profile and preferences | Partial overlap. Inbox groups notices with corresponding resources. Existing request filters and settings retained |
| Project overview, journal, roadmap | Authorized engagement, published or corrected project updates, milestones and target history | Available locally. Guarded server reads and existing time zone rules reused |
| Deliverables, files, decisions, handbook, handover | Version, review, document, decision, knowledge and handover rows | Implemented, hosted clearance and revocation still pending |
| Studio overview, inbox, follow-ups, pipeline, clients and profile | Staff session, submissions, lead state and owned relationship records | Existing authenticated operations. Reserved test identities excluded by existing rules |
| Studio conversations and thread | Staff session, same conversation messages and published reply delivery | Reused. Acknowledgments are visible to staff. Personal saves have no staff presentation |
| Project list and editor, people, milestones, updates, deliverables, files, decisions, handbook and handover | Staff session and authenticated server actions writing existing bpulse publication records | Implemented. Preserve internal and client publication boundaries |
| Studio update and delivery queues, sync, reports, analytics, jobs and candidates | Existing staff-only lists and queues | Retained. Recruitment and acquisition do not belong in the client inbox |

Primary journey runs from enquiry to a verified identity, request assessment, staff linking, published project, milestone evidence, client review, revision, approval and handover. The studio must explicitly grant access. Negotiation, contractual acceptance and payment currently remain external. A proposal, message or acknowledgment never serves as commercial approval.

Client navigation now starts with Today and Inbox. Requests retains status filtering. Projects leads to scoped project sections. Knowledge remains available through authorized project handbooks. Settings contains profile, preferences and security. The command menu indexes page names and authorized project sections across projects. Message bodies use a separate authenticated Inbox search. A global knowledge index and commercial tab would be premature without authoritative sources.

## Release record

- **Database passed.** At first read the linked production database matched 19/19 existing migrations. Both recovery fields and the staff redemption table were absent. The private bucket existed, with seven queued jobs, zero dead letters and zero recorded delivered events.
- With approval, encrypted fresh public schema and data dumps were restored in a disposable PostgreSQL 17 cluster with TCP disabled. The data dump flagged circular references between engagements and project documents. Restoration succeeded. The exact guarded upgrade preserved counts for submissions, clients, engagements, messages and versions. The backup excludes storage bytes, provider settings and other schemas.
- Applied only the baseline 0019 and 0020 SQL under an advisory lock with ledger and schema preconditions in one transaction. Independent readback confirmed 21/21 matching checksums, nullable recovery fields, staff redemption row security, expiry index and denied API-role reads. Keep the local backup and key outside Git and move recovery material into separate owner-controlled storage. Retain these additive changes on application rollback.
- **Deployment unchanged.** GitHub main and Vercel production were 67ca1008fa33befac49b64ecffe193b8aeca7634. The [live app](https://www.bpulse.dev/workspace) runs that baseline. No Slice B code or migration 0021 has been deployed. The existing signed-in service depends on the two now-applied migrations.
- **Slice A remains blocked.** The [status endpoint](https://www.bpulse.dev/api/status) reported delivery pending despite working database, Redis, intake and configured email. The Kept Vercel project returned 403. Unsigned cron returned 401. These responses do not prove a successful scheduled sync.
- **Staff access unconfirmed.** One authorized production request returned HTTP 202. This endpoint conceals allowlist membership. No change to the allowlist. The repeat check at 21:57 UTC on 28 December 2026 found 18 mail rows unchanged, zero recorded deliveries and zero staff redemptions. The founder previously confirmed client sign-in. These are independent login flows.
- No scheduled success was established in the available 48-hour log window. Provider webhook setup, a matched live delivery, maintained file scanning, historical GitHub credential revocation and an authenticated hosted journey remain unverified. No additional paid service was added.

## Slice B local candidate

Today aggregates permitted projects, outstanding reviews, unread activity and upcoming milestones. Published delay reasons and recovery plans can explain missed targets. The return view links up to ten recent published changes since the previous visit. Enquiry-only customers can see request state and open a conversation. An empty account has its own next step.

Inbox combines up to 100 requests and 100 permitted notifications with review work, groups matching destinations and provides action, unread, message and saved views. Read mutations also check notice access. Message search checks ownership on the server and returns up to 50 literal matches with excerpts. Query text stays out of the URL. A saved message opens at its original position.

Migration 0021 is local only. Replies have a same-client, same-thread parent constraint. The send operation reuses an operation ID for retries and checks payload and parent. Personal saves and acknowledgments persist separately. Staff can see acknowledgments. Server draft saves wait 750 ms and restoration is limited to seven days. An interruption before a save completes can still lose edits. Visibility and connection changes trigger refresh. See [remaining contracts](MISSION-010-BACKLOG.md) for retention, pagination, broader conversation types, entity links and other gaps.

## Verification and limits

Local production build generated 277 static pages. Type checking and lint passed. Vitest passed 458 tests across 70 files and Node passed five IndexNow tests. PostgreSQL integration checks covered ownership, concurrent sends, saves, acknowledgment, draft and search isolation. Signed synthetic Resend events covered matching, tamper rejection, unknown IDs, duplicate and stale events. These tests use isolated credentials.

Chromium, Firefox and WebKit rendered Today, Inbox, thread and decisions at 320, 390, 768 and 1440 pixels without horizontal overflow across 48 checks. Eight Chromium axe scans reported zero violations under the selected WCAG A/AA tags. Keyboard and screen reader sign-off with users remains open. Empty and enquiry-only layout checks also passed. [Today](screenshots/mission-010/operations/today-1440.png) · [Mobile inbox](screenshots/mission-010/operations/inbox-390.png) · [Mobile replies](screenshots/mission-010/operations/thread-390.png) · [Enquiry](screenshots/mission-010/operations/enquiries-390.png)

| Scenario | Strongest available evidence | Still needed |
| --- | --- | --- |
| A | Prior local intake and verification, current enquiry-to-composer browser pass | Hosted end-to-end and comprehension |
| B | Local authorized project and request navigation | Hosted multi-project history |
| C | Earlier local publishing journey and current published update deep link | Hosted publication and recipient checks |
| D | Local replies, save, acknowledgment, search and reload | Structured conversion and hosted two-way delivery |
| E | Earlier local changes on v1 and approval on v2, current review navigation | Repeat hosted with authorized reviewer |
| F | Synthetic 45-day absence, exact update opened and action filter reached review | Real comprehension timing |
| G | Decisions rendered at all four widths | Historical reasoning retrieval task |
| H | Second account received a streamed not-found view with HTTP 200, no content or composer and no search results. Database isolation passed. Prior private file denial | Hosted URL, API, file, search and revocation matrix |
| I | Mobile browser dropped the successful send response. Retry returned 200 and one database row retained its parent. Saved draft survived reload | Offline unsaved edits, multi-tab conflicts and request conversion |
| J | Mobile enquiry, conversation, saved link and review surfaces checked | Complete hosted mobile journey |

## Before and after

Chromium at 1440 px on loopback using production builds. Navigation loadEventEnd in milliseconds. Each column pair compares baseline 67ca100 with the local candidate. Three warm observations per page are insufficient for a general performance claim.

| Page | First baseline | First candidate | Warm median baseline | Warm median candidate |
| --- | ---: | ---: | ---: | ---: |
| Workspace home | 216 | 374 | 93 | 93 |
| Requests | 57 | 58 | 48 | 49 |
| Thread | 60 | 71 | 54 | 53 |
| Decisions | 56 | 52 | 54 | 50 |

The first home load regressed by 158 ms in this run. Profile repeated cold starts and production-like project counts before release. Load times cannot establish task comprehension or customer preference.

[Operator SQL](../scripts/qa/workspace-outcomes.sql) reports 30-day median enquiry-to-verification and submission-to-approval intervals, suppressing medians below five observations. Verification is a proxy for entry. The open-thread count where the client last wrote over 24 hours ago is a triage signal. Local small-sample output suppressed both medians and returned zero waiting. No production behavioral baseline or achieved usability target is claimed. Follow the [measurement plan](MISSION-010-BACKLOG.md) and [founder guide](FOUNDER-OPERATING-GUIDE.md) before promotion.
