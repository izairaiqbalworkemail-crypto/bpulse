# P003 authorization and integration report

Scope is the local release candidate `0238cd39324c75ba9c011811ea6dd0a1a5ed7b63`. All identities, provider events, customer rows and files are synthetic. See the [release record](P003.md) and [staging procedure](P003-STAGING.md) for the hosted gates.

## Authority and disclosure

| Boundary | Check and limitation |
| --- | --- |
| Studio | The allowlist permits sign-in. A verified identity and active organization grant determine authority. Founder handles aggregate overview and Kept reconciliation. A project lead cannot issue invitations. Admin and founder can view and revoke live pending invitations for their granted organization. The current UI lists the latest 100. |
| Invitations | Cancellation conditionally updates a pending unexpired row and records an audit event in one transaction. The acceptance test checks the canceled credential cannot grant membership. Removing access after acceptance is a separate operation. |
| Projects and threads | Thread access checks current participation even for staff. Customer reads require an active membership and published, unrevoked project assignment where applicable. The message history query combines those checks. A request stores outcome, criteria and a reply reference in its original conversation. Tests cover source scope and operation retries. |
| Database | The existing RLS policies remain in place. The app-role check rejects bypass. The notification query computes actor-scoped membership and readable projects with tenant, visibility and revocation predicates. Only per-connection SQL statements are cached in the direct-connection trial. Authorization results are never cached. |
| Events | Message wakeups are addressed to individual conversation participants. Delivery and replay check the current session and resource scope. Load probes verify tenant and allowed thread IDs on message events and thread IDs on history rows. No equivalent full-payload oracle ran on every dashboard field. |
| Documents | The worker checks the SHA-256 digest against uploaded bytes. Storage and scanner failures record a failed verdict and return an error for retry. Publication requires a clean version. The local checks include anonymous listing denial, cross-tenant access, withdrawal and malware quarantine. Approved bucket policy, object URL tests, encryption, retention and scanner operations remain external checks. |
| Deployment | Staging requires HTTPS, secure cookies, private storage configuration, a scanner address and Resend settings. Presence checks cannot demonstrate provider reachability or bucket privacy. The staging manifest gives the migrator separate credentials. Inspect the runtime role, ingress logging, TLS, secret handling and backup grants on the actual host. |

## Email and workers

Notification retries use a stable key per notification and deterministic tag order. The adapter test compares consecutive request bodies. This protection has a finite window under [Resend’s idempotency rules](https://resend.com/docs/dashboard/emails/idempotency-keys). Before manually replaying uncertain older deliveries, reconcile the provider's records.

The webhook handler verifies the signed body and timestamp. Receipt insertion and ledger application share a transaction. An early receipt can be reconciled when the provider ID becomes known. Duplicate receipts and late lower-priority states cannot undo a final transition. The handler recognizes [Resend delivery events](https://resend.com/docs/webhooks/event-types), including delayed delivery. Local checks cover transient failures, stale work, dead letters, preference persistence and hiding in-app notices while retaining history. Worker completion checks lease identity and attempt number. Shutdown waits for active handlers.

The local mail catcher provides links for the journey. It cannot establish provider acceptance, webhook routing, spam placement or inbox arrival. Actual Resend email evidence is **absent**. Keep this gate open until the authorized sender, inboxes and endpoint have been exercised with preferences both enabled and disabled.

## Kept and Relay

Kept binding creation is configuration dependent. Reconciliation selects a verified email matching the enquiry, an active customer and a readable project in the same organization. The worker schedules reconciliation and the founder endpoint supports manual reconciliation. A loopback HTTP test checks signed requests, last good data during outage, recovery and exclusion of a revoked subject. No approved Kept host or credentials were available to verify the partner pairing or its handling of imported legacy references.

Relay stays disabled in staging and production even when development contract fields are set. No Relay host was contacted. Keep the gate closed until the production contract is approved.
