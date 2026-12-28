"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/lib/db";
import {
  clientNotifications,
  deliverableReviews,
  deliverableVersions,
  deliverables,
  workspaceClients,
} from "@/lib/db/schema";
import { currentClient } from "@/lib/workspace/security";
import { getClientDeliverableVersion } from "./queries";

/**
 * Client-side delivery decisions.
 *
 * Both actions re-read the version inside a transaction with a row lock, so two
 * tabs, or a client and a studio rep, cannot decide the same version twice. An
 * approval of a superseded version is refused rather than silently recorded.
 */

const MIN_NOTE = 10;
const MAX_NOTE = 4000;

/**
 * `revalidatePath` needs a request store. A direct call in a test has none, so
 * a failure to revalidate must never fail the write itself.
 */
function refresh(paths: string[]): void {
  for (const path of paths) {
    try {
      revalidatePath(path);
    } catch {
      // No request context.
    }
  }
}

function cleanNote(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const note = value.trim();
  if (note.length < MIN_NOTE || note.length > MAX_NOTE) return null;
  return note;
}

export type DecisionResult =
  | { ok: true; decision: "approved" | "changes_requested" }
  | { ok: false; error: string };

export async function decideDeliverable(input: {
  versionId: string;
  decision: "approved" | "changes_requested";
  note?: string;
}): Promise<DecisionResult> {
  const client = await currentClient();
  if (!client) return { ok: false, error: "Your session has expired. Sign in again." };
  return decideForClient(
    { id: client.id, email: client.email, displayName: client.displayName },
    input,
  );
}

/**
 * The decision itself, with the client identity passed in. Exported so the
 * concurrency and superseded-version rules can be tested without a cookie.
 */
export async function decideForClient(
  client: { id: string; email: string; displayName: string | null },
  input: { versionId: string; decision: "approved" | "changes_requested"; note?: string },
): Promise<DecisionResult> {
  // Authorization first, before the row is locked or changed.
  const found = await getClientDeliverableVersion(client.id, input.versionId);
  if (!found) return { ok: false, error: "That delivery is not available in your workspace." };

  const note = cleanNote(input.note);
  if (input.decision === "changes_requested" && !note) {
    return {
      ok: false,
      error: `Tell the studio what needs to change, in at least ${MIN_NOTE} characters.`,
    };
  }

  const result = await getDb().transaction(async (tx) => {
    const [locked] = await tx
      .select({
        id: deliverableVersions.id,
        deliverableId: deliverableVersions.deliverableId,
        version: deliverableVersions.version,
        status: deliverableVersions.status,
      })
      .from(deliverableVersions)
      .where(eq(deliverableVersions.id, input.versionId))
      .limit(1)
      .for("update");

    if (!locked) return { ok: false as const, error: "That delivery is not available in your workspace." };

    // The latest version is the only one a client may decide. If a newer one
    // exists, this decision would be about superseded work.
    const [latest] = await tx
      .select({ version: deliverableVersions.version })
      .from(deliverableVersions)
      .where(eq(deliverableVersions.deliverableId, locked.deliverableId))
      .orderBy(desc(deliverableVersions.version))
      .limit(1);

    if (latest && latest.version !== locked.version) {
      return {
        ok: false as const,
        error: "A newer version has been submitted. Review the latest version instead.",
      };
    }

    if (locked.status === "approved") {
      return { ok: false as const, error: "You have already approved this version." };
    }
    if (locked.status === "withdrawn") {
      return { ok: false as const, error: "The studio withdrew this version. It cannot be decided." };
    }

    const now = new Date();
    await tx
      .update(deliverableVersions)
      .set({
        status: input.decision,
        reviewedAt: now,
        reviewedBy: client.email,
        reviewNote: note,
      })
      .where(eq(deliverableVersions.id, locked.id));

    await tx
      .update(deliverables)
      .set({
        status: input.decision === "approved" ? "approved" : "changes_requested",
        updatedAt: now,
      })
      .where(eq(deliverables.id, locked.deliverableId));

    await tx.insert(deliverableReviews).values({
      deliverableVersionId: locked.id,
      decision: input.decision,
      note,
      actor: "client",
      actorName: client.displayName ?? client.email,
    });

    return { ok: true as const, decision: input.decision };
  });

  if (result.ok) {
    refresh([
      "/workspace/projects/" + found.engagementId,
      "/workspace/projects/" + found.engagementId + "/deliverables",
    ]);
  }
  return result;
}

/** Mark the client's own notifications read. Never touches another client's. */
export async function markNotificationsRead(ids: string[]): Promise<{ ok: boolean; updated: number }> {
  const client = await currentClient();
  if (!client) return { ok: false, updated: 0 };
  if (!Array.isArray(ids) || !ids.length || ids.length > 200) return { ok: false, updated: 0 };
  const clean = ids.filter((id) => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id));
  if (!clean.length) return { ok: false, updated: 0 };

  const updated = await getDb()
    .update(clientNotifications)
    .set({ readAt: new Date() })
    .where(and(eq(clientNotifications.clientId, client.id), inArray(clientNotifications.id, clean)))
    .returning({ id: clientNotifications.id });
  refresh(["/workspace", "/workspace/notifications"]);
  return { ok: true, updated: updated.length };
}

/** Record that the client opened the workspace, setting the visit window. */
export async function recordVisit(): Promise<void> {
  const client = await currentClient();
  if (!client) return;
  await getDb()
    .update(workspaceClients)
    .set({ lastSeenAt: new Date() })
    .where(eq(workspaceClients.id, client.id));
}
