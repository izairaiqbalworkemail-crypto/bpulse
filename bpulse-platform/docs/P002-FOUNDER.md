# Founder operating guide

Use this guide for an approved test workspace. The legacy application remains the customer system of record. In Studio, check the organization selector before opening a project or invitation. Switching organizations clears open project forms. Save changes first.

## Bring a customer into a room

1. A visitor can open `/enquire` and submit an enquiry without opening an account. If they choose a workspace, they verify their email. The brief can be saved over several visits. Ask the customer to share it when ready. A saved private draft is unavailable for assessment.
2. Review shared briefs in Studio Operations as a founder. Record the actual assessment state. For an existing relationship, use **Clients → Add contact**. A contact alone grants no access.
3. As administrator or founder choose **Invite**, check the address and send the single-use link. The recipient explicitly accepts and verifies. Never forward the link to another stakeholder.
4. Choose **Projects → New project** in the correct organization. Enter a customer-facing objective, choose the actual stage and link the enquiry where applicable. Assign the accepted customer via **Add member → Stakeholder**. Repeat for each person. Administrators can invite a new member from the same form. A pending invite grants no project access.
5. Assign engineers separately. A project assignment and an internal Studio grant serve different purposes. An operator can issue a Studio grant to a verified staff identity using the audited command in [Access and operation](P002.md#access-and-operation). Use the narrowest role needed. Keep a separate founder account for platform operations.

## Publish progress and obtain a decision

- Choose **Add milestone**. Record the objective, owner, acceptance criteria, real dependencies, target and commitment status. Use **Revise** when dates move. Explain delays and the recovery plan. Percentages reflect recorded milestones.
- Choose **Publish update**. Lead with what changed and how the customer can test it. Add the reason, limitations and next commitment. Check the visibility box carefully. Keep internal notes private. Check Activity and Today under a customer identity.
- Upload project evidence in the Documents panel. Wait for a clean result on that version, then choose **Publish**. If scanning stops, keep the file quarantined, check the scanner and queue, and retry through the supported recovery process. Never clear a scan manually. Withdraw material when access must end.
- Choose **New deliverable** and provide release notes, testing instructions and a published screenshot or evidence version. Only use a demonstration URL whose host independently authenticates the intended viewers. Never paste bearer links, credentials or keys.
- Ask the customer to open **Review now**. They can identify a screenshot location and request changes. Respond with **Submit new version**. The customer compares versions before approving the named version. A stale review requires reloading and checking the latest submission.
- From a Studio project thread choose **Propose decision** or record a proposal inside the project. Select a stakeholder owner, explain the problem, alternatives and impact, and connect supporting records. Write the proposal for the whole project. Original thread text remains limited to participants. Start discussion and wait for the designated owner to accept. Record implementation and verification separately.

## Finish and support the work

1. In **Knowledge**, create a project article. Write the business explanation first, add technical detail as needed, link a decision or delivery and set a review date. Save drafts privately. Inspect the client view and revision history, then publish. Withdraw outdated work. Customers can download a readable copy while access remains valid.
2. Complete the handover checklist using actual transferred items. Keep secrets in the approved credential manager. The customer confirms receipt in Overview. A completed item alone cannot confirm receipt.
3. Use Inbox for project discussion, replies, personal saves, search and drafts. For a draft conflict, retain the unsent text and reconcile the newer version before retrying. Customers can change email preferences without disabling necessary account messages. Marketing requires an explicit choice.
4. Inspect **Delivery** for review state and the email ledger. Accepted means the provider accepted a send. Delivered requires a matching delivery event. Investigate failures and suppressed mail before retrying. A founder can review integration and queue health in **Operations**. Confirm the upstream state and idempotency key before retrying a failed job.
5. To remove access, open **Projects → Team → Remove access**. Check the person and project in the dialog. Their last assignment also ends organization membership. Revoke any independent Studio grant separately. Downloaded copies cannot be recalled.

## Local proof

[Watch Studio on the left and the customer on the right](evidence/p002/local-journey.mp4). The two browsers used synthetic records. A test worker wrote mail to a local catcher. For a repeat run use two Vite origins, a Go API in development, a disposable seed with founder access, an active worker, local mail and a working ClamAV daemon. Set SEED_FILE outside the repository with owner-only permissions. The following command creates test data, uploads a screenshot and revokes the new customer's assignment.

```sh
P002_DISPOSABLE=1 CLIENT_PORT=5207 STUDIO_PORT=5208 API_PORT=8194 node scripts/p002-journey.cjs
```

Use ports matching the local stack. The script writes two private WebM files and selected frames to a new temporary directory. Keep credentials and raw test mail out of shared evidence.
