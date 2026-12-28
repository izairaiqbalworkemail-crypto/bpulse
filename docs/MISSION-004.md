# MISSION 004 — two-way client communication

**Scope:** close Mission 003, then build a persistent two-way conversation on
each client request, a staff conversation inbox, and the notification path.

**Nothing was committed, pushed, deployed, or applied to production.** All work
is in the working tree. No DNS, credential or environment changes.

---

## 1. Mission 003 verification (Part 1)

Re-verified against the actual implementation, not the documents.

| Requirement | Where | Result |
|---|---|---|
| Durable client projection | `client_project_view`, `src/lib/workspace/projection.ts` | Present. Only a status string and an approved slug cross the seam. |
| Background synchronization | `src/lib/workspace/sync.ts`, `/api/cron/sync` | Present. Durable queue, per-client batching, 4 s timeout. |
| Retry handling | `runSyncQueue` / `failJobs` | Present. Bounded 5 attempts, exponential backoff, dead-letter. |
| Duplicate and out-of-order events | queue primary key + `source_version` guard | Present. Replays claim nothing; a stale observation is rejected. |
| Last successful synchronization | `client_project_view.synced_at` | Present. |
| Stale information indicators | `SyncNote` | Present. Failed refresh keeps the status and shows a quiet note. |
| Assignment revocation | successful null observation overwrites | Present and tested. |
| Kept outage recovery | retain-then-recover | Present and tested. |
| Admin sync desk | `/admin/sync` (internal, session-gated) | Present. Permission-protected by the studio session. |

The 332-test baseline from Mission 003 is superseded by the concurrent agent's
admin work; the current suite is **387 passing** with the Mission 004 tests.

**Concurrent work.** Another agent implemented `MISSION-GLOBAL-004` (lead
management, migration `0011`, a rebuilt admin shell, new `AdminNav`). This
mission **extended** that shell (a Conversations nav item, icon and badge) and
**did not overwrite** any of it. One pre-existing failure in the concurrent
agent's `initialsOf` (their test expected `AD`, the implementation returned
`AE` for `admin@example.com`) was fixed because it blocked a green suite; the
fix is isolated and matches their test's stated intent.

Migration numbering was checked against the live ledger, not assumed:
`0010` was applied, the concurrent `0011` existed on disk but was not in the
ledger, so **`0012` is the next free id** and is what Mission 004 uses.

---

## 2. Architecture decisions

### 2.1 One message store, both directions

`client_replies` already held every published studio reply. It becomes the
single conversation store: a row's `sender_type` says whether the studio or the
client wrote it. No message is copied, no second conversation history exists,
and every Mission 002 reply is preserved as a studio message.

### 2.2 One conversation row per request

`client_conversations` holds the per-request lifecycle (`open` / `resolved`) and
the last activity. Unread counts are **derived** from `client_replies.read_at`,
never stored, so they cannot drift. The conversation is keyed by submission and
scoped by `client_id`.

### 2.3 Ownership is database-enforced

Both `client_replies` (existing) and `client_conversations` carry a composite
foreign key `(client_id, submission_id) → submissions(client_id, id)`. A message
or conversation for another client's request is rejected by the database. The
route derives `clientId` and the sender identity from the session, never the
body.

### 2.4 Idempotency is the primary key

The client composer generates one `messageId` per draft and reuses it on retry.
`appendClientMessage` inserts `ON CONFLICT DO NOTHING`, so a lost response can
never store a second copy. The same pattern already governed studio replies.

### 2.5 Read state is per message, not per conversation

A message carries `read_at` — when the *other* side read it. Client unread = the
studio messages with `read_at is null`; staff unread = the client messages with
`read_at is null`. Opening a conversation marks the other side's messages read.

### 2.6 Notifications never lose a message

The message is committed before the notification is attempted. The staff email
runs in `after()` (after the response), records `sent`/`failed` on the message,
and never rolls back the save. The client reply email is the existing
`sendAdminReplyEmail`.

### 2.7 Kept stays out of the conversation

bpulse is authoritative for client-facing conversations. Kept's
`client_messages` + `reply_drafts` are the internal CRM thread with claim
classification; they are not a client channel. Nothing is copied into Kept
automatically, and no broad database access is introduced. An explicitly
authorized future projection is documented in §8.

---

## 3. Changed files

**Database**
| File | Change |
|---|---|
| `drizzle/0012_client_conversations.sql` | New. `sender_type`, `read_at`, nullable `subject`, `channel` adds `portal`, unread/thread indexes, `client_conversations` table, backfill of existing replies. |

**Data layer**
| File | Change |
|---|---|
| `src/lib/db/schema.ts` | Modified. `clientReplies` gains `senderType`, `readAt`; `subject` nullable. New `clientConversations`. |
| `src/lib/workspace/conversation.ts` | New. Client reads, idempotent append, mark read, unread counts, status. |
| `src/lib/admin/conversation.ts` | New. Staff inbox, filters, detail, mark read, resolve/reopen, staff unread. |
| `src/lib/admin/replies.ts` | Modified. `publishReply` now creates/reopens the conversation and marks client messages read. |
| `src/lib/admin/submissions.ts` | Modified. `AdminReplySummary.subject` nullable. |
| `src/lib/workspace/replies.ts` | Modified. `ClientReplyView.subject` nullable. |
| `src/lib/workspace/projection.ts` | Modified. `RequestView.unread` + `withUnread`. |
| `src/lib/email.ts` | Modified. `sendClientMessageNotification` (no message body). |

**Client surface**
| File | Change |
|---|---|
| `src/app/api/workspace/message/route.ts` | New. Session-scoped, same-origin, rate-limited, idempotent. |
| `src/app/workspace/requests/[id]/page.tsx` | Modified. Conversation thread + composer, unread snapshot, mark read. |
| `src/app/workspace/page.tsx`, `requests/page.tsx` | Modified. Unread counts on the overview and rows. |
| `src/app/workspace/layout.tsx`, `src/components/workspace/AppNav.tsx` | Modified. Total unread badge on Requests. |
| `src/components/workspace/ConversationThread.tsx` | New. Flat chronological timeline, sender, time, date rules, "New". |
| `src/components/workspace/Composer.tsx` | New. Draft id, sending state, retry preserves text. |
| `src/components/workspace/RequestsList.tsx` | Modified. Unread badge per row. |
| `src/app/workspace/workspace.module.css` | Modified. Thread, composer, unread styles. |

**Staff surface**
| File | Change |
|---|---|
| `src/app/admin/conversations/page.tsx` | New. Focused inbox: Awaiting studio / Awaiting client / Unread / Resolved / All. |
| `src/app/admin/conversations/[id]/page.tsx` | New. Thread, reply composer, mark read, resolve/reopen, client record. |
| `src/app/api/admin/conversation/route.ts` | New. Audited read/resolve/reopen. |
| `src/components/admin/ConversationControls.tsx` | New. |
| `src/components/admin/AdminIcon.tsx`, `navItems.ts`, `AdminNav.tsx` | Extended (not replaced) with Conversations. |
| `src/lib/admin/overview.ts` | Extended `getNavCounts` with the conversations unread count. |

**Tests**
| File | Change |
|---|---|
| `src/lib/workspace/conversation.integration.test.ts` | New. 13 integration tests. |
| `src/lib/workspace/sync.integration.test.ts` | Modified. Assertions scoped to the fixture so the shared test DB cannot break them. |

---

## 4. Database migration

`0012_client_conversations.sql` is additive:

- `client_replies.sender_type` (`studio` default; existing rows are studio),
  `client_replies.read_at`, `subject` made nullable, `channel` check extended
  with `portal`.
- `client_conversations` with a composite FK to `submissions(client_id, id)`.
- Two indexes for unread and thread order.
- A backfill: one conversation per submission that already has a published
  reply, so Mission 002 conversations appear in the new inbox immediately.

No table is dropped, no column renamed, no message content duplicated. Applied
to the local test database only. Production was not touched.

---

## 5. Ownership model

```
workspace_clients 1───* submissions 1───1 client_conversations
                                 │
                                 └──* client_replies (sender_type: studio | client)
```

- A request has at most one conversation.
- A message belongs to exactly one request and one client.
- `client_id` is denormalised on both tables and enforced by the composite FK.
- The client sees only rows where `client_id = currentClient().id`.
- The studio sees all conversations, gated by the studio session.

---

## 6. Security verification

| Control | Where |
|---|---|
| Client session | `currentClient()`; a message route without a session returns 401. |
| Same-origin | `sameOrigin()` on the message route returns 403 cross-origin. |
| Server-derived identity | `clientId` and `author` come from the session, never the body. |
| Cross-client isolation | The composite FK rejects a foreign `(client_id, submission_id)`; reads filter by `client_id`. |
| Staff permissions | `/api/admin/conversation` and the admin pages use `readSessionFromRequest`. |
| Audit | Every resolve/reopen/read is written to `ops_audit_log`. |
| Length limits | 2–4000 characters, body capped at 16 KB. |
| Rate limiting | `limited(request, "workspace-message")` on every send. |
| Safe rendering | Messages are rendered as text; no HTML is injected anywhere. |
| Idempotency | The message id is the primary key; a replay stores one row. |
| Cache / indexing | The workspace layout keeps `noindex`, `no-store`, `no-referrer`. |
| Notification loop | A staff reply does not email staff; a client message does not email the client. |
| Body secrecy | The staff notification contains no message body, only a desk link. |

---

## 7. Verification

### 7.1 Automated

| Suite | Result |
|---|---|
| `tsc --noEmit` | clean |
| `eslint src` | clean |
| `vitest run` with integration (local Postgres) | **387 passed / 387** |
| `next build` | passes; `/workspace`, `/workspace/requests`, `/workspace/requests/[id]`, `/workspace/account`, `/admin/conversations`, `/admin/conversations/[id]`, `/api/workspace/message` present |

New integration coverage maps to the required journeys:

1. Client sends first message → stored, conversation created.
2. Staff receives/reads → `markStaffRead`, unread cleared, `awaiting` flips.
3. Staff replies → `publishReply`, client unread increments.
4. Client sees the reply → `listConversation`, `readAt` null until read.
5. Client returns after signing out → history is stateless and intact.
6. Another customer cannot access → `listConversation(otherClient)` is empty.
7. Duplicate submission → same id stores one message.
8. Failed notification → message and `delivery: failed` remain.
9. Concurrent messages → deterministic `created_at, id` order.
10. Resolved reopens → a new client message sets `open`.
11. Mission 002 replies remain visible → `publishReply` rows are studio messages.
12. Cross-client FK rejection → throws, stores nothing.
13. Unread counts → client and staff counts accurate.
14. (Session expiry is enforced by `currentClient()` returning null → 401.)

### 7.2 Browser (real Chromium, real app, real local Postgres)

Driven end-to-end with Playwright against the running app. Results:

| Journey | Result |
|---|---|
| Client sends a message from the composer | HTTP 200, message appears in the thread |
| Duplicate submission with the same message id | one message stored (`duplicate: true` on replay) |
| Staff opens the conversation and replies | reply stored and visible in the desk thread |
| Client returns and sees the staff reply | reply visible, marked `New` |
| Staff resolves, then the client writes again | HTTP 200; the conversation reopens |
| Client composer is used at 390 / 768 / 1440 | screenshots captured |

Screenshots in `docs/screenshots/mission-004/`:

- `client-overview-1440|768|390.png` — overview with unread badges.
- `client-detail-1440|768|390.png` — the conversation and composer.
- `client-detail-after-send-1440.png` — a sent client message.
- `client-detail-after-reply-1440.png` — the staff reply visible to the client.
- `staff-inbox-1440|768|390.png` — the focused conversation inbox.
- `staff-detail-1440|390.png` — the desk thread with reply composer and controls.

**Not verified:** WebKit (not installed in the local Playwright cache), Safari,
Firefox, real touch devices and screen readers.

---

## 8. Kept boundary

- bpulse owns the client conversation. Kept is not written to.
- Kept's `client_messages` and `reply_drafts` remain the internal thread.
- A future explicit, authorized projection could publish selected *studio*
  messages into Kept's `client_messages` for the internal timeline, with the
  client's consent and a human action. It is **not** implemented here, and no
  message is copied automatically.
- No shared database, no client JWT in Kept, no broad cross-product access.

---

## 9. Release sequence

1. Apply `drizzle/0012_client_conversations.sql` with `node scripts/db-migrate.mjs`
   (additive; safe while running; backfills existing conversations).
2. Deploy bpulse. The new routes and pages are inert until a message exists.
3. Confirm the client composer returns 200 and the staff inbox shows the new
   conversation.
4. Set the staff notification destination (`FOUNDER_EMAIL`, already used) if it
   should differ from the default.

Rollback: redeploy the previous commit. The new columns default safely for old
code; `client_conversations` is unused by old code. No data loss. To remove:
`DROP TABLE client_conversations;` and drop the added columns/indexes.

---

## 10. Remaining blockers and honest limits

- **Transactional email** is still blocked on Resend verifying
  `notify.bpulse.dev`. A stored message is never lost; the notification is
  recorded as `failed` and the admin offers Retry. This is exactly the
  publish-before-send guarantee.
- **Kept production** still needs the Mission 002 deploy for the projection; the
  conversation itself does not depend on Kept.
- **WebKit** was not run (only Chromium is installed in the local Playwright
  cache). Recorded as unverified, not passing.
- **Production** was not migrated, deployed or configured.

---

## 11. Deliberately not built

Document uploads, AI assistants, subscriptions, approvals and product education
are untouched. There is no second CRM and no duplicate lead pipeline.
