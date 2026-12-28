import { describe, expect, it } from "vitest";

import { countLabel, displayDate, displayDateTime, initialsOf, plural, timeAgo } from "./format";

describe("displayDate", () => {
  it("formats an ISO instant as a date", () => {
    expect(displayDate("2026-12-28T01:12:09.227Z")).toBe("2026-12-28");
  });

  it("says not set rather than inventing a date", () => {
    expect(displayDate(null)).toBe("not set");
    expect(displayDate(undefined)).toBe("not set");
    expect(displayDate("")).toBe("not set");
    expect(displayDate("not a date")).toBe("not set");
  });
});

describe("displayDateTime", () => {
  it("keeps the time in UTC", () => {
    expect(displayDateTime("2026-12-28T01:12:09.227Z")).toBe("2026-12-28 01:12");
  });

  it("says not set for a missing value", () => {
    expect(displayDateTime(null)).toBe("not set");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-28T12:00:00.000Z");
  const at = (secondsAgo: number) => new Date(now.getTime() - secondsAgo * 1000).toISOString();

  it("describes recent activity precisely enough to act on", () => {
    expect(timeAgo(at(10), now)).toBe("just now");
    expect(timeAgo(at(60 * 12), now)).toBe("12m ago");
    expect(timeAgo(at(60 * 60 * 3), now)).toBe("3h ago");
    expect(timeAgo(at(60 * 60 * 24 * 2), now)).toBe("2d ago");
  });

  it("falls back to a date after two weeks", () => {
    expect(timeAgo(at(60 * 60 * 24 * 20), now)).toBe("2026-12-08");
  });

  it("never claims a missing instant happened now", () => {
    expect(timeAgo(null, now)).toBe("unknown");
    expect(timeAgo("nope", now)).toBe("unknown");
  });
});

describe("initialsOf", () => {
  it("takes initials from a name, an email or a handle", () => {
    expect(initialsOf("Aneeb Iqbal")).toBe("AI");
    expect(initialsOf("admin@example.com")).toBe("AD");
    expect(initialsOf("aneeb")).toBe("AN");
  });

  it("survives an empty value", () => {
    expect(initialsOf("")).toBe("?");
    expect(initialsOf(null)).toBe("?");
  });
});

describe("plural", () => {
  it("uses the singular for exactly one", () => {
    expect(plural(1, "lead")).toBe("1 lead");
    expect(plural(0, "lead")).toBe("0 leads");
    expect(plural(2, "lead")).toBe("2 leads");
  });

  it("accepts an irregular plural", () => {
    expect(plural(2, "entry", "entries")).toBe("2 entries");
  });
});

describe("countLabel", () => {
  it("distinguishes a real zero from an unknown number", () => {
    expect(countLabel(0)).toBe("0");
    expect(countLabel(3)).toBe("3");
    expect(countLabel(null)).toBe("not counted");
  });
});
