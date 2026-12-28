import { and, eq, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  clientNotifications,
  engagements,
  projectDocuments,
  projectUpdates,
  type ProjectUpdate,
} from "@/lib/db/schema";
import { notifyEngagement } from "./notify";
import { deliveryImage } from "./delivery-media";

type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export async function approvedImage(tx: Transaction, engagementId: string, id: string) {
  const [document] = await tx
    .select({ status: projectDocuments.status, mimeType: projectDocuments.mimeType })
    .from(projectDocuments)
    .where(and(eq(projectDocuments.engagementId, engagementId), eq(projectDocuments.id, id)))
    .for("share");
  return !!document && deliveryImage(document);
}

function href(update: ProjectUpdate) {
  return `/workspace/projects/${update.engagementId}/updates#update-${update.id}-v${update.version}`;
}

/** Legacy notifications had only a project URL and the update title. */
export async function removeUpdateNotices(tx: Transaction, update: ProjectUpdate) {
  await tx
    .delete(clientNotifications)
    .where(
      and(
        eq(clientNotifications.kind, "update"),
        or(
          eq(clientNotifications.href, href(update)),
          and(
            eq(clientNotifications.href, `/workspace/projects/${update.engagementId}/updates`),
            eq(clientNotifications.title, update.title)
          )
        )
      )
    );
}

/** Never copy the update into email, which cannot be recalled on withdrawal. */
export async function notifyUpdate(update: ProjectUpdate) {
  await notifyEngagement(update.engagementId, {
    kind: "update",
    title: update.status === "corrected" ? "A project update was corrected" : "New project update",
    body: "Open your workspace to see what changed and what you can try.",
    href: href(update),
  });
  // A correction or withdrawal may have raced with email delivery.
  const [current] = await getDb()
    .select({ version: projectUpdates.version, status: projectUpdates.status })
    .from(projectUpdates)
    .where(eq(projectUpdates.id, update.id));
  if (current?.version !== update.version || current.status !== update.status) {
    await getDb()
      .delete(clientNotifications)
      .where(eq(clientNotifications.href, href(update)));
  }
}

export async function projectVisible(id: string) {
  const [row] = await getDb()
    .select({ id: engagements.id })
    .from(engagements)
    .where(and(eq(engagements.id, id), eq(engagements.visibility, "published")));
  return Boolean(row);
}
