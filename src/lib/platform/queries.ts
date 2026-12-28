import {permittedThread} from "@/lib/workspace/thread-access";
import { milestoneSummary } from "./milestone-summary";
import { and, asc, desc, eq, getTableColumns, inArray, isNull, sql } from "drizzle-orm";

import { cache } from "react";
import { getDb } from "@/lib/db";
import {
  clientNotifications,
  deliverables,
  deliverableReviews,
  deliverableVersions,
  decisionRecords,
  engagementEngineers,
  engagementRequests,
  engagements,
  handoverItems,
  knowledgeArticles,
  milestones,
  projectDocuments,
  projectUpdates,
  workspaceClients,
} from "@/lib/db/schema";
import { accessibleEngagement, accessibleEngagementIds, isUuid } from "./access";

/**
 * Read models for the client surface.
 *
 * Every function takes the authenticated client id and scopes its SQL by it.
 * Functions that take an engagement id call `accessibleEngagement` first and
 * return null when the client may not read it, so a page renders 404 rather
 * than an empty project.
 */

export type EngagementSummary = {
  id: string;
  name: string;
  summary: string | null;
  stage: string;
  timeZone: string;
  startAt: string | null;
  targetAt: string | null;
  completedAt: string | null;
  organizationName: string;
  participantRole: string;
  reference: string;
};

const iso = (value: Date | null | undefined) => (value ? value.toISOString() : null);

export function referenceOf(id: string): string {
  return "BP-" + id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

/**
 * `db.execute` returns rows directly with the postgres.js driver, but some
 * call paths wrap them. Accept both so a count query cannot silently read empty.
 */
async function rowsOf<T>(query: Promise<unknown>): Promise<T[]> {
  const result = (await query) as unknown;
  if (Array.isArray(result)) return result as T[];
  const nested = (result as { rows?: unknown[] } | null)?.rows;
  return Array.isArray(nested) ? (nested as T[]) : [];
}

/** The projects a client can see, with the state the home screen needs. */
export const listClientProjects = cache(async function listClientProjects(clientId: string): Promise<
  Array<
    EngagementSummary & {
      openMilestones: number;
      totalMilestones: number;
      nextMilestone: string | null;
      nextStatus: string | null;
      nextEstimate: boolean;
      nextReason: string | null;
      recovery: string | null;
      clientAction: string | null;
      risk: {title:string; reason:string|null; recovery:string|null; status:string} | null;
      requestIds: string[];
      hasDemo: boolean;
      latestNext: string|null;
      nextMilestoneAt: string | null;
      unreadMessages: number;
      readyDeliverables: number;
      latestUpdateAt: string | null;
      latestUpdateTitle: string | null;
      latestUpdateChanged: string | null;
      engineers: Array<{ name: string; slug: string | null; role: string }>;
    }
  >
> {
  const rows = await listAccessibleEngagementsWithCounts(clientId);
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);

  const [milestoneRows, messageRows, deliverableRows, updateRows, engineerRows] = await Promise.all([
    getDb()
      .select({
        engagementId: milestones.engagementId,
        status: milestones.status,
        title: milestones.title,
        isEstimate: milestones.isEstimate,
        reason: milestones.delayReason,
        recovery: milestones.recoveryPlan,
        action: milestones.clientAction,
        targetAt: milestones.targetAt,
      })
      .from(milestones)
      .where(inArray(milestones.engagementId, ids))
      .orderBy(asc(milestones.position), asc(milestones.targetAt)),
    unreadMessageCounts(clientId, ids),
    getDb()
      .select({ engagementId: deliverables.engagementId, ready: sql<number>`count(*)::int` })
      .from(deliverables)
      .where(and(inArray(deliverables.engagementId, ids), visibleDeliveries, eq(deliverables.status,"ready"))).groupBy(deliverables.engagementId),
    getDb()
      .selectDistinctOn([projectUpdates.engagementId], {
        engagementId: projectUpdates.engagementId,
        title: projectUpdates.title,
        changed: projectUpdates.changed,
        hasDemo: sql<boolean>`${projectUpdates.evidenceUrl} is not null or ${projectUpdates.screenshotId} is not null`, next: projectUpdates.nextStep,
        publishedAt: projectUpdates.publishedAt,
      })
      .from(projectUpdates)
      .where(
        and(
          inArray(projectUpdates.engagementId, ids),
          inArray(projectUpdates.status, ["published", "corrected"])
        )
      )
      .orderBy(projectUpdates.engagementId,desc(projectUpdates.publishedAt),desc(projectUpdates.id)),
    getDb()
      .select({
        engagementId: engagementEngineers.engagementId,
        name: engagementEngineers.name,
        slug: engagementEngineers.slug,
        role: engagementEngineers.role,
      })
      .from(engagementEngineers)
      .where(inArray(engagementEngineers.engagementId, ids))
      .orderBy(asc(engagementEngineers.position)),
  ]);

  // A conversation belongs to a submission, not directly to an engagement, so
  // unread is counted per engagement through the requests that reference it.
  const unreadByEngagement = new Map<string, number>();
  for (const row of messageRows) {
    const owner = rows.find((candidate) => candidate.submissionIds.includes(row.submissionId));
    if (owner) unreadByEngagement.set(owner.id, (unreadByEngagement.get(owner.id) ?? 0) + row.count);
  }

  const updatesById = new Map(updateRows.map(u=>[u.engagementId,u]));
  const deliveries = new Map(deliverableRows.map(d=>[d.engagementId,d.ready]));
  function group<T extends {engagementId:string}>(items:T[]){
    const result=new Map<string,T[]>();
    for(const item of items){
      const list=result.get(item.engagementId) ?? [];
      list.push(item); result.set(item.engagementId,list);
    }
    return result;
  }
  const team=group(engineerRows), schedule=group(milestoneRows);
  return rows
    .map((row) => {
      const own = schedule.get(row.id) ?? [];
      const open = own.filter((milestone) => milestone.status !== "completed");
      const next = open[0] ?? null;
      const latest = updatesById.get(row.id);
      const risk=open.find(m=>m.status==="blocked") ?? open.find(m=>m.reason || (m.targetAt && milestoneSummary(m,row.timeZone).delayed));
      return {
        id: row.id,
        name: row.name,
        summary: row.summary,
        stage: row.stage,
        timeZone: row.timeZone,
        startAt: iso(row.startAt),
        targetAt: iso(row.targetAt),
        completedAt: iso(row.completedAt),
        organizationName: row.organizationName,
        participantRole: row.participantRole,
        reference: referenceOf(row.id),
        openMilestones: open.length,
        totalMilestones: own.length,
        nextMilestone: next?.title ?? null,
        nextStatus: next?.status ?? null,
        nextEstimate: next?.isEstimate ?? false,
        nextReason: next?.reason ?? null,
        recovery: next?.recovery ?? null,
        clientAction: open.find(m=>m.action)?.action ?? null,
        risk: risk ? {title:risk.title,reason:risk.reason,recovery:risk.recovery,status:risk.status} : null,
        requestIds: row.submissionIds,
        hasDemo: latest?.hasDemo ?? false,
        latestNext: latest?.next ?? null,
        nextMilestoneAt: iso(next?.targetAt),
        unreadMessages: unreadByEngagement.get(row.id) ?? 0,
        readyDeliverables: ["owner","member"].includes(row.participantRole) ? deliveries.get(row.id) ?? 0 : 0,
        latestUpdateAt: iso(latest?.publishedAt),
        latestUpdateTitle: latest?.title ?? null,
        latestUpdateChanged: latest?.changed ?? null,
        engineers: (team.get(row.id) ?? [])
          .map((engineer) => ({ name: engineer.name, slug: engineer.slug, role: engineer.role })),
      };
    })
    .sort(
      (a, b) =>
        Number(b.readyDeliverables > 0) - Number(a.readyDeliverables > 0) ||
        Number(b.unreadMessages > 0) - Number(a.unreadMessages > 0) ||
        Number(b.stage === "active") - Number(a.stage === "active")
    );
});

async function listAccessibleEngagementsWithCounts(clientId: string) {
  if (!isUuid(clientId)) return [];
  const rows = await getDb()
    .select({
      id: engagements.id,
      name: engagements.name,
      summary: engagements.summary,
      stage: engagements.stage,
      timeZone: engagements.timeZone,
      startAt: engagements.startAt,
      targetAt: engagements.targetAt,
      completedAt: engagements.completedAt,
      organizationName: sql<string>`(select name from client_organizations where client_organizations.id = engagements.organization_id)`,
      participantRole: sql<string>`(
        select role from engagement_participants
        where engagement_participants.engagement_id = engagements.id
          and engagement_participants.client_id = ${clientId} limit 1
      )`,
      submissionIds: sql<string[]>`(
        select coalesce(json_agg(submission_id), '[]'::json)
        from engagement_requests where engagement_requests.engagement_id = engagements.id and engagement_requests.client_id = ${clientId}
      )`,
    })
    .from(engagements)
    .innerJoin(
      sql`client_memberships m`,
      sql`m.organization_id = engagements.organization_id
          and m.client_id = ${clientId} and m.status = 'active'`
    )
    .innerJoin(
      sql`engagement_participants p`,
      sql`p.engagement_id = engagements.id and p.client_id = ${clientId}`
    )
    .where(eq(engagements.visibility, "published"))
    .orderBy(asc(engagements.position), desc(engagements.createdAt));
  return rows.map((row) => ({
    ...row,
    submissionIds: Array.isArray(row.submissionIds) ? row.submissionIds : [],
  }));
}

async function unreadMessageCounts(clientId: string, engagementIds: string[]) {
  if (!engagementIds.length) return [];
  return getDb()
    .execute(
      sql`
    select cm.submission_id as "submissionId", count(*)::int as count
    from conversation_messages cm
    where cm.client_id = ${clientId} and ${permittedThread(clientId,sql`cm.submission_id`)}
      and cm.sender_type = 'studio'
      and cm.read_at is null
      and cm.submission_id in (
        select er.submission_id from engagement_requests er
        where er.engagement_id in (${sql.join(
          engagementIds.map((id) => sql`${id}`),
          sql`, `
        )})
      )
    group by cm.submission_id
  `
    )
    .then(async (result) => {
      const rows = await rowsOf<{ submissionId: string; count: number | string }>(Promise.resolve(result));
      return rows.map((row) => ({ submissionId: row.submissionId, count: Number(row.count) }));
    });
}

/** The activity a client has not seen since their previous visit. */
export async function activitySince(clientId: string, since: Date) {
  // Reuse the request-scoped authorization result already loaded by the shell.
  const ids = (await listClientProjects(clientId)).map(p => p.id);
  if (!ids.length) return { updates: [], messages: 0 };
  const [updates, counts] = await Promise.all([
    getDb().select({
      id: projectUpdates.id,
      version: projectUpdates.version,
      engagementId: projectUpdates.engagementId,
      title: projectUpdates.title,
    }).from(projectUpdates).where(and(
      inArray(projectUpdates.engagementId, ids),
      inArray(projectUpdates.status, ["published", "corrected"]),
      sql`${projectUpdates.publishedAt} > ${since.toISOString()}`
    )).orderBy(desc(projectUpdates.publishedAt)).limit(10),
    getDb().execute(sql`
      select count(*)::int as n from conversation_messages
      where client_id = ${clientId} and ${permittedThread(clientId,sql`conversation_messages.submission_id`)} and sender_type = 'studio'
        and read_at is null and created_at > ${since.toISOString()}
    `),
  ]);
  const [row] = await rowsOf<{ n: number }>(Promise.resolve(counts));
  return { updates, messages: Number(row?.n ?? 0) };
}

// Enforce visibility at read time, including after a document is revoked.
const visibleDeliveries = and(
  inArray(deliverables.status, ["ready", "approved", "changes_requested"]),
  sql`(select dv.status from deliverable_versions dv where dv.deliverable_id = ${deliverables.id}
       order by dv.version desc limit 1) <> 'withdrawn'`
);
const visibleVersion = and(visibleDeliveries, sql`${deliverableVersions.status} <> 'withdrawn'`);
const versionFields = {
  id: deliverableVersions.id,
  deliverableId: deliverableVersions.deliverableId,
  version: deliverableVersions.version,
  status: deliverableVersions.status,
  notes: deliverableVersions.notes,
  demoUrl: deliverableVersions.demoUrl,
  walkthroughUrl: deliverableVersions.walkthroughUrl,
  reviewGuide: deliverableVersions.reviewGuide,
  screenshotId: sql<string | null>`(select d.id from project_documents d
    where d.id = deliverable_versions.screenshot_id and d.engagement_id = deliverables.engagement_id
      and d.status = 'available' and d.mime_type in ('image/png','image/jpeg','image/webp'))`,
  submittedAt: deliverableVersions.submittedAt,
  reviewedAt: deliverableVersions.reviewedAt,
  reviewNote: deliverableVersions.reviewNote,
};
const updateFields = {
  ...getTableColumns(projectUpdates),
  screenshotId: sql<string | null>`(select d.id from project_documents d
    where d.id = project_updates.screenshot_id and d.engagement_id = project_updates.engagement_id
      and d.status = 'available' and d.mime_type in ('image/png','image/jpeg','image/webp'))`,
};

// Only the owner of a linked enquiry can open its private conversation.
export const projectThread = cache(async (clientId: string, engagementId: string) => {
  if (!(await accessibleEngagement(clientId, engagementId))) return null;
  const [row] = await getDb()
    .select({ id: engagementRequests.submissionId })
    .from(engagementRequests)
    .where(
      and(eq(engagementRequests.engagementId, engagementId), eq(engagementRequests.clientId, clientId))
    )
    .orderBy(desc(engagementRequests.createdAt))
    .limit(1);
  return row?.id ?? null;
});

/** One project's overview: engagement, roadmap head, latest update, attention. */
export async function getProjectOverview(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;

  const [
    milestoneRows,
    updateRows,
    deliverableRows,
    engineerRows,
    documentCount,
    decisionRows,
    versionRows,
  ] = await Promise.all([
    getDb()
      .select()
      .from(milestones)
      .where(eq(milestones.engagementId, engagementId))
      .orderBy(asc(milestones.position), asc(milestones.targetAt)),
    getDb()
      .select(updateFields)
      .from(projectUpdates)
      .where(
        and(
          eq(projectUpdates.engagementId, engagementId),
          inArray(projectUpdates.status, ["published", "corrected"])
        )
      )
      .orderBy(desc(projectUpdates.publishedAt))
      .limit(5),
    getDb()
      .select()
      .from(deliverables)
      .where(and(eq(deliverables.engagementId, engagementId), visibleDeliveries))
      .orderBy(asc(deliverables.position), desc(deliverables.createdAt)),
    getDb()
      .select()
      .from(engagementEngineers)
      .where(eq(engagementEngineers.engagementId, engagementId))
      .orderBy(asc(engagementEngineers.position)),
    getDb().execute(sql`
          select count(*)::int as n from project_documents
          where engagement_id = ${engagementId} and status = 'available'
        `),
    getDb()
      .select({
        id: decisionRecords.id,
        decision: decisionRecords.decision,
        decidedAt: decisionRecords.decidedAt,
      })
      .from(decisionRecords)
      .where(and(eq(decisionRecords.engagementId, engagementId), eq(decisionRecords.status, "published")))
      .orderBy(desc(decisionRecords.decidedAt))
      .limit(3),
    getDb()
      .select(versionFields)
      .from(deliverableVersions)
      .innerJoin(deliverables, eq(deliverables.id, deliverableVersions.deliverableId))
      .where(and(eq(deliverables.engagementId, engagementId), visibleVersion))
      .orderBy(desc(deliverableVersions.version)),
  ]);

  const documentRows = await rowsOf<{ n: number | string }>(Promise.resolve(documentCount));
  const documents = Number(documentRows[0]?.n ?? 0);

  return {
    engagement: { ...engagement, reference: referenceOf(engagement.id) },
    milestones: milestoneRows,
    updates: updateRows,
    deliverables: deliverableRows,
    versions: versionRows,
    engineers: engineerRows,
    documentCount: documents,
    decisions: decisionRows,
  };
}

/** The published update timeline for one project. */
export async function getProjectUpdates(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const rows = await getDb()
    .select(updateFields)
    .from(projectUpdates)
    .where(
      and(
        eq(projectUpdates.engagementId, engagementId),
        inArray(projectUpdates.status, ["published", "corrected"])
      )
    )
    .orderBy(desc(projectUpdates.publishedAt))
    .limit(200);
  return { engagement, updates: rows };
}

/** The roadmap. Progress is counted from milestones, never estimated. */
export async function getProjectRoadmap(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const rows = await getDb()
    .select()
    .from(milestones)
    .where(eq(milestones.engagementId, engagementId))
    .orderBy(asc(milestones.position), asc(milestones.targetAt));
  return { engagement, milestones: rows };
}

/** Deliverables with their current version and the client's own review. */
export async function getProjectDeliverables(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const [deliverableRows, versionRows, reviewRows] = await Promise.all([
    getDb()
      .select()
      .from(deliverables)
      .where(and(eq(deliverables.engagementId, engagementId), visibleDeliveries))
      .orderBy(asc(deliverables.position), desc(deliverables.createdAt)),
    getDb()
      .select(versionFields)
      .from(deliverableVersions)
      .innerJoin(deliverables, eq(deliverables.id, deliverableVersions.deliverableId))
      .where(and(eq(deliverables.engagementId, engagementId), visibleVersion))
      .orderBy(desc(deliverableVersions.version)),
    getDb()
      .select({
        id: deliverableReviews.id,
        deliverableVersionId: deliverableReviews.deliverableVersionId,
        decision: deliverableReviews.decision,
        note: deliverableReviews.note,
        actor: deliverableReviews.actor,
        createdAt: deliverableReviews.createdAt,
      })
      .from(deliverableReviews)
      .innerJoin(deliverableVersions, eq(deliverableVersions.id, deliverableReviews.deliverableVersionId))
      .innerJoin(deliverables, eq(deliverables.id, deliverableVersions.deliverableId))
      .where(and(eq(deliverables.engagementId, engagementId), visibleVersion))
      .orderBy(desc(deliverableReviews.createdAt)),
  ]);
  return { engagement, deliverables: deliverableRows, versions: versionRows, reviews: reviewRows };
}

/** Documents the client may read. Quarantined and revoked files are never listed. */
export async function getProjectDocuments(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const rows = await getDb()
    .select()
    .from(projectDocuments)
    .where(and(eq(projectDocuments.engagementId, engagementId), eq(projectDocuments.status, "available")))
    .orderBy(desc(projectDocuments.createdAt));
  return { engagement, documents: rows };
}

/** Published decisions, newest first. Drafts stay on the studio side. */
export async function getProjectDecisions(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const rows = await getDb()
    .select()
    .from(decisionRecords)
    .where(and(eq(decisionRecords.engagementId, engagementId), eq(decisionRecords.status, "published")))
    .orderBy(desc(decisionRecords.decidedAt));
  return { engagement, decisions: rows };
}

/**
 * The handbook: studio-wide published articles plus the ones published for this
 * engagement. Internal notes are never selected.
 */
export async function getClientHandbook(clientId: string) {
  if (!isUuid(clientId)) return null;
  const ids = await accessibleEngagementIds(clientId);
  const rows = await getDb()
    .select({
      id: knowledgeArticles.id,
      slug: knowledgeArticles.slug,
      title: knowledgeArticles.title,
      category: knowledgeArticles.category,
      body: knowledgeArticles.body,
      updatedAt: knowledgeArticles.updatedAt,
      engagementId: knowledgeArticles.engagementId,
    })
    .from(knowledgeArticles)
    .where(
      and(
        eq(knowledgeArticles.status, "published"),
        ids.length
          ? sql`(${knowledgeArticles.engagementId} is null or ${knowledgeArticles.engagementId} in (${sql.join(
              ids.map((id) => sql`${id}`),
              sql`, `
            )}))`
          : isNull(knowledgeArticles.engagementId)
      )
    )
    .orderBy(asc(knowledgeArticles.category), asc(knowledgeArticles.title));
  return { articles: rows, engagementIds: ids };
}

/** The handover checklist for one project. */
export async function getProjectHandover(clientId: string, engagementId: string) {
  const engagement = await accessibleEngagement(clientId, engagementId);
  if (!engagement) return null;
  const rows = await getDb()
    .select()
    .from(handoverItems)
    .where(eq(handoverItems.engagementId, engagementId))
    .orderBy(asc(handoverItems.position));
  return { engagement, items: rows };
}

// A project link must still be visible to its recipient after membership changes.
export function permittedNotice(clientId: string) {
  return and(
    eq(clientNotifications.clientId, clientId),
    sql`(${clientNotifications.href} is null or ${clientNotifications.href} not like '/workspace/requests/%' or exists(select 1 from submissions ss where ss.client_id=${clientId} and ss.id::text=split_part(split_part(split_part(${clientNotifications.href},'/',4),'#',1),'?',1) and ${permittedThread(clientId,sql`ss.id`)}))`,
    sql`(
    ${clientNotifications.href} is null or ${clientNotifications.href} not like '/workspace/projects/%' or exists (
      select 1 from engagements e
      join client_memberships m on m.organization_id = e.organization_id and m.status = 'active'
      join engagement_participants p on p.engagement_id=e.id and p.client_id=m.client_id
      where m.client_id=${clientId} and e.visibility='published'
        and e.id::text=split_part(split_part(${clientNotifications.href},'/',4),'#',1)
    ))`
  );
}

/** Unread notifications, newest first. */
export async function listClientNotifications(clientId: string, limit = 50,before?:string) {
  if (!isUuid(clientId)) return [];
  return getDb()
    .select()
    .from(clientNotifications)
    .where(and(permittedNotice(clientId),before?sql`(${clientNotifications.createdAt},${clientNotifications.id}) < (select prior.created_at,prior.id from client_notifications prior where prior.id=${before} and prior.client_id=${clientId})`:undefined))
    .orderBy(desc(clientNotifications.createdAt),desc(clientNotifications.id))
    .limit(limit);
}

/** A single deliverable version, only when its project is the client's. */
export async function getClientDeliverableVersion(clientId: string, versionId: string) {
  if (!isUuid(clientId) || !isUuid(versionId)) return null;
  const [row] = await getDb()
    .select({
      version: deliverableVersions,
      deliverable: deliverables,
      engagementId: deliverables.engagementId,
    })
    .from(deliverableVersions)
    .innerJoin(deliverables, eq(deliverables.id, deliverableVersions.deliverableId))
    .where(and(eq(deliverableVersions.id, versionId), visibleVersion))
    .limit(1);
  if (!row) return null;
  const engagement = await accessibleEngagement(clientId, row.engagementId);
  if (!engagement) return null;
  return { ...row, engagement };
}

export { workspaceClients };

/** When the client last opened the workspace, for the visit window. */
export async function getClientLastSeen(clientId: string): Promise<Date | null> {
  if (!isUuid(clientId)) return null;
  const [row] = await getDb()
    .select({ lastSeenAt: workspaceClients.lastSeenAt })
    .from(workspaceClients)
    .where(eq(workspaceClients.id, clientId))
    .limit(1);
  return row?.lastSeenAt ?? null;
}

/** The notification centre for the client, with the unread count. */
export async function getNotificationCentre(clientId: string) {
  const rows = await listClientNotifications(clientId, 100);
  return { notifications: rows, unread: rows.filter((row) => !row.readAt).length };
}

/** Unread notification count, for the navigation badge. */
export async function clientUnreadNotifications(clientId: string): Promise<number> {
  if (!isUuid(clientId)) return 0;
  const result = await getDb().execute(
    sql`select count(*)::int as n from client_notifications where ${permittedNotice(clientId)} and read_at is null`
  );
  const rows = await rowsOf<{ n: number | string }>(Promise.resolve(result));
  return Number(rows[0]?.n ?? 0);
}
