import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { POST as upload } from "@/app/api/admin/documents/route";
import { GET as download } from "@/app/api/workspace/documents/[id]/route";
import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  deliverables,
  engagementParticipants,
  engagements,
  projectDocuments,
  workspaceClients,
  workspaceSessions,
} from "@/lib/db/schema";
import {
  createSessionToken,
  STUDIO_SESSION_COOKIE,
} from "@/lib/security/studio-auth";
import { digest, workspaceOrigin } from "@/lib/workspace/security";
import { changeDocumentStatus } from "./document-management";
import { removeObject } from "./storage";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => session }),
}));

const enabled =
  process.env.RUN_INTEGRATION_TESTS === "true" &&
  !!process.env.DATABASE_URL &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.DATABASE_URL).hostname
  );

describe.skipIf(!enabled)(
  "Isolated project document lifecycle",
  { timeout: 30_000 },
  () => {
    const actor = "files@staff.test";
    const organizationId = randomUUID();
    const owner = randomUUID();
    const stranger = randomUUID();
    const engagementId = randomUUID();
    const unrelated = randomUUID();
    const otherDelivery = randomUUID();
    const ownerToken = randomBytes(32).toString("hex");
    const strangerToken = randomBytes(32).toString("hex");
    let dir: string;
    let png: Buffer;

    beforeAll(async () => {
      dir = await mkdtemp(path.join(tmpdir(), "private-project-"));
      vi.stubEnv("STUDIO_ADMIN_ALLOWLIST", actor);
      vi.stubEnv("STUDIO_AUTH_SECRET", randomUUID());
      vi.stubEnv("DOCUMENT_STORAGE_ADAPTER", "local-test");
      vi.stubEnv("DOCUMENT_STORAGE_DIR", dir);
      vi.stubEnv("DOCUMENT_CLAMSCAN_PATH", undefined);
      vi.stubEnv("VERCEL", undefined);
      png = await sharp({
        create: { width: 24, height: 18, channels: 3, background: "#fff" },
      })
        .png()
        .toBuffer();

      const db = getDb();
      await db
        .insert(workspaceClients)
        .values(
          [owner, stranger].map((id) => ({
            id,
            email: id + "@example.test",
            verifiedAt: new Date(),
          }))
        );
      await db.insert(workspaceSessions).values(
        [owner, stranger].map((clientId, i) => ({
          clientId,
          digest: digest(i ? strangerToken : ownerToken),
          expiresAt: new Date(Date.now() + 600_000),
        }))
      );
      await db
        .insert(clientOrganizations)
        .values({ id: organizationId, name: "Private asset test" });
      await db
        .insert(clientMemberships)
        .values({ organizationId, clientId: owner, status: "active" });
      await db
        .insert(engagements)
        .values(
          [engagementId, unrelated].map((id) => ({
            id,
            organizationId,
            name: "Project " + id,
          }))
        );
      await db
        .insert(engagementParticipants)
        .values({ engagementId, clientId: owner });
      await db
        .insert(deliverables)
        .values({
          id: otherDelivery,
          engagementId: unrelated,
          title: "Other project",
        });
    });

    afterAll(async () => {
      if (!enabled) return;
      await getDb()
        .delete(clientOrganizations)
        .where(eq(clientOrganizations.id, organizationId));
      await getDb()
        .delete(workspaceClients)
        .where(inArray(workspaceClients.id, [owner, stranger]));
      vi.unstubAllEnvs();
      if (dir) await rm(dir, { recursive: true, force: true });
    });

    async function send({
      name = "calendar.png",
      delivery = "",
      authorized = true,
    } = {}) {
      const body = new FormData();
      body.set("file", new File([new Uint8Array(png)], name));
      body.set("engagementId", engagementId);
      if (delivery) body.set("deliverableId", delivery);
      const headers = new Headers({ origin: workspaceOrigin() });
      if (authorized)
        headers.set(
          "cookie",
          STUDIO_SESSION_COOKIE + "=" + createSessionToken(actor)
        );
      const request = new Request(workspaceOrigin() + "/api/admin/documents", {
        method: "POST",
        body,
        headers,
      });
      request.headers.set(
        "content-length",
        String((await request.clone().arrayBuffer()).byteLength)
      );
      return upload(request);
    }

    function read(id: string, preview = true) {
      const request = new Request(
        workspaceOrigin() +
          "/api/workspace/documents/" +
          id +
          (preview ? "?preview=1" : "")
      );
      return download(request, { params: Promise.resolve({ id }) });
    }

    it("rejects unsigned uploads, mismatched formats and another project's deliverable", async () => {
      expect((await send({ authorized: false })).status).toBe(404);
      expect((await send({ name: "calendar.jpg" })).status).toBe(415);
      expect((await send({ delivery: otherDelivery })).status).toBe(400);
    });

    it("assigns concurrent versions, enforces quarantine and isolates both previews and originals", async () => {
      const uploads = await Promise.all([send(), send()]);
      expect(uploads.map((r) => r.status)).toEqual([200, 200]);
      const rows = await Promise.all(uploads.map((r) => r.json()));
      expect(rows.map((row) => row.version).sort()).toEqual([1, 2]);
      const id = rows[0].id;
      session.value = ownerToken;
      expect((await read(id)).status).toBe(404);
      expect((await read(id, false)).status).toBe(404);
      const clear = () =>
        changeDocumentStatus(id, "available", actor, "127.0.0.1");
      const results = await Promise.all([clear(), clear()]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
      expect((await read(id)).headers.get("content-type")).toBe("image/webp");
      expect(Buffer.from(await (await read(id, false)).arrayBuffer())).toEqual(
        png
      );
      expect((await read(rows[1].id)).status).toBe(404);
      session.value = strangerToken;
      expect((await read(id)).status).toBe(404);
      expect((await read(id, false)).status).toBe(404);
      session.value = "";
      expect((await read(id)).status).toBe(401);
      session.value = ownerToken;
      expect(
        (await changeDocumentStatus(id, "revoked", actor, "127.0.0.1")).ok
      ).toBe(true);
      expect((await clear()).ok).toBe(false);
      expect((await read(id)).status).toBe(404);
      expect((await read(id, false)).status).toBe(404);
    });

    it("keeps missing private bytes quarantined", async () => {
      const { id } = await (await send({ name: "missing.png" })).json();
      const [row] = await getDb()
        .select()
        .from(projectDocuments)
        .where(eq(projectDocuments.id, id));
      await removeObject(row.storageKey);
      expect(
        (await changeDocumentStatus(id, "available", actor, "127.0.0.1")).ok
      ).toBe(false);
      session.value = ownerToken;
      expect((await read(id)).status).toBe(404);
    });
  }
);
