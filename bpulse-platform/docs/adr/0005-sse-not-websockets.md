# ADR-0005 · Server-sent events over WebSockets

**Status:** accepted

## Context

The specification requires real-time incoming activity with reconnection, event
cursors and deduplication, and says to use WebSockets only if a demonstrated
interaction genuinely needs bidirectional persistent transport.

## Decision

`GET /api/v1/events?conversation=<id>` streams server-sent events. Mutations
stay on authorised REST endpoints. The server emits a hint carrying identifiers
only; the client re-fetches authorised content.

Delivery uses PostgreSQL `LISTEN/NOTIFY` on a dedicated connection. Because
`NOTIFY` fires on commit, a rolled-back message is never announced.

## Consequences

- One-directional is enough: clients never need to push over the stream, so the
  extra complexity of WebSockets buys nothing.
- SSE reconnects automatically and works through proxies that buffer or drop
  WebSocket upgrades. The proxy is configured with `proxy_buffering off`.
- The event is a **hint**, not the source of truth. A lost notification costs a
  poll, never a message. The client reconciles on reconnect.
- Authorization happens at subscribe time. A participant revoked mid-connection
  must reconnect to be refused; connections are short-lived and re-authorized
  on every reconnect, and every re-fetch is authorized independently.
- The channel name is shared, but a subscriber only receives events for the one
  organisation and conversation it was authorized for, and the payload contains
  no message body.
