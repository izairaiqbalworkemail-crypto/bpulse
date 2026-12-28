"use server";

import { permittedNotice } from "./queries";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { brand } from "@/config/brand";
import { getDb } from "@/lib/db";
import { clientNotifications, workspaceClients } from "@/lib/db/schema";
import { sendNotificationEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { currentClient } from "@/lib/workspace/security";
import { decideForClient, type ReviewInput } from "./delivery-decision";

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

export type DecisionResult =
  | { ok: true; decision: "approved" | "changes_requested" }
  | { ok: false; error: string };

export async function decideDeliverable(
  input: ReviewInput
): Promise<DecisionResult> {
  const client = await currentClient();
  if (!client)
    return { ok: false, error: "Your session has expired. Sign in again." };
  const result = await decideForClient(client, input);
  if (!result.ok) return result;

  const project = `/workspace/projects/${result.engagementId}`;
  const desk = `/admin/projects/${result.engagementId}/deliverables`;
  refresh([
    "/workspace",
    project,
    `${project}/deliverables`,
    "/admin/deliverables",
    desk,
  ]);

  // No private feedback, client names or project details in staff email.
  after(async () => {
    const approved = result.decision === "approved";
    try {
      await sendNotificationEmail({
        to: env.FOUNDER_EMAIL,
        subject: approved ? "Delivery approved" : "Changes requested",
        body: `A client ${approved ? "approved" : "requested changes to"} version ${result.version}. Open the project to read the review.`,
        href: `${brand.url}${desk}#delivery-${result.deliverableId}`,
      });
    } catch {
      console.error(
        "[delivery] Staff notification failed. The review is stored."
      );
    }
  });

  return { ok: true, decision: result.decision };
}

/** Mark the client's own notifications read. Never touches another client's. */
export async function markNotificationsRead(
  ids: string[]
): Promise<{ ok: boolean; updated: number }> {
  const client = await currentClient();
  if (!client) return { ok: false, updated: 0 };
  if (!Array.isArray(ids) || !ids.length || ids.length > 200)
    return { ok: false, updated: 0 };
  const clean = ids.filter(
    (id) => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)
  );
  if (!clean.length) return { ok: false, updated: 0 };

  const updated = await getDb()
    .update(clientNotifications)
    .set({ readAt: new Date() })
    .where(
      and(
        permittedNotice(client.id),
        isNull(clientNotifications.readAt),
        inArray(clientNotifications.id, clean)
      )
    )
    .returning({ id: clientNotifications.id });
  refresh(["/workspace", "/workspace/notifications", "/workspace/inbox"]);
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
