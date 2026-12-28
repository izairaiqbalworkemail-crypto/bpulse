# Mission 010 implementation order

These are proposed changes. The [release record](MISSION-010.md) identifies working features. Start with the [production checklist](FOUNDER-OPERATING-GUIDE.md). Stop promotion on any authorization, delivery, recovery or synchronization failure.

## P0 · A and B

1. Close the hosted gates in the checklist. Record deployment SHA, migration hashes, time, sanitized event IDs and outcomes. Validate private route cache behavior and revocation with two isolated organizations. Profile first visits at 1, 10 and 100 projects. Compare repeated runs against the same fixture.
2. Add revision checks to draft saves keyed by author and thread. On conflict retain both texts and offer comparison. Keep unsent edits visible until acknowledged. Delete expired rows in bounded batches after seven days and test expiry, tab races and interrupted writes. Add cursor pagination by timestamp and immutable ID for notices, search and history. Test boundary ties, reconnect and duplicate events.
3. Extend conversations with explicit organization, optional project, visibility, topic and participant rows. Backfill existing requests as restricted threads. Grant organization access through active membership, project access through participation and direct access through named recipients with current entitlement. Resolve each linked request, milestone, decision and deliverable independently on every read. Reject mixed scopes. Test revocation during search, reply, notification and download.
4. Store allowlisted rich text nodes, sanitized plain-text search projections, authorized mention IDs and unique reactions by message, actor and kind. Recheck recipients at delivery. Deduplicate notification jobs by event, recipient and channel. Respect preferences and digest windows. Allow private attachments only after scanner clearance tied to the immutable object digest. Reject forged mentions, unsafe links and stale scan results.
5. Add Today sources for scheduled updates, decisions, demos and explicit risks where published. Show last publication time, owner and next action. Preserve unknowns. Test sparse, stale, corrected and revoked records. Add a reviewed Slack import only with scoped owner consent, channel preview, identity mapping and deletion policy. Preserve source timestamps and authors, deduplicate by workspace, channel and message ID and exclude private channels and DMs. No automatic cutover.

## P1 · C · Intake and timeline

- Extend the existing enquiry with a versioned brief keyed by submission. Ask for objective and problem first. Offer optional vision, audience, technology, budget, delivery expectations, stakeholders, cleared assets and documentation as needed. Save partial fields with expected revision. Resume under the same verified identity. Require explicit invitation rights and project grants for colleagues.
- Show stage, responsible party, missing information and next promised update from actual records. Studio controls assessment and proposal. Require signed agreement evidence before activation. Follow delivery with launch and improvement records. Log actor, previous stage, next stage and timestamp. Reject stale transitions.
- Add a message conversion action taking source ID, target kind, summary, destination and operation UUID. Recheck source read and target create permission. In one transaction create a request, decision proposal or review task and a unique source link. Return the same target on retry. Never grant approval via conversion. Test double-click, cross-project failure and deep links in both directions.
- Project published events from milestones, releases, demonstrations and evidence-backed updates by source ID and revision. Preserve corrections, author, impact, evidence, blockers, recovery and next update. Kept owns internal work. Studio approves publication. Suppress private notes and employee activity tracking. Test ordered replay, withdrawal, out-of-order events and historical access.

## P1 · D · Reviews and decisions

Extend existing version reviews with anchored comments keyed by version and location, demo links, acceptance criteria and evidence. Present changes since the prior version and unresolved feedback. Only an authorized reviewer can submit a verdict against the current immutable version. Lock the version, verify expected revision, persist verdict and enqueue once in one transaction. Reject stale approvals and preserve prior feedback. Record options, trade-offs, rationale, decision owner, date, consequences and superseding decision ID. Test a mobile revision cycle and two simultaneous conflicting verdicts.

## P2 · E · Knowledge

Index published handbook sections, decisions, releases and cleared documents by project, source, version and section. Include purpose, usage, dependencies, troubleshooting, glossary, related demo and maintainer. Reauthorize before ranking, excerpting and opening. Withdraw index entries on unpublish and suppress superseded sections by default. Show source and last review date. Test a historical decision lookup, a correction and immediate permission loss with a stale index.

## P2 · F · Commercial records

Require a named contract or billing owner and authorized connector before enabling this view. Store external record ID, source revision, project, kind, currency, minor units, due date, status and authorized source link. Keep estimates, original agreement, approved changes, milestone obligations, invoices and receipts distinct. Restrict to finance delegates. Verify signed imports, reconcile by revision and retain last successful sync time. Show unknown status on missing evidence. Test duplicate receipts, reversals, mixed currencies, stale sources and denied roles. Preserve marketplace payment routes.

## P3 · G · Product Companion

Begin with deterministic project-scoped queries for weekly updates, blockers, release changes, pending reviews and decision rationale. Use published records and link every statement to its exact source version. Label estimates and recommendations separately. Return insufficient evidence on gaps. Apply access checks before retrieval and again at display. Treat source text as data and permit no tool execution. Test adversarial documents, private notes, revoked access and same-name projects in separate organizations. Require separate approval for model spend.

## Measurement protocol

Use the [aggregate report](../scripts/qa/workspace-outcomes.sql) for verification, approval and waiting threads. For actual entry, record only the elapsed interval from first enquiry to first authenticated view. Count repeated status questions through voluntary staff classification per project-week. Track unanswered questions separately from all waiting threads.

Run consented, counterbalanced baseline and candidate tasks with equivalent synthetic projects. Time correct status explanation (30 s), locating a decision and rationale (20 s), submitting a complete request (60 s) and publishing an evidenced update (120 s). Record failures and assistance as well as median successful time. Compare restored draft content in the test harness after interruption. Require exact recovery. Measure self-service and knowledge success as unaided completions over attempts. Ask an optional satisfaction question and track voluntary workspace preference among customers offered both channels. Avoid importing Slack activity to measure preference.

Keep only task type, build, device class, duration, outcome and optional rating in restricted research records. Exclude content, search strings and direct identifiers. Delete raw observations after 30 days and suppress small cohorts below five. Report sample sizes and missing responses before interpreting any difference.
