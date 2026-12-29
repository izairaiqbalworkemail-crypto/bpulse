# P003 staging runbook

This is a deployment definition for an existing authorized host. No hosted deployment has been made. The [release record](P003.md) distinguishes local evidence from open gates.

## Deployment boundary

1. Use the exact code commit in the release record and a clean checkout. Record the commit, built image digests, migration ledger and masked staging host identifier together. Keep the previous images available. Use existing approved capacity only.
2. Confirm that the staging hostname and certificate, empty PostgreSQL database, owner role, runtime role, object credentials and bucket, private scanner endpoint, sender, test inboxes and Kept tenant are isolated from production. Exclude production credentials from the host. Resolve secrets through the host's existing secret mechanism. Keep both environment files outside the checkout and restrict access to the deployment account.
3. Set `P003_MIGRATOR_FILE` to the absolute path of a file containing only the migration owner's `DATABASE_URL`. Set `P003_RUNTIME_FILE` to the path of the application file described below. Check both target database identities and the expected database owner before applying any migration. The supplied development Compose file includes trust authentication and must stay separate.
4. Validate from the platform directory with `docker compose -f compose.staging.yaml config --quiet`. Avoid printing resolved configuration. Build on the authorized host, record image digests and deploy those same builds with `docker compose -f compose.staging.yaml up -d --no-build`. Migration completion gates both API replicas and the worker. Verify both API health checks, worker heartbeat and the applied checksums before allowing testers in.
5. Use the existing HTTPS ingress to forward to loopback port 8083. Keep the original host, disable stream buffering and caching, allow long SSE connections and redact request parameters at ingress. Confirm the customer shell at `/`, Studio at `/studio/`, static assets, `/readyz` and `/api/v1/events`. Check routing again after replica replacement. Reload the nginx upstream if container addresses change.

## Runtime settings

| Settings | Required scope |
| --- | --- |
| DATABASE_URL | Dedicated staging database as bpulse_app with verified TLS, no owner, superuser or BYPASSRLS privileges |
| SESSION_SECRET, BASE_URL, STAFF_ALLOWLIST | Independent high-entropy secret at least 32 bytes, HTTPS origin, exact approved Studio test identities |
| RESEND_API_KEY, RESEND_FROM, RESEND_WEBHOOK_SECRET | Restricted sender and signed staging endpoint `/api/v1/webhooks/resend` |
| S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY, S3_PATH_STYLE | Private staging bucket with separate least-privilege keys. Use HTTPS for custom endpoints |
| CLAMD_ADDR | Private scanner host and port reachable from the worker |
| KEPT_ORIGIN, KEPT_INTEGRATION_KEY, KEPT_INTEGRATION_SECRET | All three for authorized pairing. Otherwise omit all three and keep the certification gate open |
| DB_DIRECT_STATEMENT_CACHE | Leave unset unless direct PostgreSQL or a compatible pool has been verified. Local performance results used 1 |

Staging enforces secure cookies, disables development links and rejects partial provider configuration. Leave all Relay credentials unset. The runtime refuses to activate Relay in staging and production. No additional product services are required.

## Evidence to collect before sign-off

- Use separate approved founder, admin, assigned engineer and customer identities with reviewed organization grants. Include a second tenant and an unassigned observer. Verify invitation acceptance, pending cancellation, authenticated project work, assigned access, evidence, exact-version decisions, handover, downloads and revocation. Keep live SSE and HTTP on opposite replicas. Replace one replica, reconnect with a cursor and confirm revoked data remains inaccessible. Redact any credentials before sharing recordings.
- Send to authorized inboxes only. Match the notification, provider acceptance ID, signed event ID and independently observed mailbox receipt. Retain redacted timestamps, delivery state and mailbox placement. Exercise duplicate and out-of-order receipts, temporary failure, suppression, preferences and a worker restart with queued work. Check no duplicate sends, leaked information or unaccounted jobs. Provider acceptance and webhooks alone cannot establish inbox placement.
- Repeat the mixed workload with approved staging fixtures, separate tenants, observed provider limits, sustained sampling and a drain check. The local load generator creates its own sessions and is deliberately limited to a disposable loopback database. Never point it at a shared database.
- Repeat the storage test with the approved private service. Require denied anonymous object reads and listing, digest agreement, quarantined unscanned and infected versions, failed scan recovery, withdrawal and revoked membership. Inspect bucket access rules and logs. Verify Kept projection updates, revoked access, stale status on outage and recovery against the authorized partner.
- Rehearse the authorized snapshot and objects in isolation. Freeze writers and jobs, inventory the final write boundary, capture the final database and matching object versions, measure the interruption, restore to another target and reconcile by tenant and version. Test reverse mapping of every accepted post-cutover change before any fallback to the legacy system. If any changes are unmapped, remain frozen and preserve both sources for reconciliation. Re-enable integrations only after suppressing duplicate side effects.
- A hosted evidence review and explicit approval are required before any production cutover.
