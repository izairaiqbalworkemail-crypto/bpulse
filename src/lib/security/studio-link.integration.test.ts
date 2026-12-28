import { describe, it, expect, vi, afterEach } from "vitest";
import {
  createMagicLinkToken,
  verifyMagicLinkToken,
  createSessionToken,
  verifySessionToken,
} from "./studio-auth";
import { redeemStaffLink } from "./studio-link";
import { randomUUID } from "node:crypto";

describe.skipIf(process.env.RUN_INTEGRATION_TESTS !== "true")(
  "Staff access",
  () => {
    const email = "test-lead@example.test";
    function setup() {
      vi.stubEnv("STUDIO_AUTH_SECRET", randomUUID());
      vi.stubEnv("STUDIO_ADMIN_ALLOWLIST", email);
    }
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
    });

    it("redeems once, even during concurrent clicks, and refuses malformed or revoked links", async () => {
      setup();
      const token = createMagicLinkToken(email, "/admin")!;
      expect(verifyMagicLinkToken(token + ".suffix")).toBeNull();
      const outcomes = await Promise.all([
        redeemStaffLink(token),
        redeemStaffLink(token),
      ]);
      expect(outcomes.filter(Boolean)).toHaveLength(1);
      const fresh = createMagicLinkToken(email, "/admin")!;
      expect(fresh).not.toEqual(token);
      vi.stubEnv("STUDIO_ADMIN_ALLOWLIST", "");
      expect(await redeemStaffLink(fresh)).toBeNull();
    });
    it("expires sign-in and session access at their respective deadlines", () => {
      setup();
      const now = Date.now();
      const clock = vi.spyOn(Date, "now").mockReturnValue(now);
      const token = createMagicLinkToken(email, "/admin")!;
      const session = createSessionToken(email)!;
      clock.mockReturnValue(now + 600000);
      expect(verifyMagicLinkToken(token)).toBeNull();
      expect(verifySessionToken(session)?.email).toBe(email);
      clock.mockReturnValue(now + 1800000);
      expect(verifySessionToken(session)).toBeNull();
    });
  }
);
