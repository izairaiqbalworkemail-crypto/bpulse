import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { submissionLead, submissions } from "@/lib/db/schema";
import { getLead, getPipeline, listLeadsDue, queryLeads, updateLead } from "@/lib/admin/lead";
import { getFunnelRatios, listInboxSubmissions, queryInbox } from "@/lib/admin/submissions";

/**
 * Runs against a real database with migration 0011 applied. Enable with
 * `RUN_INTEGRATION_TESTS=true DATABASE_URL=...`. Every fixture is removed.
 */
const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);

const TAG = "m4-lead-test";

describe.skipIf(!enabled)("Mission 004 — internal lead management", { timeout: 60_000 }, () => {
  let first: string;
  let second: string;
  let third: string;

  beforeAll(async () => {
    const db = getDb();
    const rows = await db
      .insert(submissions)
      .values([
        {
          type: "project-enquiry",
          email: `${TAG}-a@example.com`,
          requestId: `${TAG}-a`,
          payload: { message: "fixture", source: "integration" },
        },
        {
          type: "contact",
          email: `${TAG}-b@example.com`,
          requestId: `${TAG}-b`,
          payload: { message: "fixture", source: "integration" },
        },
      ])
      .returning({ id: submissions.id });
    first = rows[0].id;
    second = rows[1].id;

    // A third enquiry that nobody has opened, so it has no lead row at all.
    const [opened] = await db
      .insert(submissions)
      .values({
        type: "contact",
        email: `${TAG}-c@example.com`,
        requestId: `${TAG}-c`,
        payload: { message: "no lead row yet" },
      })
      .returning({ id: submissions.id });
    third = opened.id;
  });

  afterAll(async () => {
    if (!first) return;
    const db = getDb();
    // The lead rows cascade with the submissions.
    await db.delete(submissions).where(inArray(submissions.id, [first, second, third]));
  });

  it("creates a lead row for an enquiry", async () => {
    expect(await updateLead(first, { owner: "Aneeb" }, "test@bpulse.dev")).toBe(true);
    const lead = await getLead(first);
    expect(lead?.owner).toBe("Aneeb");
    expect(lead?.updatedBy).toBe("test@bpulse.dev");
  });

  it("updates one field without clearing the others", async () => {
    await updateLead(first, { qualification: "qualified", nextAction: "Send the scope" }, "test@bpulse.dev");
    const lead = await getLead(first);
    expect(lead?.owner).toBe("Aneeb");
    expect(lead?.qualification).toBe("qualified");
    expect(lead?.nextAction).toBe("Send the scope");
  });

  it("clears a field when the patch says null", async () => {
    await updateLead(first, { nextAction: null }, "test@bpulse.dev");
    const lead = await getLead(first);
    expect(lead?.nextAction).toBeNull();
    expect(lead?.qualification).toBe("qualified");
  });

  it("records a first response and a proposal", async () => {
    await updateLead(
      first,
      {
        firstResponseAt: new Date("2026-12-28T10:00:00.000Z"),
        proposalStatus: "sent",
        internalNotes: "Budget agreed.",
      },
      "test@bpulse.dev",
    );
    const lead = await getLead(first);
    expect(lead?.firstResponseAt).toBe("2026-12-28T10:00:00.000Z");
    expect(lead?.proposalStatus).toBe("sent");
  });

  it("refuses a lead row for an enquiry that does not exist", async () => {
    await expect(
      updateLead("00000000-0000-4000-8000-000000000000", { owner: "Nobody" }, "test@bpulse.dev"),
    ).rejects.toThrow();
  });

  it("counts the funnel from real rows", async () => {
    const pipeline = await getPipeline(30);
    const qualified = pipeline.stages.find((stage) => stage.id === "qualified");
    const responded = pipeline.stages.find((stage) => stage.id === "responded");
    const proposed = pipeline.stages.find((stage) => stage.id === "proposal");

    expect(pipeline.stages).toHaveLength(8);
    expect(pipeline.stages.slice(0, 3).every((stage) => stage.count === null)).toBe(true);
    expect(qualified?.count).toBeGreaterThanOrEqual(1);
    expect(responded?.count).toBeGreaterThanOrEqual(1);
    expect(proposed?.count).toBeGreaterThanOrEqual(1);
    expect(typeof pipeline.revenueUsd).toBe("number");
  });

  it("lists leads that carry a next action", async () => {
    await updateLead(second, { owner: "Madiha", qualification: "contacted" }, "test@bpulse.dev");
    const leads = await listLeadsDue(50);
    const ids = leads.map((row) => row.submissionId);
    expect(ids).toContain(first);
    expect(ids).toContain(second);
    expect(leads.find((row) => row.submissionId === second)?.owner).toBe("Madiha");
  });

  it("surfaces the lead state on the inbox row", async () => {
    const due = new Date(Date.now() + 2 * 86_400_000);
    await updateLead(
      second,
      { owner: "Inbox Owner", nextAction: "Call back", nextActionAt: due },
      "test@bpulse.dev",
    );

    const inbox = await listInboxSubmissions(200);
    const row = inbox.find((item) => item.id === second);

    expect(row?.owner).toBe("Inbox Owner");
    expect(row?.nextAction).toBe("Call back");
    expect(row?.nextActionAt).not.toBeNull();
    expect(row?.due).toBe("upcoming");
  });

  it("includes an enquiry with no lead row as unassigned", async () => {
    const rows = await queryLeads({ owner: "unassigned", limit: 200 });
    const ids = rows.map((row) => row.submissionId);

    expect(ids).toContain(third);
    const row = rows.find((item) => item.submissionId === third);
    expect(row?.owner).toBeNull();
    expect(row?.qualification).toBeNull();
    expect(row?.due).toBe("none");
  });

  it("filters the inbox by owner and by term", async () => {
    const byOwner = await queryInbox({ owner: "Inbox Owner", limit: 200 });
    expect(byOwner.map((row) => row.id)).toContain(second);

    const byTerm = await queryInbox({ q: `${TAG}-c@example.com`, limit: 200 });
    expect(byTerm.map((row) => row.id)).toContain(third);

    const noMatch = await queryInbox({ q: "nothing-matches-this-value", limit: 200 });
    expect(noMatch).toEqual([]);
  });

  it("returns funnel ratios as numbers, not concatenated strings", async () => {
    // count(*) arrives as a string from postgres.js; "3" + "2" is "32".
    const ratios = await getFunnelRatios(30);
    expect(typeof ratios.reportsAndReads).toBe("number");
    expect(typeof ratios.callsBooked).toBe("number");
    expect(typeof ratios.checksPaid).toBe("number");
  });

  it("keeps the client surface free of internal fields", async () => {
    const db = getDb();
    const [row] = await db
      .select()
      .from(submissions)
      .where(eq(submissions.id, first))
      .limit(1);
    // The internal notes live only on the lead row, never on the submission the
    // workspace reads.
    expect(row.payload).not.toHaveProperty("internalNotes");
    expect(row.payload).not.toHaveProperty("owner");
    const leadRows = await db
      .select()
      .from(submissionLead)
      .where(eq(submissionLead.submissionId, first));
    expect(leadRows[0]?.internalNotes).toBe("Budget agreed.");
  });
});