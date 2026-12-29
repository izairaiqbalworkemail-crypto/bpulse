# Security notes

What is enforced, what is mitigated, and what is still open. Nothing here is a
certification.

## Enforced in code and verified by tests

| Control | Where | Test |
| --- | --- | --- |
| Tenant isolation at the database | RLS policies, `bp_tenant_id()` | `TestRLSIsolatesTenants` |
| Cross-tenant write rejection | RLS `WITH CHECK` | `TestCrossTenantUpdateIsRejected` |
| Application role cannot bypass RLS | role attributes | `TestAppRoleCannotBypassRLS` |
| Auth escape hatch cannot read tenant data | `bp_auth_mode()` | `TestRLSAuthModeCannotReadTenantData` |
| A credential is spent once | conditional `UPDATE` + `RowsAffected` | `TestIdentitySignInIsSingleUse` |
| A GET cannot redeem a token | no GET route exists | `TestFullSignInAndWorkspaceFlow` |
| Unknown address is not disclosed | identical response, no mail | `TestIdentityDoesNotRevealAccountExistence` |
| Tampered session rejected | HMAC verification | `TestIdentityRejectsTamperedSession` |
| Staff require an allowlist | `STAFF_ALLOWLIST` | `TestStaffRequireAllowlist` |
| Non-participant cannot read a thread | `authorize` + RLS | `TestNonParticipantCannotReadConversation` |
| Revoked project access blocks reads | `authorize` | `TestRevokedProjectAccessBlocksRead` |
| A retry is not a duplicate | unique `(author_id, operation_id)` | `TestSendIsIdempotentByOperationID` |
| A mail outage does not lose a message | outbox + retry | `TestEmailOutageDoesNotLoseTheMessage` |
| A stale draft cannot overwrite | expected revision | `TestDraftRevisionConflict` |
| Cross-site writes rejected | `Origin` / `Sec-Fetch-Site` | `TestCrossSiteMutationIsRejected` |
| Webhook signature and replay window | Svix HMAC + 5-minute window | `TestWebhook*` |
| Webhook fails closed without a secret | explicit guard | `TestWebhookFailsClosedWithoutSecret` |

## Transport and cookies

- Session cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`.
- No CSRF token; same-origin check plus `SameSite` is the mechanism.
- `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`, `Cross-Origin-Resource-Policy` on every response.
- Authenticated responses carry `Cache-Control: no-store`.
- Request bodies are capped at 1 MiB and decoded with unknown fields rejected.

## Secrets

- `SESSION_SECRET` must be at least 32 bytes; the process refuses to start
  otherwise.
- Token digests are stored, never tokens.
- `DEV_INSECURE_MAGIC_LINK` is refused in production.
- The Resend key is read from the environment and never logged.

## Known limits

- **Rate limiting is in-process.** It does not coordinate across replicas.
  Documented in `platform.Limiter`. Move to a shared store before running more
  than one API instance.
- **Staff and infrastructure bypass tenant filtering.** That is by design and
  bounded by the service layer, but it is a real grant. A bug in staff code can
  read across tenants; RLS will not stop it.
- **`SECURITY DEFINER` functions** (`bp_insert_enquiry`, `bp_accept_invitation`,
  `bp_relay_outbox`) run as the owner. They are narrow and take no dynamic SQL,
  but they are the sharpest tools in the schema and should be reviewed on every
  change.
- **Malware scanning is implemented, and production fails closed.** A download
  requires a `clean` verdict. Development without `CLAMD_ADDR` uses the EICAR
  check only. That check is not production malware scanning. Production refuses
  to start without `CLAMD_ADDR`.
- **OpenTelemetry hooks exist.** Traces export only when
  `OTEL_TRACES_EXPORTER=stdout`. No collector is configured on this machine.

## Not yet done

- Penetration testing.
- Dependency vulnerability scanning in CI.
- Secret scanning in CI.
- A formal threat model review with a second reviewer.
