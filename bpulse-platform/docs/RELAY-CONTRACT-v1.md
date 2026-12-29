# Relay integration contract v1

Status: defined locally, not agreed for production.

The production Relay HTTP contract does not exist yet. This document is the
minimal version the platform will accept. Production communication stays
disabled until that agreement exists and credentials are issued.

## Rules

- Relay may submit a qualified enquiry. The platform writes a durable intake
  record through the existing enquiry path.
- Relay receives no private customer message, document, session, or unrelated
  project.
- This contract does not change Relay outreach, application, or human-approval
  policy.
- The adapter stays disabled when `RELAY_CONTRACT_VERSION` is not `1`, when
  credentials are absent, or when the origin is not loopback and
  `RELAY_PRODUCTION_AGREED` is not `true`.
- No paid AI request is made.

## Authentication

HMAC-SHA256 over method, path, key, timestamp and body. Headers:
`x-integration`, `x-timestamp`, `x-signature`. Clock skew is five minutes.

## `POST /api/v1/integrations/relay/v1/enquiries`

Request:

```json
{
  "event_id": "relay-event-id",
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "company": "Example",
  "message": "We need a customer workspace for the launch.",
  "campaign": "spring",
  "landing_path": "/work",
  "referrer_host": "relay.example"
}
```

`event_id` is the stable external identifier. A repeated `event_id` returns
the original enquiry reference and does not create a second intake record.

The platform stores the enquiry. It does not grant Relay a session and does
not return message history.

## Attribution lookup

The existing loopback adapter may label a public campaign. It still refuses
a non-loopback origin until this contract is agreed for production.
