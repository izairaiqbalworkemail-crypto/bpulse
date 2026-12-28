import { customerAddress } from "@/lib/platform/record-scope";
import { cache } from "react";
import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientNotifications,
  clientOrganizations,
  deliverableVersions,
  deliverables,
  decisionRecords,
  engagementEngineers,
  engagementParticipants,
  engagementRequests,
  engagements,
  handoverItems,
  knowledgeArticles,
  milestones,
  projectDocuments,
  projectUpdates,
  submissionLead,
  clientConversations,
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import { isUuid } from "./access";

/** Studio-side read models. Staff may see internal rows; clients never do. */

export type ClientRow = {
  id: string;
  email: string;
  displayName: string | null;
  verifiedAt: Date | null;
  createdAt: Date | null;
  organization: string | null;
  engagementCount: number;
  requestCount: number;
};

export async function listClients(): Promise<ClientRow[]> {
  const rows = await getDb()
    .select({
      id: workspaceClients.id,
      email: workspaceClients.email,
      displayName: workspaceClients.displayName,
      verifiedAt: workspaceClients.verifiedAt,
      createdAt: workspaceClients.createdAt,
      organization: sql<string | null>`(
        select o.name from client_memberships m
        join client_organizations o on o.id = m.organization_id
        where m.client_id = workspace_clients.id
        order by case when m.role = 'owner' then 0 else 1 end, o.name
        limit 1
      )`,
      engagementCount: sql<number>`(
        select count(*)::int from engagement_participants p where p.client_id = workspace_clients.id
      )`,
      requestCount: sql<number>`(
        select count(*)::int from submissions s where s.client_id = workspace_clients.id
      )`,
    })
    .from(workspaceClients)
    .where(customerAddress(workspaceClients.email))
    .orderBy(desc(workspaceClients.createdAt))
    .limit(500);
  return rows.map((row) => ({ ...row, engagementCount: Number(row.engagementCount), requestCount: Number(row.requestCount) }));
}

export async function getClientRecord(clientId: string) {
  if (!isUuid(clientId)) return null;
  const [client] = await getDb()
    .select()
    .from(workspaceClients)
    .where(and(eq(workspaceClients.id, clientId), customerAddress(workspaceClients.email)))
    .limit(1);
  if (!client) return null;

  const [memberships, requests, notifications, participantRows] = await Promise.all([
    getDb()
      .select({
        organizationId: clientOrganizations.id,
        organizationName: clientOrganizations.name,
        role: clientMemberships.role,
        status: clientMemberships.status,
        since: clientMemberships.acceptedAt,
      })
      .from(clientMemberships)
      .innerJoin(clientOrganizations, eq(clientOrganizations.id, clientMemberships.organizationId))
      .where(eq(clientMemberships.clientId, clientId)),
    getDb()
      .select({
        id: submissions.id,
        createdAt: submissions.createdAt,
        type: submissions.type,
        status: submissions.status,
        outcome: submissions.outcome,
        conversation: clientConversations.submissionId,
        qualification: submissionLead.qualification,
        owner: submissionLead.owner,
      })
      .from(submissions)
      .leftJoin(submissionLead, eq(submissionLead.submissionId, submissions.id))
      .leftJoin(clientConversations, and(eq(clientConversations.submissionId,submissions.id),eq(clientConversations.clientId,clientId)))
      .where(eq(submissions.clientId, clientId))
      .orderBy(desc(submissions.createdAt))
      .limit(50),
    getDb()
      .select()
      .from(clientNotifications)
      .where(eq(clientNotifications.clientId, clientId))
      .orderBy(desc(clientNotifications.createdAt))
      .limit(30),
    getDb()
      .select({
        engagementId: engagements.id,
        name: engagements.name,
        stage: engagements.stage,
        visibility: engagements.visibility,
        role: engagementParticipants.role,
      })
      .from(engagementParticipants)
      .innerJoin(engagements, eq(engagements.id, engagementParticipants.engagementId))
      .where(eq(engagementParticipants.clientId, clientId)),
  ]);

  return { client, memberships, requests, notifications, engagements: participantRows };
}

export async function listProjectRows() {
  const rows = await getDb()
    .select({
      id: engagements.id,
      name: engagements.name,
      stage: engagements.stage,
      visibility: engagements.visibility,
      organizationName: clientOrganizations.name,
      targetAt: engagements.targetAt,
      createdAt: engagements.createdAt,
      participants: sql<number>`(select count(*)::int from engagement_participants where engagement_id = engagements.id)`,
      updates: sql<number>`(select count(*)::int from project_updates where engagement_id = engagements.id and status in ('published','corrected'))`,
      ready: sql<number>`(select count(*)::int from deliverables where engagement_id = engagements.id and status = 'ready')`,
      openMilestones: sql<number>`(select count(*)::int from milestones where engagement_id = engagements.id and status <> 'completed')`,
    })
    .from(engagements)
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .orderBy(desc(engagements.createdAt))
    .limit(300);
  return rows.map((row) => ({
    ...row,
    participants: Number(row.participants),
    updates: Number(row.updates),
    ready: Number(row.ready),
    openMilestones: Number(row.openMilestones),
  }));
}

export const getProjectAdmin = cache(async function getProjectAdmin(engagementId: string) {
  if (!isUuid(engagementId)) return null;
  const [engagement] = await getDb()
    .select({
      id: engagements.id,
      organizationId: engagements.organizationId,
      organizationName: clientOrganizations.name,
      name: engagements.name,
      summary: engagements.summary,
      coverId: engagements.coverId,
      timeZone: engagements.timeZone,
      stage: engagements.stage,
      visibility: engagements.visibility,
      keptProjectRef: engagements.keptProjectRef,
      startAt: engagements.startAt,
      targetAt: engagements.targetAt,
      completedAt: engagements.completedAt,
      createdAt: engagements.createdAt,
    })
    .from(engagements)
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .where(eq(engagements.id, engagementId))
    .limit(1);
  if (!engagement) return null;

  const [people, engineers, milestoneRows, updateRows, deliverableRows, documentRows, decisionRows, articleRows, handoverRows, requests] =
    await Promise.all([
      getDb()
        .select({
          clientId: engagementParticipants.clientId,
          role: engagementParticipants.role,
          email: workspaceClients.email,
          displayName: workspaceClients.displayName,
          verifiedAt: workspaceClients.verifiedAt,
        })
        .from(engagementParticipants)
        .innerJoin(workspaceClients, eq(workspaceClients.id, engagementParticipants.clientId))
        .where(eq(engagementParticipants.engagementId, engagementId)),
      getDb().select().from(engagementEngineers).where(eq(engagementEngineers.engagementId, engagementId)).orderBy(engagementEngineers.position),
      getDb().select().from(milestones).where(eq(milestones.engagementId, engagementId)).orderBy(milestones.position, milestones.targetAt),
      getDb().select().from(projectUpdates).where(eq(projectUpdates.engagementId, engagementId)).orderBy(desc(projectUpdates.createdAt)).limit(100),
      getDb().select().from(deliverables).where(eq(deliverables.engagementId, engagementId)).orderBy(deliverables.position, desc(deliverables.createdAt)),
      getDb().select().from(projectDocuments).where(eq(projectDocuments.engagementId, engagementId)).orderBy(desc(projectDocuments.createdAt)),
      getDb().select().from(decisionRecords).where(eq(decisionRecords.engagementId, engagementId)).orderBy(desc(decisionRecords.decidedAt)),
      getDb().select().from(knowledgeArticles).where(eq(knowledgeArticles.engagementId, engagementId)).orderBy(desc(knowledgeArticles.updatedAt)),
      getDb().select().from(handoverItems).where(eq(handoverItems.engagementId, engagementId)).orderBy(handoverItems.position),
      getDb()
        .select({
          submissionId: engagementRequests.submissionId,
          createdAt: engagementRequests.createdAt,
          type: submissions.type,
          status: submissions.status,
          outcome: submissions.outcome,
        })
        .from(engagementRequests)
        .innerJoin(submissions, eq(submissions.id, engagementRequests.submissionId))
        .where(eq(engagementRequests.engagementId, engagementId)),
    ]);

  const versionRows = deliverableRows.length
    ? await getDb()
        .select()
        .from(deliverableVersions)
        .where(inArray(deliverableVersions.deliverableId, deliverableRows.map((row) => row.id)))
        .orderBy(desc(deliverableVersions.version))
    : [];

  return {
    engagement,
    people,
    engineers,
    milestones: milestoneRows,
    updates: updateRows,
    deliverables: deliverableRows,
    versions: versionRows,
    documents: documentRows,
    decisions: decisionRows,
    articles: articleRows,
    handover: handoverRows,
    requests,
  };
});

export async function listUpdateQueue() {
  return getDb()
    .select({
      id: projectUpdates.id,
      engagementId: projectUpdates.engagementId,
      engagementName: engagements.name,
      title: projectUpdates.title,
      status: projectUpdates.status,
      version: projectUpdates.version,
      engineerName: projectUpdates.engineerName,
      publishedAt: projectUpdates.publishedAt,
      createdAt: projectUpdates.createdAt,
    })
    .from(projectUpdates)
    .innerJoin(engagements, eq(engagements.id, projectUpdates.engagementId))
    .orderBy(desc(projectUpdates.createdAt))
    .limit(200);
}

export async function listDeliverableQueue() {
  const rows = await getDb()
    .select({
      id: deliverables.id,
      engagementId: deliverables.engagementId,
      engagementName: engagements.name,
      title: deliverables.title,
      status: deliverables.status,
      updatedAt: deliverables.updatedAt,
    })
    .from(deliverables)
    .innerJoin(engagements, eq(engagements.id, deliverables.engagementId))
    .orderBy(desc(deliverables.updatedAt))
    .limit(200);

  const ids = rows.map((row) => row.id);
  const versions = ids.length
    ? await getDb()
        .select({
          deliverableId: deliverableVersions.deliverableId,
          version: deliverableVersions.version,
          status: deliverableVersions.status,
          submittedAt: deliverableVersions.submittedAt,
        })
        .from(deliverableVersions)
        .where(inArray(deliverableVersions.deliverableId, ids))
        .orderBy(desc(deliverableVersions.version))
    : [];
  return rows.map((row) => ({
    ...row,
    current: versions.find((version) => version.deliverableId === row.id) ?? null,
  }));
}

/** Candidates for the "create a project from this enquiry" picker. */
export async function listUnlinkedSubmissions() {
  return getDb()
    .select({
      id: submissions.id,
      createdAt: submissions.createdAt,
      type: submissions.type,
      email: submissions.email,
      outcome: submissions.outcome,
      clientId: submissions.clientId,
      engagementId: engagementRequests.engagementId,
    })
    .from(submissions)
    .leftJoin(engagementRequests, eq(engagementRequests.submissionId, submissions.id))
    .where(and(customerAddress(submissions.email), sql`${engagementRequests.submissionId} is null`, sql`${submissions.clientId} is not null`))
    .orderBy(desc(submissions.createdAt))
    .limit(50);
}

export async function listOrganizations() {
  return getDb()
    .select({
      id: clientOrganizations.id,
      name: clientOrganizations.name,
      members: sql<number>`(select count(*)::int from client_memberships where organization_id = client_organizations.id)`,
    })
    .from(clientOrganizations)
    .orderBy(clientOrganizations.name);
}

void and;
