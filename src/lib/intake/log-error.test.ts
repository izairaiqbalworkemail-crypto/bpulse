import { describe, expect, it } from "vitest";

import { safeDbError } from "./log-error";

describe("safeDbError", () => {
  it("drops the parameter list drizzle appends to a failed query", () => {
    const err = new Error(
      'Failed query: insert into "submissions" values ($1, $2)\n' +
        'params: Probe,probe@example.com,{"message":"a private brief"}',
    );
    const safe = safeDbError(err);
    expect(safe).not.toContain("probe@example.com");
    expect(safe).not.toContain("a private brief");
    expect(safe).toContain("Failed query");
  });

  it("keeps a message that has no parameters", () => {
    expect(safeDbError(new Error("connection refused"))).toBe("connection refused");
  });

  it("handles a non-error value", () => {
    expect(safeDbError("nope")).toBe("unknown");
  });
});