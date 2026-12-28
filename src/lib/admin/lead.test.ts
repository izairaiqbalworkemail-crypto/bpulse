import { describe, expect, it } from "vitest";

import { leadDue, parseLeadPatch, summariseLeads } from "./lead";

const body = (extra: Record<string, unknown> = {}) => ({ id: "ignored", ...extra });

describe("parseLeadPatch", () => {
  it("accepts a complete, valid patch", () => {
    const result = parseLeadPatch(
      body({
        owner: "Aneeb",
        qualification: "qualified",
        nextAction: "Send the fixed scope",
        nextActionAt: "2026-12-30T09:00:00.000Z",
        firstResponseAt: "2026-12-28T09:00:00.000Z",
        proposalStatus: "sent",
        internalNotes: "Budget agreed on the call.",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.patch).toEqual({
      owner: "Aneeb",
      qualification: "qualified",
      nextAction: "Send the fixed scope",
      nextActionAt: new Date("2026-12-30T09:00:00.000Z"),
      firstResponseAt: new Date("2026-12-28T09:00:00.000Z"),
      proposalStatus: "sent",
      internalNotes: "Budget agreed on the call.",
    });
  });

  it("ignores an unknown key instead of writing it", () => {
    const result = parseLeadPatch(body({ owner: "Aneeb", sql: "drop table" }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.patch)).toEqual(["owner"]);
  });

  it("trims text and treats an empty string as clearing the field", () => {
    const result = parseLeadPatch(body({ owner: "  Aneeb  ", internalNotes: "   " }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.patch.owner).toBe("Aneeb");
    expect(result.patch.internalNotes).toBeNull();
  });

  it("rejects a qualification outside the vocabulary", () => {
    expect(parseLeadPatch(body({ qualification: "hot-lead" }))).toEqual({
      ok: false,
      error: "Invalid qualification.",
    });
  });

  it("rejects a proposal status outside the vocabulary", () => {
    expect(parseLeadPatch(body({ proposalStatus: "maybe" }))).toEqual({
      ok: false,
      error: "Invalid proposal status.",
    });
  });

  it("rejects an unparseable date", () => {
    expect(parseLeadPatch(body({ nextActionAt: "next tuesday" }))).toEqual({
      ok: false,
      error: "Invalid next action date.",
    });
  });

  it("rejects text over the limit", () => {
    expect(parseLeadPatch(body({ nextAction: "x".repeat(301) }))).toEqual({
      ok: false,
      error: "Invalid next action (max 300 characters).",
    });
  });

  it("reports every invalid field at once", () => {
    const result = parseLeadPatch(body({ qualification: "hot", proposalStatus: "maybe" }));
    expect(result).toEqual({ ok: false, error: "Invalid qualification, proposal status." });
  });

  it("refuses an empty patch so a stray call cannot stamp updated_at", () => {
    expect(parseLeadPatch(body())).toEqual({ ok: false, error: "Nothing to update." });
  });

  it("refuses a non-object body", () => {
    expect(parseLeadPatch([] as unknown as Record<string, unknown>)).toEqual({
      ok: false,
      error: "Invalid body.",
    });
  });
});
describe("leadDue", () => {
  // Built in local time so the day boundaries do not depend on the machine zone.
  const now = new Date(2026, 11, 28, 12, 0, 0);
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0, 0).toISOString();

  it("has no state without a date", () => {
    expect(leadDue(null, now)).toBe("none");
    expect(leadDue("", now)).toBe("none");
  });

  it("treats an unparseable date as no state rather than overdue", () => {
    expect(leadDue("not a date", now)).toBe("none");
  });

  it("flags a date before today as overdue", () => {
    expect(leadDue(at(27, 9), now)).toBe("overdue");
    expect(leadDue(at(1, 9), now)).toBe("overdue");
  });

  it("flags a date later today as today", () => {
    expect(leadDue(at(28, 18), now)).toBe("today");
  });

  it("flags a future date as upcoming", () => {
    expect(leadDue(at(29, 9), now)).toBe("upcoming");
  });

  it("does not call a moment earlier today overdue", () => {
    expect(leadDue(at(28, 8), now)).toBe("today");
  });
});

describe("summariseLeads", () => {
  const now = new Date(2026, 11, 28, 12, 0, 0);
  const at = (day: number) => new Date(2026, 11, day, 9, 0, 0).toISOString();

  it("counts overdue, unassigned and those with a next action", () => {
    const summary = summariseLeads(
      [
        { owner: "Aneeb", nextActionAt: at(27) },
        { owner: null, nextActionAt: at(29) },
        { owner: "Madiha", nextActionAt: null },
        { owner: null, nextActionAt: at(28) },
      ],
      now,
    );

    expect(summary).toEqual({ total: 4, overdue: 1, unassigned: 2, withNextAction: 3 });
  });

  it("returns zeros for an empty queue", () => {
    expect(summariseLeads([], now)).toEqual({
      total: 0,
      overdue: 0,
      unassigned: 0,
      withNextAction: 0,
    });
  });
});
