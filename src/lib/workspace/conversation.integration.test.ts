import {changeMark,messageMatches,threadDrafts,writeDraft} from "./mailbox";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientConversations,
  clientReplies,
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import {
  appendClientMessage,
  clientConversationStatus,
  clientUnreadBySubmission,
  clientUnreadTotal,
  listConversation,
  markConversationReadByClient,
  setMessageDelivery,
} from "@/lib/workspace/conversation";
import {
  getStaffConversation,
  listStaffConversations,
  markStaffRead,
  setConversationStatus,
  staffUnreadTotal,
} from "@/lib/admin/conversation";
import { publishReply } from "@/lib/admin/replies";

/**
 * Runs against a real database with migration 0012 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const TAG = "m4-conv-test";

const id = () => crypto.randomUUID();

describe.skipIf(!enabled)("Mission 004 — two-way conversations", { timeout: 60_000 }, () => {
  let clientA: string;
  let clientB: string;
  let subA: string;
  let subB: string;

  beforeAll(async () => {
    const db = getDb();
    const [a] = await db.insert(workspaceClients).values({ email: `${TAG}-a@example.com`, displayName: "Client A" }).returning({ id: workspaceClients.id });
    const [b] = await db.insert(workspaceClients).values({ email: `${TAG}-b@example.com` }).returning({ id: workspaceClients.id });
    clientA = a.id;
    clientB = b.id;
    const [sa] = await db.insert(submissions).values({ type: "project-enquiry", email: `${TAG}-a@example.com`, requestId: `${TAG}-a`, clientId: clientA, payload: { message: "one" } }).returning({ id: submissions.id });
    const [sb] = await db.insert(submissions).values({ type: "contact", email: `${TAG}-b@example.com`, requestId: `${TAG}-b`, clientId: clientB, payload: { message: "two" } }).returning({ id: submissions.id });
    subA = sa.id;
    subB = sb.id;
  });

  afterAll(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientConversations).where(inArray(clientConversations.clientId, [clientA, clientB]));
    await db.delete(clientReplies).where(inArray(clientReplies.clientId, [clientA, clientB]));
    await db.delete(submissions).where(inArray(submissions.id, [subA, subB]));
    await db.delete(workspaceClients).where(inArray(workspaceClients.id, [clientA, clientB]));
  });

  beforeEach(async () => {
    if (!enabled) return;
    const db = getDb();
    await db.delete(clientConversations).where(inArray(clientConversations.clientId, [clientA, clientB]));
    await db.delete(clientReplies).where(inArray(clientReplies.clientId, [clientA, clientB]));
  });

  it("keeps search results, bookmarks and acknowledgements private", async()=>{
    const parent=id();
    await appendClientMessage({id:parent,submissionId:subA,clientId:clientA,author:"a@example.test",body:"Confidential booking question"});
    expect(await changeMark(clientB,parent,"saved",true)).toBe(false);
    expect(await changeMark(clientA,parent,"acknowledged",true)).toBe(false);
    expect(await changeMark(clientA,parent,"saved",true)).toBe(true);
    expect(await messageMatches(clientB,"booking",false)).toEqual([]);
    expect(await messageMatches(clientA,"BOOKING",true)).toHaveLength(1);
    expect(await messageMatches(clientA,"%",false)).toEqual([]);
    await publishReply({submissionId:subA,clientId:clientA,author:"staff@example.test",subject:"Answer",body:"Confirmed."});
    const studio=(await listConversation(clientA,subA)).find(m=>m.senderType==="studio")!;
    expect(await changeMark(clientB,studio.id,"acknowledged",true)).toBe(false);
    expect(await changeMark(clientA,studio.id,"acknowledged",true)).toBe(true);
    expect((await getStaffConversation(subA))?.messages.some(m=>m.acknowledged)).toBe(true);
  });

  it("rejects foreign draft and quote targets and removes a draft on send",async()=>{
    const parent=id(), draft={id:id(),text:"Can we revisit this?",replyTo:parent};
    await appendClientMessage({id:parent,submissionId:subA,clientId:clientA,author:"a@example.test",body:"Private note."});
    expect(await writeDraft(clientB,subB,draft)).toBe(false);
    expect(await writeDraft(clientB,subA,draft)).toBe(false);
    expect(await writeDraft(clientA,subA,draft)).toBe(true);
    expect(await threadDrafts(clientB,subA)).toEqual([]);
    expect(await threadDrafts(clientA,subA)).toEqual([draft]);
    const data={id:draft.id,replyTo:parent,body:draft.text,clientId:clientA,submissionId:subA,author:"a@example.test"};
    expect(await appendClientMessage({...data,clientId:clientB,submissionId:subB})).toBeNull();
    const outcomes=await Promise.all([appendClientMessage(data),appendClientMessage(data)]);
    expect(outcomes.map(r=>r?.state).sort()).toEqual(["created","existing"]);
    expect(await appendClientMessage({...data,body:"Conflicting content"})).toBeNull();
    expect(await writeDraft(clientA,subA,draft)).toBe(false);
    expect(await threadDrafts(clientA,subA)).toEqual([]);
    expect((await listConversation(clientA,subA)).some(m=>m.replyTo===parent)).toBe(true);
  });

  it("stores a client message and creates the conversation", async () => {
    const result = await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Hello, following up." });
    expect(result?.state).toBe("created");
    expect(result?.message.senderType).toBe("client");

    const messages = await listConversation(clientA, subA);
    expect(messages).toHaveLength(1);
    expect(messages[0].body).toBe("Hello, following up.");
    expect(await clientConversationStatus(clientA, subA)).toBe("open");
  });

  it("stores one message when the same id is submitted twice", async () => {
    const messageId = id();
    await appendClientMessage({ id: messageId, submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Once." });
    const second = await appendClientMessage({ id: messageId, submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Once." });
    expect(second?.state).toBe("existing");
    expect(await listConversation(clientA, subA)).toHaveLength(1);
  });

  it("rejects a message for another client's request", async () => {
    await expect(
      appendClientMessage({ id: id(), submissionId: subA, clientId: clientB, author: `${TAG}-b@example.com`, body: "Not mine." }),
    ).rejects.toThrow();
  });

  it("keeps another client's history invisible", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Private." });
    expect(await listConversation(clientB, subA)).toHaveLength(0);
  });

  it("counts unread studio messages for the client and clears them on read", async () => {
    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "We are on it", body: "First." });
    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "One more", body: "Second." });

    expect(await clientUnreadTotal(clientA)).toBe(2);
    expect((await clientUnreadBySubmission(clientA)).get(subA)).toBe(2);

    await markConversationReadByClient(clientA, subA, (await listConversation(clientA, subA)).map(m => m.id));
    expect(await clientUnreadTotal(clientA)).toBe(0);
  });

  it("shows the client the studio reply and clears it only when read", async () => {
    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "Hello", body: "A reply." });
    const before = await listConversation(clientA, subA);
    expect(before[0].senderType).toBe("studio");
    expect(before[0].readAt).toBeNull();

    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "Later", body: "Arrived after rendering." });
    await markConversationReadByClient(clientA, subA, before.map(m => m.id));
    expect(await clientUnreadTotal(clientA)).toBe(1);
    const after = await listConversation(clientA, subA);
    expect(after[0].readAt).not.toBeNull();
  });

  it("keeps history across a later visit", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "First visit." });
    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "Reply", body: "Studio reply." });
    const later = await listConversation(clientA, subA);
    expect(later.map((message) => message.body)).toEqual(["First visit.", "Studio reply."]);
  });

  it("counts unread client messages for staff and clears them on read", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Needs a reply." });
    expect(await staffUnreadTotal()).toBeGreaterThanOrEqual(1);

    const staff = await getStaffConversation(subA);
    expect(staff?.conversation.clientEmail).toBe(`${TAG}-a@example.com`);
    expect(staff?.conversation.awaiting).toBe("studio");

    const seen = (await listConversation(clientA, subA)).map(m => m.id);
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: "a@example.test", body: "Unseen" });
    await markStaffRead(subA, seen);
    expect((await listConversation(clientA, subA))[1].readAt).toBeNull();
    const after = await listConversation(clientA, subA);
    expect(after[0].readAt).not.toBeNull();
  });

  it("surfaces the conversation in the staff inbox filters", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Please advise." });
    const awaiting = await listStaffConversations("awaiting_studio");
    expect(awaiting.some((row) => row.submissionId === subA)).toBe(true);

    await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "Answered", body: "Here you go." });
    const awaitingClient = await listStaffConversations("awaiting_client");
    expect(awaitingClient.some((row) => row.submissionId === subA)).toBe(true);
  });

  it("reopens a resolved conversation when the client writes again", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "First." });
    expect(await setConversationStatus(subA, "resolved")).toBe(true);
    expect(await clientConversationStatus(clientA, subA)).toBe("resolved");

    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Actually, one more thing." });
    expect(await clientConversationStatus(clientA, subA)).toBe("open");
  });

  it("keeps a message when its notification fails", async () => {
    const result = await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Still here." });
    await setMessageDelivery(result!.message.id, "failed");
    const messages = await listConversation(clientA, subA);
    expect(messages).toHaveLength(1);
    expect(messages[0].body).toBe("Still here.");
    expect(messages[0].delivery).toBe("failed");
  });

  it("orders concurrent messages deterministically", async () => {
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "One." });
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Two." });
    await appendClientMessage({ id: id(), submissionId: subA, clientId: clientA, author: `${TAG}-a@example.com`, body: "Three." });
    const messages = await listConversation(clientA, subA);
    expect(messages.map((message) => message.body)).toEqual(["One.", "Two.", "Three."]);
  });

  it("preserves Mission 002 published replies as conversation messages", async () => {
    const published = await publishReply({ submissionId: subA, clientId: clientA, author: "studio@example.com", subject: "Legacy reply", body: "From Mission 002." });
    expect(published?.state).toBe("created");
    const messages = await listConversation(clientA, subA);
    expect(messages).toHaveLength(1);
    expect(messages[0].subject).toBe("Legacy reply");
    expect(messages[0].senderType).toBe("studio");
  });
});
