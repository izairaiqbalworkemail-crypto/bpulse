import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  decisionRecords,
  engagementParticipants,
  engagements,
  handoverItems,
  knowledgeArticles,
  workspaceClients,
} from "@/lib/db/schema";
import { saveArticle, saveDecision, saveHandoverItem } from "@/lib/platform/admin-actions";
import { getClientHandbook, getProjectDecisions, getProjectHandover } from "@/lib/platform/queries";
import { notifyEngagement } from "@/lib/platform/notify";

const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/security/studio-auth", () => ({
  readSessionFromCookieHeader: () => ({ email: "desk@example.test" }),
  extractClientIp: vi.fn(),
}));
vi.mock("@/lib/security/audit-log", () => ({ recordAuditEvent: vi.fn() }));
vi.mock("@/lib/platform/notify", () => ({ notifyEngagement: vi.fn(), notifyClients: vi.fn() }));

describe.skipIf(!enabled)("Staff publishing controls", { timeout: 60_000 }, () => {
  const organizationId = randomUUID();
  const clientId = randomUUID();
  const engagementId = randomUUID();
  const other = randomUUID();

  beforeAll(async () => {
    const db = getDb();
    await db.insert(clientOrganizations).values({ id: organizationId, name: "Publishing" });
    await db.insert(workspaceClients).values({ id: clientId, email: `${clientId}@example.test` });
    await db.insert(clientMemberships).values({ organizationId, clientId, status: "active" });
    await db.insert(engagements).values([
      { id: engagementId, organizationId, name: "Bookings" },
      { id: other, organizationId, name: "Private" },
    ]);
    await db.insert(engagementParticipants).values({ engagementId, clientId });
  });
  afterAll(async () => {
    const db = getDb();
    await db.delete(clientOrganizations).where(eq(clientOrganizations.id, organizationId));
    await db.delete(workspaceClients).where(eq(workspaceClients.id, clientId));
  });

  it("never promotes a project article into the global handbook and protects private notes", async () => {
    const input = {
      engagementId,
      slug: "",
      title: "Opening hours",
      body: "Use the schedule tab.",
      internalNote: "Private",
    };
    expect((await saveArticle({ ...input, engagementId: "invalid", publish: true })).ok).toBe(false);
    const draft = await saveArticle(input);
    if (!draft.ok || !draft.id) throw new Error("Missing draft");
    const read = async () => (await getClientHandbook(clientId))?.articles.find((row) => row.id === draft.id);
    expect(await read()).toBeUndefined();
    const [row] = await getDb().select().from(knowledgeArticles).where(eq(knowledgeArticles.id, draft.id));
    const publish = { ...input, id: row.id, expectedRevision: row.updatedAt.toISOString(), publish: true };
    expect((await saveArticle({ ...publish, engagementId: other })).ok).toBe(false);
    expect((await saveArticle(publish)).ok).toBe(true);
    expect((await saveArticle(publish)).ok).toBe(false);
    expect(await read()).toMatchObject({ title: input.title, slug: "opening-hours" });
    expect(await read()).not.toHaveProperty("internalNote");
  });

  it("sends one decision alert for concurrent publication attempts", async () => {
    const input = { engagementId, decision: "Use hosted checkout" };
    const draft = await saveDecision(input);
    if (!draft.ok || !draft.id) throw new Error("Missing decision");
    const [row] = await getDb().select().from(decisionRecords).where(eq(decisionRecords.id, draft.id));
    const publish = { ...input, id: row.id, expectedRevision: row.updatedAt.toISOString(), publish: true };
    const results = await Promise.all([saveDecision(publish), saveDecision(publish)]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(notifyEngagement).toHaveBeenCalledTimes(1);
    expect((await getProjectDecisions(clientId, engagementId))?.decisions).toHaveLength(1);
  });

  it("transfers the original checklist item without creating a second item", async () => {
    const input = { engagementId, area: "repository", label: "Source code" };
    const pending = await saveHandoverItem(input);
    if (!pending.ok || !pending.id) throw new Error("Missing item");
    const [row] = await getDb().select().from(handoverItems).where(eq(handoverItems.id, pending.id));
    const transfer = {
      ...input,
      id: row.id,
      expectedRevision: row.updatedAt.toISOString(),
      status: "transferred",
    };
    expect((await saveHandoverItem({ ...transfer, engagementId: other })).ok).toBe(false);
    expect((await saveHandoverItem(transfer)).ok).toBe(true);
    expect((await getProjectHandover(clientId, engagementId))?.items).toMatchObject([
      { id: row.id, status: "transferred" },
    ]);
  });
});
