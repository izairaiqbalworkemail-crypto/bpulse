# Mission 012 — status and what remains

Written for: the next agent (or engineer) continuing `bpulse-platform`.

## Where things stand (29 Dec 2026, end of the second session)

Gate 3 is **complete and verified**. On top of the delivery core (deliverable
versions, version-specific review, decisions) the platform now has:

- **Documents** — `internal/storage` (Store interface + local adapter),
  `internal/documents`: multipart upload with progress, versions, categories,
  authorized streaming downloads, explicit publish/withdraw, and the scan
  gate: no `clean` verdict, no bytes, for anyone. Scanning is a durable job
  (`document.scan`): ClamAV INSTREAM when `CLAMD_ADDR` is set, EICAR check in
  development. Quarantine and re-scan are integration-tested with a real
  EICAR upload.
- **Handover** — `internal/handover`: per-area items, derived completion,
  refusal of credential-looking text, stakeholder-only idempotent client
  confirmation, record closed after confirmation.
- **Knowledge authoring** — drafts, per-publish revisions, withdrawal,
  project linkage, client preview; studio Knowledge view.
- **Notifications** — delivery/document/journal/handover events write
  in-app notifications + outbox events inside the business transaction;
  `bp_relay_outbox` routes by event type; `email.event_notification`
  re-authorizes the recipient at send time; delivery records are idempotent
  per notification. Lesson recorded: under RLS, `INSERT … ON CONFLICT` also
  checks the SELECT policy, so the outbox insert must not use it.
- **Studio Delivery queue** — cross-project current-version queue with
  needs-attention/awaiting-client/changes-requested/approved filters and a
  5-day overdue flag; rows deep-link into the project; email ledger kept.
- **Project Journal** — structured entries (why, problem, can-test,
  technical, limitations, next action, milestone/deliverable links), weekly
  grouping, Today spotlight deep-links to the exact pending review
  (`overview.next_review`).
- **⌘K command palette** in both apps (navigation only, authorized
  destinations only), keyboard-tested.
- **Verification** — gofmt/vet/unit/integration green; tsc + production
  build green; Playwright across Chromium, Firefox and WebKit; axe
  serious/critical clean on three key screens after darkening
  `--ink-faint`/`--ink-mute`/`--amber` (was 2.6:1); keyboard-only journeys
  automated. CLS was 0.33 and is 0.0025 after gating Today on the overview.
- **Measured performance** — see `bpulse-platform/docs/BENCHMARKS.md` and
  `scripts/loadtest.mjs`: zero errors at 10/100/500 concurrent users,
  ~2,300 req/s single-process ceiling (CPU-bound), p95 under 80 ms at 100
  VUs; LCP 136 ms, warm navigation 71 ms.

## Environment (this machine)

Docker is dead; the stack runs on Homebrew PostgreSQL 17 (:5432), databases
`bpulse_platform` / `bpulse_platform_test`. API :8081 (env
`DOCUMENT_STORAGE_DIR=bpulse-platform/data/documents`, gitignored), worker,
client :5175, studio :5176 (`BPULSE_API_TARGET=http://127.0.0.1:8081`).
Sign in with the `bpulse_session` tokens in `/tmp/bpulse-seed.json`
(`go run ./services/platform/cmd/devseed` mints fresh ones).

## Do next, in order

1. **SSE for delivery events.** The hub carries messaging only; deliverable,
   document and handover events should push the same way so lists update
   without reload.
2. **Client attachments.** Let a client upload into a conversation or a
   deliverable review through the existing scan gate.
3. **S3-compatible storage adapter** implementing `storage.Store`, and
   `CLAMD_ADDR` in any shared environment.
4. **Cross-replica rate limiting** (Postgres- or Redis-backed), the one
   remaining single-replica assumption.
5. **Notification preferences** (per-channel mute) and reply-by-email.
6. **Gate 4**: Kept/Relay integration contracts, legacy migration rehearsal
   on an isolated copy (`MIGRATION-MAPPING.md`), backup/restore rehearsal,
   rollback documentation, production-readiness checklist.
7. **Human screen-reader pass** (axe automation is not that) and i18n
   groundwork if international clients need it.

## Rules that bind you

Read `docs/PULSE_CURRENT_STATE.md` section 0 and `bpulse-platform/docs/GAPS.md`
first. The legacy Next.js app stays authoritative and untouched. Work on a
branch; do not push to `main`. Never weaken RLS to make a screen work. Honest
empty states beat invented numbers.
