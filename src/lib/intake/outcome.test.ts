import { describe, expect, it } from "vitest";

import { resolveIntakeOutcome } from "./outcome";

describe("resolveIntakeOutcome", () => {
  it("treats a database row as durable", () => {
    expect(resolveIntakeOutcome({ stored: "database", emailed: false })).toEqual({
      ok: true,
      stored: "database",
    });
    expect(resolveIntakeOutcome({ stored: "database", emailed: true })).toEqual({
      ok: true,
      stored: "database",
    });
  });

  it("treats a delivered email as durable when the database is down", () => {
    expect(resolveIntakeOutcome({ stored: "local", emailed: true })).toEqual({
      ok: true,
      stored: "email",
    });
  });

  it("refuses success when nothing durable holds the brief", () => {
    expect(resolveIntakeOutcome({ stored: "local", emailed: false })).toEqual({
      ok: false,
      reason: "not-stored",
    });
  });
});