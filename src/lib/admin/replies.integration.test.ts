import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientReplies, submissions, workspaceClients } from "@/lib/db/schema";
import { publishReply, setReplyDelivery } from "@/lib/admin/replies";
import { listClientReplies } from "@/lib/workspace/replies";

/**
 * Runs against a real database with migration 0009 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);

const TAG = "m2-reply-test";

describe.skipIf(!enabled)("Mission 002 — published client replies", { timeout: 60_000 }, () => {
  let clientA: string;
  let clientB: string;
  let submissionA: string;
  let submissionB: string;

  beforeAll(async () => {
    const db = getDb();
    const [a] = await db.insert(workspaceClients).values({ email: `${TAG}-a@example.com` }).returning({ id: workspaceClients.id });
    const [b] = await db.insert(workspaceClients).values({ email: `${TAG}-b@example.com` }).returning({ id: workspaceClients.id });
    clientA = a.id;
    clientB = b.id;
    const [sa] = await db.insert(submissions).values({
      type: "project-enquiry", email: `${TAG}-a@example.com`, requestId: `${TAG}-a`, clientId: clientA,
      payload: { message: "hello" },
    }).returning({ id: submissions.id });
    const [sb] = await db.insert(submissions).values({
      type: "project-enquiry", email: `${TAG}-b@example.com`, requestId: `${TAG}-b`, clientId: clientB,
      payload: { message: "hello" },
    }).returning({ id: submissions.id });
    submissionA = sa.id;
    submissionB = sb.id;
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientReplies).where(inArray(clientReplies.clientId, [clientA, clientB]));
    await db.delete(submissions).where(inArray(submissions.id, [submissionA, submissionB]));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, [clientA, clientB]));
  });

  it("publishes before any email and is immediately readable", async () => {
    const published = await publishReply({
      submissionId: submissionA, clientId: clientA, author: "studio@example.com",
      subject: "We are on it", body: "A real reply body.",
    });
    expect(published?.state).toBe("created");
    expect(published?.reply.delivery).toBe("pending");

    // No email has been attempted, yet the client can already read it.
    const visible = await listClientReplies(clientA);
    expect(visible.map((row) => row.id)).toContain(published!.reply.id);
  });

  it("keeps the reply when delivery fails", async () => {
    const published = await publishReply({
      submissionId: submissionA, clientId: clientA, author: "studio@example.com",
      subject: "Delivery will fail", body: "Still visible to the client.",
    });
    const id = published!.reply.id;
    expect(await setReplyDelivery(id, "failed")).toBe(true);
    const visible = await listClientReplies(clientA);
    expect(visible.find((row) => row.id === id)?.body).toBe("Still visible to the client.");
  });

  it("never shows one client another client's replies", async () => {
    const published = await publishReply({
      submissionId: submissionB, clientId: clientB, author: "studio@example.com",
      subject: "Private", body: "Only client B.",
    });
    const forA = await listClientReplies(clientA);
    const forB = await listClientReplies(clientB);
    expect(forA.map((row) => row.id)).not.toContain(published!.reply.id);
    expect(forB.map((row) => row.id)).toContain(published!.reply.id);
  });

  it("is idempotent on the caller's key", async () => {
    const id = crypto.randomUUID();
    const first = await publishReply({
      id, submissionId: submissionA, clientId: clientA, author: "studio@example.com",
      subject: "Once", body: "Published once.",
    });
    const second = await publishReply({
      id, submissionId: submissionA, clientId: clientA, author: "studio@example.com",
      subject: "Once", body: "Published once.",
    });
    expect(first?.state).toBe("created");
    expect(second?.state).toBe("existing");
    expect(second?.reply.body).toBe("Published once.");
  });

  it("refuses a reply whose submission belongs to another client", async () => {
    await expect(publishReply({
      submissionId: submissionB, clientId: clientA, author: "studio@example.com",
      subject: "Cross", body: "Should not be stored.",
    })).rejects.toThrow();
    const rows = await getDb().select().from(clientReplies).where(eq(clientReplies.subject, "Cross"));
    expect(rows).toHaveLength(0);
  });
});
