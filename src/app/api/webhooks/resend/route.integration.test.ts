import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { transactionalMail } from "@/lib/db/schema";
import { POST } from "./route";

vi.mock("@/lib/env", () => ({
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    RESEND_API_KEY: "local-verification-only",
  },
}));

it.skipIf(
  process.env.RUN_INTEGRATION_TESTS !== "true" || !process.env.DATABASE_URL
)(
  "matches signed delivery events and rejects tampering, duplicates and stale outcomes",
  async () => {
    const id = randomUUID();
    const secret = randomBytes(32);
    const db = getDb();
    const match = eq(transactionalMail.providerId, id);
    const now = Date.now();
    const event = (kind: string, at: number, tamper = false, provider = id) => {
      const body = JSON.stringify({
        type: "email." + kind,
        created_at: new Date(at).toISOString(),
        data: { email_id: provider },
      });
      const stamp = Math.floor(Date.now() / 1000).toString();
      const signature = createHmac("sha256", secret)
        .update([id, stamp, body].join("."))
        .digest("base64");
      return POST(
        new Request("http://localhost/api/webhooks/resend", {
          method: "POST",
          headers: {
            "svix-id": id,
            "svix-timestamp": stamp,
            "svix-signature": "v1," + signature,
          },
          body: tamper ? body + " " : body,
        })
      );
    };
    const outcome = async () =>
      (await db.select().from(transactionalMail).where(match))[0].outcome;
    await db.insert(transactionalMail).values({ providerId: id });
    try {
      vi.stubEnv("RESEND_WEBHOOK_SECRET", "whsec_" + secret.toString("base64"));
      expect((await event("delivered", now, true)).status).toBe(401);
      expect((await event("delivered", now, false, randomUUID())).status).toBe(
        204
      );
      expect(await outcome()).toBe("accepted");
      expect((await event("delivered", now)).status).toBe(204);
      expect((await event("delivered", now)).status).toBe(204);
      expect((await event("bounced", now - 1000)).status).toBe(204);
      expect(await outcome()).toBe("delivered");
      expect((await event("suppressed", now + 1000)).status).toBe(204);
      expect(await outcome()).toBe("failed");
    } finally {
      vi.unstubAllEnvs();
      await db.delete(transactionalMail).where(match);
    }
  }
);
