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

  it("classifies connection failures", () => {
    expect(safeDbError(new Error("connection refused"))).toBe("connection refused");
  });

  it("omits private literals even without a parameter list", () => {
    expect(safeDbError(new Error("Failed query: select 'private'"))).toBe("Failed query");
    expect(safeDbError(new Error("invalid input: user@example.test"))).toBe("database unavailable");
  });

  it("handles a non-error value", () => {
    expect(safeDbError("nope")).toBe("unknown");
  });
});