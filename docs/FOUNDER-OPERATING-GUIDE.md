# Running a client project at Breakthrough Pulse

## Release status · 29 December 2026

The owner approved the Mission 010 release with the outstanding operational checks below. The [Mission 010 report](MISSION-010.md) records the pre-release baseline. Confirm the live deployment and the 22-entry migration ledger before relying on the new Inbox. Complete the following checks before wider onboarding.

1. Confirm the intended staff address in the production allowlist with the project owner. Check the mail ledger and Resend event history before requesting another link. HTTP 202 alone confirms neither eligibility nor delivery. Verify Studio opens and reject reuse.
2. In Resend, configure the production HTTPS endpoint /api/webhooks/resend with its matching signing secret in the deployment environment. Correlate an approved delivery by provider message ID, verify the delivered timestamp and recheck [service status](https://www.bpulse.dev/api/status). Keep secrets and link URLs out of support records.
3. Keep unscanned files quarantined. Verify current scanner definitions, clean and blocked samples and fail-closed behavior during outages. Obtain owner evidence of historical GitHub token revocation.
4. With Kept access, reconcile an authorized test enquiry by external ID. Check a scheduled run, its timestamp, retry queue and dead letters. Investigate failures before replaying work.
5. Run the hosted journey on desktop and phone, including another account denied access after revocation. Record sanitized outcomes. Securely escrow the encrypted backup and its recovery key separately. The database dump excludes storage objects.
6. Verify the new Inbox redirects or shows sign-in for anonymous visitors, then check the signed-in experience with an authorized account. On failure restore the previous app version, preserve data and investigate.

After rollout, open **Today** to review changes and upcoming milestones. Use **Inbox → Needs action** for reviews and **Saved** to revisit messages. On a failed send choose retry once and check the thread before composing again. An acknowledgment carries no approval authority.

## Get into the right account

- **Staff** open [Studio sign-in](https://www.bpulse.dev/admin/login), enter an allowlisted work address and choose **Send sign in link**. Open the newest message within ten minutes. Choose **Verify and open studio**. Staff sessions last 30 minutes. Request a fresh link after a deployment or if the previous one expired.
- **Customers** open [Workspace](https://www.bpulse.dev/workspace) with the exact address used for the enquiry. Choose **Email me a link**, open “Open your Breakthrough Pulse workspace” within 15 minutes and choose **Verify and open workspace**. The link works once. The session lasts seven days unless revoked or signed out.
- If mail is missing, check spam and the address. For staff, verify the production allowlist. For customers, check the original enquiry and project access. The confirmation screen protects account privacy and cannot confirm delivery. Never ask anyone to forward a sign-in link.

## Start a project and connect Kept

1. Find the original enquiry in the studio inbox. Confirm the organization, customer address and intended project. A submitted enquiry creates the workspace identity. Use that same enquiry throughout.
2. Open [Synchronization](https://www.bpulse.dev/admin/sync) and choose **Reconcile now**. In [Kept](https://kept.bpulse.dev), open the matching organization's client and project. Open the project's **Client** page, match the enquiry reference and date, choose **Attach** and confirm **Attached**. Stop on a different client or an unexpected existing attachment. Only a representative approved in Kept should appear to the customer.
3. In [Clients](https://www.bpulse.dev/admin/clients), under **Start a project**, select **From an enquiry**. Enter the organization, project name, stage, Kept project ID in **Kept project reference (internal)** and a short client-facing summary. Choose **Create project**. The enquiry customer becomes the owner. The reference field alone cannot attach an enquiry in Kept.
4. Run **Reconcile now** again. Check the project, owner and representative. If starting without an enquiry, create the project from scratch and grant access explicitly under **People**. Do not create another project to resolve a sync failure.

![Start a project from an enquiry](screenshots/mission-007/admin-clients-1440.png)

## Assign people

Open **Projects → project → People**. Check **People with access**. Use **Invite a stakeholder** with the exact email and minimum role, then **Invite**. Use **Remove** when access ends. Previously downloaded copies remain with the recipient.

Under **Engineers**, select an engineer and enter the project role and responsibility. Review the whole list before choosing **Save engineers**. This is the client-visible team. Studio access and Kept representative approval are managed separately.

![Access list and engineer assignments](screenshots/mission-007/admin-project-people-1440.png)

## Plan and report progress

**Milestones** — Choose **Add a milestone**, enter the title, owner, status and target date in the displayed project time zone, then **Add milestone**. Saved edits appear on the roadmap. If a date slips, choose **Edit**, update the target, explain why it changed and expand **Delay and recovery**. Give the client a reason, a recovery plan and a revised date only when known. Choose **Save milestone**.

![Project milestones and edit controls](screenshots/mission-007/admin-project-milestones-1440.png)

**Updates** — Open **Write an update**. Record what changed today, who worked on it, what the client can test and what comes next. Link a milestone or cleared screenshot when helpful. Choose **Save draft**, reopen the entry, check the preview for sensitive information and choose **Publish**. Confirm it appears in the customer journal.

![Journal and update authoring](screenshots/mission-007/admin-project-updates-1440.png)

## Share files, demonstrate work and accept feedback

1. In **Documents**, select a file and category, then **Upload**. Stay within 4 MiB on Vercel. Use PNG, JPEG or WebP for screenshots. Check the project, contents and version before choosing **Clear for client**. A failed or unavailable scanner leaves files quarantined. Keep them private and escalate the scanner issue. Upload the same name and category for a new version. **Revoke** withdraws access to that file.
2. Open **Deliverables**, add a title, summary and optional milestone, then **Create deliverable**. Open **Submit a new version**. Explain the change, supply specific review steps and choose a cleared screenshot. Open the approved HTTPS demonstration yourself with client-level access. Remove tokens and internal URLs. Add the verified URL and choose **Submit for review**.
3. The client can choose **Open latest build** and **View full size**. Escape closes the viewer. Under **Review delivery**, they can request changes or approve the displayed version.
4. On a change request, read the feedback against its original version. Publish a new version of the same deliverable and describe the fix. Check the version number and approval record before handover. Earlier feedback remains under **Compare versions**.

![Upload and review project documents](screenshots/mission-007/admin-project-documents-1440.png)

![Deliverable history and new version control](screenshots/mission-007/admin-project-deliverables-1440.png)

![Customer approval of the revised booking calendar](screenshots/mission-007/journey/approved-version.png)

## Reply, document decisions and finish handover

- **Conversations** — Open the matching request and read the full thread. Choose **Reply** or **Reply again**, verify the recipient and choose **Publish reply**. The client can read a published reply even if its email fails.
- **Decisions** — Record the agreed outcome, date, reason and implications. Select publication and **Save decision** when client-ready.
- **Handbook** — Add a title, unique slug and reusable instructions. Choose **Publish** and **Save article**. Never paste passwords, keys or private invitation URLs.
- **Handover** — For each applicable area, choose **Add item** with a label, responsible party, status and instructions. Transfer ownership through the actual service. Ask the recipient to verify access before marking **Transferred**. Use **Not applicable** only when appropriate. Confirm the transferred count matches applicable items, resolve outstanding issues and check the published handbook and latest approvals.

![Handover items and transfer status](screenshots/mission-007/admin-project-handover-1440.png)

## Recover a failed message or sync

| Symptom | Action |
| --- | --- |
| A published reply shows failed email | Check the recipient and Resend event. Resolve the cause, then choose **Retry email** on that reply once. The retry sends the saved text. Check delivery before attempting again. |
| A sign-in or notification is missing | Check [service status](https://www.bpulse.dev/api/status), Resend activity and the client's notification preferences. Request a new link for sign-in. For a project notification, verify the workspace entry and contact the client through the existing thread if needed. Avoid duplicating a delivery or approval. |
| A request is missing in Kept | On **Synchronization**, check queued and failed counts and the latest reason. Verify the matching organization, client and attachment. For rejection, have the operator verify the integration credentials. For an outage, wait for service recovery. Then choose **Retry failed** and **Reconcile now**. |
| The queue stays stuck | Check the scheduled sync at 06:00 UTC in Vercel, its authorization and the Kept endpoint. Record the time, short reference and error category. Escalate without sharing message bodies, file URLs or keys. Recheck the client view after recovery. |

![Synchronization queue and recovery controls](screenshots/mission-007/admin-sync-1440.png)
