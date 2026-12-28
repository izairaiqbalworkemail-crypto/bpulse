# ADR-0004 · Transactional outbox, then a durable job

**Status:** accepted

## Context

A published message must be readable in the portal immediately, and eligible
notifications must be emailed. Email can be slow or down. The specification
requires that an email failure never lose a message, that a retry never
duplicate one, and that provider acceptance is never reported as delivery.

## Decision

Two tables and one worker:

1. `messages` and `outbox_events` are written in the **same transaction**. The
   API returns after commit, without waiting for email.
2. `bp_relay_outbox` moves unrelayed events into `platform_jobs`, guarded by a
   transaction-scoped advisory lock. It is `SECURITY DEFINER` because the
   application role may insert into the outbox but not update it.
3. The worker claims jobs with `FOR UPDATE SKIP LOCKED`, runs them, and on
   failure reschedules with bounded exponential backoff and jitter. After
   `max_attempts` the job is `dead`, not lost.

Delivery is a separate table with the provider's vocabulary: `queued`,
`accepted`, `delivered`, `delayed`, `bounced`, `complained`, `failed`,
`suppressed`. `accepted` is never shown as delivered.

## Consequences

- A provider outage leaves the message readable and the job retryable. A test
  asserts exactly this.
- At-least-once delivery is possible; duplicates are prevented by a unique
  index on `email_deliveries.notification_id`, so a retried job updates the same
  row.
- The outbox carries identifiers, not personal data. The worker resolves the
  recipient address under staff context at send time, which also means a
  revoked participant is never emailed.
- Two tables instead of one because "must be emailed" and "is being emailed"
  have different retry semantics.
