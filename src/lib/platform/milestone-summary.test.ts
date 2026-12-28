import { describe, expect, it } from "vitest";
import { milestoneSummary, parseTarget } from "./milestone-summary";
import { demonstrationLink } from "./update-link";

describe("Project dates", () => {
  const now = new Date("2026-12-24T02:30:00Z");
  const due = { status: "active", targetAt: new Date("2026-12-23T00:00:00Z") };

  it("keeps commitments through the end of the local day without changing the date", () => {
    expect(milestoneSummary(due, "America/New_York", now)).toMatchObject({
      label: "In progress",
      date: "Due 23 December 2026",
      delayed: false,
    });
    expect(milestoneSummary(due, "Asia/Karachi", now)).toMatchObject({
      label: "Delayed",
      date: "Was due 23 December 2026",
      delayed: true,
    });
  });

  it("keeps completed and undated work out of delayed counts", () => {
    expect(milestoneSummary({ ...due, status: "completed" }, "UTC", now).label).toBe("Completed");
    expect(milestoneSummary({ ...due, targetAt: null }, "UTC", now).delayed).toBe(false);
  });

  it("preserves date revisions, including a target that has been removed", () => {
    const revision = { ...due, previousTargetAt: due.targetAt, isEstimate: true };
    expect(milestoneSummary({ ...revision, targetAt: "2027-01-05" }, "UTC", now)).toMatchObject({
      date: "Estimate 5 January 2027",
      revised: true,
    });
    expect(milestoneSummary({ ...revision, targetAt: null }, "UTC", now).revised).toBe(true);
    expect(milestoneSummary(revision, "UTC", now).revised).toBe(false);
  });

  it("rejects rolled-over dates and timestamps", () => {
    expect(parseTarget("2026-02-29")).toBeNull();
    expect(parseTarget("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
    expect(parseTarget("2026-01-01T05:00:00Z")).toBeNull();
  });
});

it("excludes unsafe demonstration URLs", () => {
  for (const url of [
    "javascript:alert(1)",
    "http://example.test",
    "https://a:b@example.test",
    "//example.test",
  ]) {
    expect(demonstrationLink(url)).toBeNull();
  }
  expect(demonstrationLink("https://example.test/demo")).toBe("https://example.test/demo");
});
