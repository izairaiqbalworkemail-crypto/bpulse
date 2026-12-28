import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { notificationPreferences, workspaceClients } from "@/lib/db/schema";
import { notifyClients } from "@/lib/platform/notify";
import { saveAccount } from "./actions";

const enabled = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.DATABASE_URL);
const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/lib/workspace/security", () => ({ currentClient: session }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendNotificationEmail: vi.fn() }));

describe.skipIf(!enabled)("Workspace account", { timeout: 60000 }, () => {
  const id = randomUUID();
  const client = { id, email: `${id}@example.test` };
  beforeAll(async () => {
    await getDb().insert(workspaceClients).values(client);
    session.mockResolvedValue(client);
  });
  afterAll(async () => {
    await getDb().delete(workspaceClients).where(eq(workspaceClients.id, id));
  });

  it("requires a current matching session and never changes the sign-in address", async () => {
    const data = new FormData();
    data.set("displayName", "  Ada    Lin ");
    data.set("email", "unverified@example.test");
    session.mockResolvedValueOnce(null);
    expect(await saveAccount(id, "profile", data)).toHaveProperty("error");
    expect(await saveAccount(randomUUID(), "profile", data)).toHaveProperty("error");
    expect(await saveAccount(id, "profile", data)).toHaveProperty("message");
    const [row] = await getDb().select().from(workspaceClients).where(eq(workspaceClients.id, id));
    expect(row).toMatchObject({ ...client, displayName: "Ada Lin" });
  });

  it("upserts only supported email choices and keeps in-app notices", async () => {
    const data = new FormData();
    data.set("security", "on");
    data.set("milestone", "on");
    expect(await saveAccount(id, "preferences", data)).toHaveProperty("message");
    const notice = { kind: "update", title: "New update", body: "Open the project." } as const;
    expect(await notifyClients([id], notice)).toMatchObject({ recipients: 1, suppressed: 1 });
    data.set("update", "on");
    expect(await saveAccount(id, "preferences", data)).toHaveProperty("message");
    expect(await notifyClients([id], notice)).toMatchObject({ recipients: 1, emailed: 1 });
    const rows = await getDb()
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.clientId, id));
    expect(rows.map((row) => row.kind).sort()).toEqual(["decision", "deliverable", "milestone", "update"]);
  });
});
