import { and, desc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  deliverableReviews,
  deliverableVersions,
  deliverables,
  engagementParticipants,
  engagements,
} from "@/lib/db/schema";
import { isUuid } from "./access";

export type ReviewInput = {
  versionId: string;
  decision: "approved" | "changes_requested";
  note?: string;
};

const unavailable = {
  ok: false,
  error: "That delivery is not available in your workspace.",
} as const;

/**
 * Internal, never a server action. Only decideDeliverable may supply a client
 * identity from a request. Lock membership and participant rows as well as the
 * delivery so that revocation and publishing a revision serialize with review.
 */
export async function decideForClient(
  client: { id: string; email: string; displayName: string | null },
  input: ReviewInput
) {
  if (!isUuid(input?.versionId) || !isUuid(client.id)) return unavailable;
  if (input.decision !== "approved" && input.decision !== "changes_requested") {
    return { ok: false as const, error: "Choose a review action." };
  }
  const note =
    typeof input.note === "string" ? input.note.trim() || null : null;
  if (input.decision === "changes_requested" && (!note || note.length < 10)) {
    return {
      ok: false as const,
      error: "Describe the change in at least 10 characters.",
    };
  }
  if (note && note.length > 4000) {
    return {
      ok: false as const,
      error: "Keep the note under 4,001 characters.",
    };
  }

  return getDb().transaction(async (tx) => {
    const [locked] = await tx
      .select({
        id: deliverableVersions.id,
        deliverableId: deliverables.id,
        engagementId: engagements.id,
        deliveryStatus: deliverables.status,
        version: deliverableVersions.version,
        status: deliverableVersions.status,
      })
      .from(deliverableVersions)
      .innerJoin(
        deliverables,
        eq(deliverables.id, deliverableVersions.deliverableId)
      )
      .innerJoin(engagements, eq(engagements.id, deliverables.engagementId))
      .innerJoin(
        engagementParticipants,
        and(
          eq(engagementParticipants.engagementId, engagements.id),
          eq(engagementParticipants.clientId, client.id)
        )
      )
      .innerJoin(
        clientMemberships,
        and(
          eq(clientMemberships.organizationId, engagements.organizationId),
          eq(clientMemberships.clientId, client.id)
        )
      )
      .where(
        and(
          eq(deliverableVersions.id, input.versionId),
          eq(engagements.visibility, "published"),
          eq(clientMemberships.status, "active"),
          inArray(engagementParticipants.role, ["owner", "member"])
        )
      )
      .limit(1)
      .for("update");

    if (!locked) return unavailable;
    const [latest] = await tx
      .select({ id: deliverableVersions.id })
      .from(deliverableVersions)
      .where(eq(deliverableVersions.deliverableId, locked.deliverableId))
      .orderBy(desc(deliverableVersions.version))
      .limit(1);
    if (latest?.id !== locked.id) {
      return {
        ok: false as const,
        error: "A newer version is available. Refresh to review it.",
      };
    }
    if (locked.status === "approved") {
      return {
        ok: false as const,
        error: "This version was already approved.",
      };
    }
    if (locked.status !== "submitted" || locked.deliveryStatus !== "ready") {
      return {
        ok: false as const,
        error:
          "This version is closed for review. Refresh to see the latest decision.",
      };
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
        status: input.decision,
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

    return {
      ok: true as const,
      decision: input.decision,
      engagementId: locked.engagementId,
      deliverableId: locked.deliverableId,
      version: locked.version,
    };
  });
}
