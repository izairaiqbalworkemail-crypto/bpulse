import { describe, expect, it } from "vitest";

import { saveLocalSubmission } from "./local-store";

describe("saveLocalSubmission", () => {
  it("refuses to write in production, where the disk is not storage", async () => {
    const env = process.env as Record<string, string | undefined>;
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";
    try {
      await expect(
        saveLocalSubmission({
          id: "test",
          type: "contact",
          payload: {},
          requestId: "test",
        }),
      ).rejects.toThrow(/dev-only/);
    } finally {
      env.NODE_ENV = previous;
    }
  });
});