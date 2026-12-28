import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  engagementParticipants,
  engagementRequests,
  engagements,
} from "@/lib/db/schema";

/**
 * Client authorization for the platform.
 *
 * The rule, in one place: a client may read an engagement only when
 *
 *   1. the client holds an ACTIVE membership in the engagement's organization,
 *   2. the client has an explicit participant row on the engagement, and
 *   3. the engagement is published to clients.
 *
 * Every function here puts that rule in the SQL. No caller receives a broad
 * result set and filters it afterwards, so an unauthorized row cannot leak into
 * a template by accident.
 *
 * Staff (the studio) is not restricted by these functions: the studio owns the
 * data. Staff authorization is the admin session guard in `src/proxy.ts`.
 */

/** A short, stable, client-facing reference. Not a database id. */
export function engagementReference(id: string): string {
  return "BP-" + id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

const activeMembership = and(
  eq(clientMemberships.status, "active"),
);

/**
 * One engagement, only if this client may read it. Returns null otherwise, which
 * is what a page turns into a 404 rather than a 403: the engagement is not
 * confirmed to exist for this client.
 */
export async function accessibleEngagement(clientId: string, engagementId: string) {
  if (!isUuid(clientId) || !isUuid(engagementId)) return null;
  const [row] = await getDb()
    .select({
      id: engagements.id,
      organizationId: engagements.organizationId,
      name: engagements.name,
      summary: engagements.summary,
      timeZone: engagements.timeZone,
      coverId: sql<string | null>`(select d.id from project_documents d
        where d.id = engagements.cover_id and d.engagement_id = engagements.id
          and d.status = 'available' and d.mime_type in ('image/png','image/jpeg','image/webp'))`,
      stage: engagements.stage,
      visibility: engagements.visibility,
      startAt: engagements.startAt,
      targetAt: engagements.targetAt,
      completedAt: engagements.completedAt,
      createdAt: engagements.createdAt,
      organizationName: clientOrganizations.name,
      participantRole: engagementParticipants.role,
    })
    .from(engagements)
    .innerJoin(
      clientMemberships,
      and(
        eq(clientMemberships.organizationId, engagements.organizationId),
        eq(clientMemberships.clientId, clientId),
        activeMembership,
      ),
    )
    .innerJoin(
      engagementParticipants,
      and(
        eq(engagementParticipants.engagementId, engagements.id),
        eq(engagementParticipants.clientId, clientId),
      ),
    )
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .where(and(eq(engagements.id, engagementId), eq(engagements.visibility, "published")))
    .limit(1);
  return row ?? null;
}

/** Every engagement this client may read, newest position first. */
export async function listAccessibleEngagements(clientId: string) {
  if (!isUuid(clientId)) return [];
  return getDb()
    .select({
      id: engagements.id,
      organizationId: engagements.organizationId,
      name: engagements.name,
      summary: engagements.summary,
      timeZone: engagements.timeZone,
      coverId: sql<string | null>`(select d.id from project_documents d
        where d.id = engagements.cover_id and d.engagement_id = engagements.id
          and d.status = 'available' and d.mime_type in ('image/png','image/jpeg','image/webp'))`,
      stage: engagements.stage,
      startAt: engagements.startAt,
      targetAt: engagements.targetAt,
      completedAt: engagements.completedAt,
      position: engagements.position,
      organizationName: clientOrganizations.name,
      participantRole: engagementParticipants.role,
    })
    .from(engagements)
    .innerJoin(
      clientMemberships,
      and(
        eq(clientMemberships.organizationId, engagements.organizationId),
        eq(clientMemberships.clientId, clientId),
        activeMembership,
      ),
    )
    .innerJoin(
      engagementParticipants,
      and(
        eq(engagementParticipants.engagementId, engagements.id),
        eq(engagementParticipants.clientId, clientId),
      ),
    )
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .where(eq(engagements.visibility, "published"))
    .orderBy(asc(engagements.position), desc(engagements.createdAt));
}

/** The ids of every engagement a client may read. Use to scope child queries. */
export async function accessibleEngagementIds(clientId: string): Promise<string[]> {
  const rows = await listAccessibleEngagements(clientId);
  return rows.map((row) => row.id);
}

/**
 * True when this client may read this engagement. The same rule as
 * `accessibleEngagement`, without selecting the row. Use it in write paths.
 */
export async function canAccessEngagement(clientId: string, engagementId: string): Promise<boolean> {
  const row = await accessibleEngagement(clientId, engagementId);
  return row !== null;
}

/** Organizations this client is an active member of. */
export async function listClientOrganizations(clientId: string) {
  if (!isUuid(clientId)) return [];
  return getDb()
    .select({
      id: clientOrganizations.id,
      name: clientOrganizations.name,
      role: clientMemberships.role,
      since: clientMemberships.acceptedAt,
    })
    .from(clientMemberships)
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, clientMemberships.organizationId))
    .where(and(eq(clientMemberships.clientId, clientId), activeMembership))
    .orderBy(asc(clientOrganizations.name));
}

/** Engagements that reference one of this client's enquiries. */
export async function listEngagementsForSubmission(clientId: string, submissionId: string) {
  if (!isUuid(clientId) || !isUuid(submissionId)) return [];
  return getDb()
    .select({ id: engagements.id, name: engagements.name, stage: engagements.stage })
    .from(engagementRequests)
    .innerJoin(engagements, eq(engagements.id, engagementRequests.engagementId))
    .where(and(eq(engagementRequests.submissionId, submissionId), eq(engagementRequests.clientId, clientId),
      inArray(engagements.id, await accessibleEngagementIds(clientId))))
    .orderBy(asc(engagements.position));
}

/** All engagement ids, for staff-side bulk queries. Studio only. */
export async function listEngagementIds(limit = 500): Promise<string[]> {
  const rows = await getDb().select({ id: engagements.id }).from(engagements).orderBy(desc(engagements.createdAt)).limit(limit);
  return rows.map((row) => row.id);
}

/**
 * Staff-side: one engagement with its organization, for the operations desk.
 * Internal engagements are visible here; clients never see them.
 */
export async function getEngagementForStaff(engagementId: string) {
  if (!isUuid(engagementId)) return null;
  const [row] = await getDb()
    .select({
      id: engagements.id,
      organizationId: engagements.organizationId,
      organizationName: clientOrganizations.name,
      name: engagements.name,
      summary: engagements.summary,
      timeZone: engagements.timeZone,
      coverId: sql<string | null>`(select d.id from project_documents d
        where d.id = engagements.cover_id and d.engagement_id = engagements.id
          and d.status = 'available' and d.mime_type in ('image/png','image/jpeg','image/webp'))`,
      stage: engagements.stage,
      visibility: engagements.visibility,
      keptProjectRef: engagements.keptProjectRef,
      startAt: engagements.startAt,
      targetAt: engagements.targetAt,
      completedAt: engagements.completedAt,
      position: engagements.position,
      createdAt: engagements.createdAt,
      updatedAt: engagements.updatedAt,
    })
    .from(engagements)
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .where(eq(engagements.id, engagementId))
    .limit(1);
  return row ?? null;
}

/** Studio only: every engagement, newest first. */
export async function listEngagementsForStaff() {
  return getDb()
    .select({
      id: engagements.id,
      organizationId: engagements.organizationId,
      organizationName: clientOrganizations.name,
      name: engagements.name,
      stage: engagements.stage,
      visibility: engagements.visibility,
      keptProjectRef: engagements.keptProjectRef,
      targetAt: engagements.targetAt,
      createdAt: engagements.createdAt,
      participantCount: sql<number>`(
        select count(*)::int from engagement_participants
        where engagement_participants.engagement_id = engagements.id
      )`,
    })
    .from(engagements)
    .innerJoin(clientOrganizations, eq(clientOrganizations.id, engagements.organizationId))
    .orderBy(asc(engagements.position), desc(engagements.createdAt));
}

/** Studio only: the clients who participate in an engagement. */
export async function listEngagementParticipants(engagementId: string) {
  if (!isUuid(engagementId)) return [];
  return getDb()
    .select({
      clientId: engagementParticipants.clientId,
      role: engagementParticipants.role,
      createdAt: engagementParticipants.createdAt,
      email: sql<string>`(select email from workspace_clients where workspace_clients.id = engagement_participants.client_id)`,
      displayName: sql<string | null>`(select display_name from workspace_clients where workspace_clients.id = engagement_participants.client_id)`,
      membershipStatus: sql<string>`(
        select status from client_memberships
        where client_memberships.client_id = engagement_participants.client_id
          and client_memberships.organization_id = engagements.organization_id
        limit 1
      )`,
    })
    .from(engagementParticipants)
    .innerJoin(engagements, eq(engagements.id, engagementParticipants.engagementId))
    .where(eq(engagementParticipants.engagementId, engagementId))
    .orderBy(asc(engagementParticipants.createdAt));
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}

/** Guard for a list of ids: drops anything that is not a uuid. */
export function uuids(values: readonly string[]): string[] {
  return values.filter(isUuid);
}

/** True when every id in the list exists as an engagement the client may read. */
export async function allAccessible(clientId: string, engagementIds: readonly string[]): Promise<boolean> {
  const clean = uuids(engagementIds);
  if (clean.length !== engagementIds.length || clean.length === 0) return false;
  const allowed = new Set(await accessibleEngagementIds(clientId));
  return clean.every((id) => allowed.has(id));
}

/** Ids of a client's accessible engagements, intersected with a candidate list. */
export async function intersectAccessible(clientId: string, candidateIds: readonly string[]): Promise<string[]> {
  const clean = uuids(candidateIds);
  if (!clean.length) return [];
  const allowed = new Set(await accessibleEngagementIds(clientId));
  return clean.filter((id) => allowed.has(id));
}

/** Used by tests and by the admin to confirm the rule holds for a pair. */
export async function accessReason(clientId: string, engagementId: string): Promise<string> {
  if (!isUuid(clientId) || !isUuid(engagementId)) return "invalid identifier";
  const [row] = await getDb()
    .select({
      visibility: engagements.visibility,
      membership: clientMemberships.status,
      participant: engagementParticipants.clientId,
    })
    .from(engagements)
    .leftJoin(
      clientMemberships,
      and(
        eq(clientMemberships.organizationId, engagements.organizationId),
        eq(clientMemberships.clientId, clientId),
      ),
    )
    .leftJoin(
      engagementParticipants,
      and(
        eq(engagementParticipants.engagementId, engagements.id),
        eq(engagementParticipants.clientId, clientId),
      ),
    )
    .where(eq(engagements.id, engagementId))
    .limit(1);
  if (!row) return "no such engagement";
  if (row.visibility !== "published") return "engagement is internal";
  if (row.membership !== "active") return `membership is ${row.membership ?? "missing"}`;
  if (!row.participant) return "not a participant";
  return "allowed";
}

export { inArray };
