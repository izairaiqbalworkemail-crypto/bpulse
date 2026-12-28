"use server";

import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { getDb } from "@/lib/db";
import {
  clientMemberships,
  clientOrganizations,
  clientNotifications,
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
  submissions,
  workspaceClients,
} from "@/lib/db/schema";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";
import { recordAuditEvent } from "@/lib/security/audit-log";
import { extractClientIp } from "@/lib/security/studio-auth";
import { notifyEngagement, notifyClients } from "./notify";

/**
 * Studio-side write actions for the client platform.
 *
 * Every action requires a studio session, validates its input, writes inside a
 * transaction where more than one row changes, and records an audit event.
 * Client-visible publication is always an explicit second action: writing a
 * draft never reaches a client.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Outcome = { ok: true; id?: string; message?: string } | { ok: false; error: string };

async function session() {
  const cookie = (await headers()).get("cookie") ?? null;
  return readSessionFromCookieHeader(cookie);
}

async function audit(actor: string, action: string, target: string, metadata?: Record<string, unknown>) {
  const ip = extractClientIp(await headers());
  await recordAuditEvent({ actor, action, target, ip, metadata });
}

const text = (value: unknown, max = 4000): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
};

const required = (value: unknown, max = 200): string | null => {
  const clean = text(value, max);
  return clean && clean.length >= 2 ? clean : null;
};

const dateOrNull = (value: unknown): Date | null => {
  if (typeof value !== "string" || !value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

function refresh(engagementId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/projects");
  revalidatePath("/admin/projects/" + engagementId);
  revalidatePath("/admin/updates");
  revalidatePath("/admin/deliverables");
  revalidatePath("/workspace");
  revalidatePath("/workspace/projects/" + engagementId);
}

/* ── Engagements ─────────────────────────────────────────────── */

export async function createEngagement(input: {
  submissionId?: string;
  organizationName: string;
  name: string;
  summary?: string;
  stage?: string;
  keptProjectRef?: string;
  visibility?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };

  const organizationName = required(input.organizationName, 120);
  const name = required(input.name, 160);
  if (!organizationName) return { ok: false, error: "Give the client organization a name." };
  if (!name) return { ok: false, error: "Give the project a name." };

  const stage = ["scoping", "active", "paused", "completed", "archived"].includes(input.stage ?? "")
    ? input.stage!
    : "scoping";
  const visibility = input.visibility === "internal" ? "internal" : "published";

  const engagementId = await getDb().transaction(async (tx) => {
    let organizationId: string | null = null;
    if (input.submissionId && UUID.test(input.submissionId)) {
      const [submission] = await tx
        .select({ clientId: submissions.clientId })
        .from(submissions)
        .where(eq(submissions.id, input.submissionId))
        .limit(1);
      if (submission?.clientId) {
        // Reuse the organization the client already owns, if any.
        const [existing] = await tx
          .select({ organizationId: clientMemberships.organizationId })
          .from(clientMemberships)
          .where(and(eq(clientMemberships.clientId, submission.clientId), eq(clientMemberships.role, "owner")))
          .limit(1);
        organizationId = existing?.organizationId ?? null;
      }
    }

    if (!organizationId) {
      const [org] = await tx.insert(clientOrganizations).values({ name: organizationName }).returning({ id: clientOrganizations.id });
      organizationId = org?.id ?? null;
    }
    if (!organizationId) throw new Error("Could not create the client organization.");

    const [engagement] = await tx
      .insert(engagements)
      .values({
        organizationId,
        name,
        summary: text(input.summary, 600),
        stage,
        visibility,
        keptProjectRef: text(input.keptProjectRef, 120),
      })
      .returning({ id: engagements.id });
    if (!engagement) throw new Error("Could not create the project.");

    // The enquiry's client becomes the owner participant, and is linked to the
    // project so the request appears in the workroom.
    if (input.submissionId && UUID.test(input.submissionId)) {
      const [submission] = await tx
        .select({ clientId: submissions.clientId })
        .from(submissions)
        .where(eq(submissions.id, input.submissionId))
        .limit(1);
      if (submission?.clientId) {
        await tx
          .insert(clientMemberships)
          .values({
            organizationId: organizationId,
            clientId: submission.clientId,
            role: "owner",
            status: "active",
            invitedBy: actor.email,
            invitedAt: new Date(),
            acceptedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [clientMemberships.organizationId, clientMemberships.clientId],
            set: { status: "active", role: "owner", acceptedAt: new Date() },
          });
        await tx
          .insert(engagementParticipants)
          .values({ engagementId: engagement.id, clientId: submission.clientId, role: "owner" })
          .onConflictDoNothing();
        await tx
          .insert(engagementRequests)
          .values({ engagementId: engagement.id, submissionId: input.submissionId, clientId: submission.clientId })
          .onConflictDoNothing();
        await tx
          .insert(submissionLead)
          .values({ submissionId: input.submissionId, owner: actor.email, qualification: "qualified" })
          .onConflictDoUpdate({
            target: submissionLead.submissionId,
            set: { owner: actor.email, qualification: "qualified", updatedAt: new Date(), updatedBy: actor.email },
          });
      }
    }

    return engagement.id;
  });

  await audit(actor.email, "admin.engagement.create", engagementId, { name, organizationName, stage, visibility });
  refresh(engagementId);
  return { ok: true, id: engagementId, message: "Project created." };
}

export async function updateEngagement(input: {
  engagementId: string;
  name?: string;
  summary?: string;
  stage?: string;
  visibility?: string;
  keptProjectRef?: string;
  targetAt?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) {
    const name = required(input.name, 160);
    if (!name) return { ok: false, error: "Give the project a name." };
    patch.name = name;
  }
  if (input.summary !== undefined) patch.summary = text(input.summary, 600);
  if (input.stage !== undefined) {
    if (!["scoping", "active", "paused", "completed", "archived"].includes(input.stage)) {
      return { ok: false, error: "Unknown stage." };
    }
    patch.stage = input.stage;
  }
  if (input.visibility !== undefined) {
    if (!["published", "internal"].includes(input.visibility)) {
      return { ok: false, error: "Unknown visibility." };
    }
    patch.visibility = input.visibility;
  }
  if (input.keptProjectRef !== undefined) patch.keptProjectRef = text(input.keptProjectRef, 120);
  if (input.targetAt !== undefined) patch.targetAt = dateOrNull(input.targetAt);

  await getDb().update(engagements).set(patch).where(eq(engagements.id, input.engagementId));
  await audit(actor.email, "admin.engagement.update", input.engagementId, patch);
  refresh(input.engagementId);
  return { ok: true, message: "Project updated." };
}

/** Explicitly invite a stakeholder. A membership is never granted by domain. */
export async function addParticipant(input: {
  engagementId: string;
  email: string;
  role?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { ok: false, error: "Enter a valid email address." };
  }
  const role = ["owner", "member", "observer"].includes(input.role ?? "") ? input.role! : "member";

  const result = await getDb().transaction(async (tx) => {
    const [engagement] = await tx
      .select({ id: engagements.id, organizationId: engagements.organizationId })
      .from(engagements)
      .where(eq(engagements.id, input.engagementId))
      .limit(1);
    if (!engagement) return null;

    let [client] = await tx.select({ id: workspaceClients.id }).from(workspaceClients).where(eq(workspaceClients.email, email)).limit(1);
    if (!client) {
      [client] = await tx.insert(workspaceClients).values({ email }).returning({ id: workspaceClients.id });
    }
    if (!client) throw new Error("Could not create the client.");

    await tx
      .insert(clientMemberships)
      .values({
        organizationId: engagement.organizationId,
        clientId: client.id,
        role: role === "owner" ? "owner" : "member",
        status: "active",
        invitedBy: actor.email,
        invitedAt: new Date(),
        acceptedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [clientMemberships.organizationId, clientMemberships.clientId],
        set: { status: "active", role: role === "owner" ? "owner" : "member", acceptedAt: new Date() },
      });

    await tx
      .insert(engagementParticipants)
      .values({ engagementId: engagement.id, clientId: client.id, role })
      .onConflictDoUpdate({ target: [engagementParticipants.engagementId, engagementParticipants.clientId], set: { role } });

    return client.id;
  });

  if (!result) return { ok: false, error: "Project not found." };
  await notifyClients([result], {
    kind: "account",
    title: "You have been added to a project",
    body: "The studio added you to a project in your workspace. Sign in to see it.",
    href: "/workspace/projects",
    essential: true,
  });
  await audit(actor.email, "admin.participant.add", input.engagementId, { email, role });
  refresh(input.engagementId);
  return { ok: true, message: "Added. They can sign in to see the project." };
}

export async function removeParticipant(input: { engagementId: string; clientId: string }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId) || !UUID.test(input.clientId)) {
    return { ok: false, error: "Invalid request." };
  }
  await getDb()
    .delete(engagementParticipants)
    .where(and(eq(engagementParticipants.engagementId, input.engagementId), eq(engagementParticipants.clientId, input.clientId)));
  await audit(actor.email, "admin.participant.remove", input.engagementId, { clientId: input.clientId });
  refresh(input.engagementId);
  return { ok: true, message: "Removed from the project." };
}

export async function setEngineers(input: { engagementId: string; names: string[] }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const names = (Array.isArray(input.names) ? input.names : [])
    .map((name) => (typeof name === "string" ? name.trim().slice(0, 120) : ""))
    .filter(Boolean)
    .slice(0, 8);

  await getDb().transaction(async (tx) => {
    await tx.delete(engagementEngineers).where(eq(engagementEngineers.engagementId, input.engagementId));
    for (const [index, name] of names.entries()) {
      await tx.insert(engagementEngineers).values({
        engagementId: input.engagementId,
        name,
        role: "engineer",
        position: index,
      });
    }
  });
  await audit(actor.email, "admin.engagement.engineers", input.engagementId, { names });
  refresh(input.engagementId);
  return { ok: true, message: "Engineers updated." };
}

/* ── Milestones ──────────────────────────────────────────────── */

export async function saveMilestone(input: {
  engagementId: string;
  id?: string;
  title: string;
  detail?: string;
  status?: string;
  targetAt?: string;
  ownerName?: string;
  dependency?: string;
  isEstimate?: boolean;
  position?: number;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const title = required(input.title, 160);
  if (!title) return { ok: false, error: "Give the milestone a title." };
  const status = ["planned", "active", "awaiting_review", "completed", "blocked"].includes(input.status ?? "")
    ? input.status!
    : "planned";

  const values = {
    title,
    detail: text(input.detail, 2000),
    status,
    targetAt: dateOrNull(input.targetAt),
    completedAt: status === "completed" ? new Date() : null,
    ownerName: text(input.ownerName, 120),
    dependency: text(input.dependency, 400),
    isEstimate: Boolean(input.isEstimate),
    position: Number.isFinite(input.position) ? Number(input.position) : 0,
    updatedAt: new Date(),
  };

  let id = input.id ?? null;
  if (id && UUID.test(id)) {
    await getDb().update(milestones).set(values).where(and(eq(milestones.id, id), eq(milestones.engagementId, input.engagementId)));
  } else {
    const [row] = await getDb()
      .insert(milestones)
      .values({ engagementId: input.engagementId, ...values })
      .returning({ id: milestones.id });
    id = row?.id ?? null;
  }

  await audit(actor.email, "admin.milestone.save", id ?? input.engagementId, { status, title });
  if (status === "awaiting_review") {
    await notifyEngagement(input.engagementId, {
      kind: "milestone",
      title: "A milestone is waiting for your review",
      body: `${title} is ready for you to review.`,
      href: `/workspace/projects/${input.engagementId}/roadmap`,
    });
  }
  refresh(input.engagementId);
  return { ok: true, id: id ?? undefined, message: "Milestone saved." };
}

/* ── Updates ─────────────────────────────────────────────────── */

export async function saveUpdate(input: {
  engagementId: string;
  id?: string;
  title: string;
  changed: string;
  whyItMatters?: string;
  clientCanTest?: string;
  technicalNote?: string;
  evidenceUrl?: string;
  engineerName?: string;
  nextStep?: string;
  status?: string;
  keptUpdateRef?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const title = required(input.title, 160);
  const changed = required(input.changed, 4000);
  if (!title) return { ok: false, error: "Give the update a title." };
  if (!changed) return { ok: false, error: "Say what changed." };

  const status = ["draft", "review"].includes(input.status ?? "") ? input.status! : "draft";

  const values = {
    title,
    changed,
    whyItMatters: text(input.whyItMatters, 1000),
    clientCanTest: text(input.clientCanTest, 1000),
    technicalNote: text(input.technicalNote, 4000),
    evidenceUrl: text(input.evidenceUrl, 400),
    engineerName: text(input.engineerName, 120),
    engineerSlug: null as string | null,
    nextStep: text(input.nextStep, 600),
    status,
    keptUpdateRef: text(input.keptUpdateRef, 160),
    createdBy: actor.email,
    updatedAt: new Date(),
  };

  let id = input.id ?? null;
  if (id && UUID.test(id)) {
    await getDb()
      .update(projectUpdates)
      .set(values)
      .where(and(eq(projectUpdates.id, id), eq(projectUpdates.engagementId, input.engagementId)));
  } else {
    const [row] = await getDb()
      .insert(projectUpdates)
      .values({ engagementId: input.engagementId, ...values })
      .returning({ id: projectUpdates.id });
    id = row?.id ?? null;
  }

  await audit(actor.email, "admin.update.save", id ?? input.engagementId, { status, title });
  refresh(input.engagementId);
  return { ok: true, id: id ?? undefined, message: status === "review" ? "Sent for review." : "Draft saved." };
}

/** The only path that makes an update visible to a client. */
export async function publishUpdate(input: { updateId: string }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.updateId)) return { ok: false, error: "Invalid update." };

  const [update] = await getDb()
    .select()
    .from(projectUpdates)
    .where(eq(projectUpdates.id, input.updateId))
    .limit(1);
  if (!update) return { ok: false, error: "Update not found." };
  if (update.status === "withdrawn") return { ok: false, error: "A withdrawn update cannot be published again." };
  if (!update.changed || !update.title) return { ok: false, error: "The update is incomplete." };

  await getDb()
    .update(projectUpdates)
    .set({
      status: update.status === "published" ? "corrected" : "published",
      version: update.status === "published" ? update.version + 1 : update.version,
      publishedAt: new Date(),
      withdrawnAt: null,
      updatedAt: new Date(),
    })
    .where(eq(projectUpdates.id, update.id));

  await notifyEngagement(update.engagementId, {
    kind: "update",
    title: update.title,
    body: update.changed.slice(0, 240),
    href: `/workspace/projects/${update.engagementId}/updates`,
  });

  await audit(actor.email, "admin.update.publish", update.id, { engagementId: update.engagementId });
  refresh(update.engagementId);
  return { ok: true, message: "Published to the client workspace." };
}

export async function withdrawUpdate(input: { updateId: string }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.updateId)) return { ok: false, error: "Invalid update." };
  await getDb()
    .update(projectUpdates)
    .set({ status: "withdrawn", withdrawnAt: new Date(), updatedAt: new Date() })
    .where(eq(projectUpdates.id, input.updateId));
  await audit(actor.email, "admin.update.withdraw", input.updateId);
  return { ok: true, message: "Withdrawn from the client workspace." };
}

/* ── Deliverables ────────────────────────────────────────────── */

export async function createDeliverable(input: {
  engagementId: string;
  title: string;
  summary?: string;
  milestoneId?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const title = required(input.title, 160);
  if (!title) return { ok: false, error: "Give the deliverable a title." };

  const [row] = await getDb()
    .insert(deliverables)
    .values({
      engagementId: input.engagementId,
      title,
      summary: text(input.summary, 1200),
      milestoneId: input.milestoneId && UUID.test(input.milestoneId) ? input.milestoneId : null,
      status: "draft",
    })
    .returning({ id: deliverables.id });
  await audit(actor.email, "admin.deliverable.create", row?.id ?? input.engagementId, { title });
  refresh(input.engagementId);
  return { ok: true, id: row?.id ?? undefined, message: "Deliverable created." };
}

/** Submit a new version and tell the client it is ready. */
export async function submitDeliverableVersion(input: {
  deliverableId: string;
  notes?: string;
  demoUrl?: string;
  fileIds?: string[];
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.deliverableId)) return { ok: false, error: "Invalid deliverable." };

  const result = await getDb().transaction(async (tx) => {
    const [deliverable] = await tx
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, input.deliverableId))
      .limit(1);
    if (!deliverable) return null;

    const [latest] = await tx
      .select({ version: deliverableVersions.version })
      .from(deliverableVersions)
      .where(eq(deliverableVersions.deliverableId, deliverable.id))
      .orderBy(desc(deliverableVersions.version))
      .limit(1);
    const version = (latest?.version ?? 0) + 1;

    const [row] = await tx
      .insert(deliverableVersions)
      .values({
        deliverableId: deliverable.id,
        version,
        notes: text(input.notes, 3000),
        demoUrl: text(input.demoUrl, 400),
        fileIds: Array.isArray(input.fileIds) ? input.fileIds.filter((id) => UUID.test(id)).slice(0, 20) : [],
        status: "submitted",
        submittedBy: actor.email,
        submittedAt: new Date(),
      })
      .returning({ id: deliverableVersions.id });

    await tx
      .update(deliverables)
      .set({ status: "ready", updatedAt: new Date() })
      .where(eq(deliverables.id, deliverable.id));

    return { versionId: row?.id ?? null, engagementId: deliverable.engagementId, title: deliverable.title, version };
  });

  if (!result) return { ok: false, error: "Deliverable not found." };
  await notifyEngagement(result.engagementId, {
    kind: "deliverable",
    title: `${result.title} is ready for review`,
    body: `Version ${result.version} is ready. Open the deliverable to review it and approve or request changes.`,
    href: `/workspace/projects/${result.engagementId}/deliverables`,
  });
  await audit(actor.email, "admin.deliverable.submit", result.versionId ?? input.deliverableId, {
    version: result.version,
  });
  refresh(result.engagementId);
  return { ok: true, id: result.versionId ?? undefined, message: `Version ${result.version} submitted for review.` };
}

/* ── Decisions and knowledge ─────────────────────────────────── */

export async function saveDecision(input: {
  engagementId: string;
  id?: string;
  decision: string;
  problem?: string;
  alternatives?: string;
  rationale?: string;
  impact?: string;
  tradeoffs?: string;
  ownerName?: string;
  decidedAt?: string;
  publish?: boolean;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const decision = required(input.decision, 240);
  if (!decision) return { ok: false, error: "Say what was decided." };

  const values = {
    decision,
    problem: text(input.problem, 2000),
    alternatives: text(input.alternatives, 2000),
    rationale: text(input.rationale, 2000),
    impact: text(input.impact, 1000),
    tradeoffs: text(input.tradeoffs, 1000),
    ownerName: text(input.ownerName, 120),
    decidedAt: dateOrNull(input.decidedAt) ?? new Date(),
    status: input.publish ? "published" : "draft",
    updatedAt: new Date(),
  };

  let id = input.id ?? null;
  if (id && UUID.test(id)) {
    await getDb().update(decisionRecords).set(values).where(and(eq(decisionRecords.id, id), eq(decisionRecords.engagementId, input.engagementId)));
  } else {
    const [row] = await getDb().insert(decisionRecords).values({ engagementId: input.engagementId, ...values }).returning({ id: decisionRecords.id });
    id = row?.id ?? null;
  }

  if (input.publish) {
    await notifyEngagement(input.engagementId, {
      kind: "decision",
      title: "A project decision was published",
      body: decision,
      href: `/workspace/projects/${input.engagementId}/decisions`,
    });
  }
  await audit(actor.email, "admin.decision.save", id ?? input.engagementId, { published: Boolean(input.publish) });
  refresh(input.engagementId);
  return { ok: true, id: id ?? undefined, message: input.publish ? "Decision published." : "Draft saved." };
}

export async function saveArticle(input: {
  engagementId?: string;
  id?: string;
  slug: string;
  title: string;
  category?: string;
  body: string;
  internalNote?: string;
  publish?: boolean;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  const title = required(input.title, 160);
  const body = required(input.body, 20000);
  const slug = (input.slug ?? "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  if (!title) return { ok: false, error: "Give the article a title." };
  if (!body) return { ok: false, error: "Write the article." };
  if (slug.length < 3) return { ok: false, error: "Give the article a slug of at least 3 characters." };

  const category = ["guide", "how_to", "reference", "release", "maintenance", "question"].includes(input.category ?? "")
    ? input.category!
    : "guide";
  const engagementId = input.engagementId && UUID.test(input.engagementId) ? input.engagementId : null;

  const values = {
    engagementId,
    slug,
    title,
    category,
    body,
    internalNote: text(input.internalNote, 4000),
    status: input.publish ? "published" : "draft",
    updatedBy: actor.email,
    updatedAt: new Date(),
  };

  let id = input.id ?? null;
  if (id && UUID.test(id)) {
    await getDb().update(knowledgeArticles).set(values).where(eq(knowledgeArticles.id, id));
  } else {
    const [row] = await getDb().insert(knowledgeArticles).values(values).returning({ id: knowledgeArticles.id });
    id = row?.id ?? null;
  }
  await audit(actor.email, "admin.knowledge.save", id ?? slug, { published: Boolean(input.publish), slug });
  if (engagementId) refresh(engagementId);
  revalidatePath("/admin/knowledge");
  return { ok: true, id: id ?? undefined, message: input.publish ? "Article published." : "Draft saved." };
}

/* ── Handover ────────────────────────────────────────────────── */

export async function saveHandoverItem(input: {
  engagementId: string;
  id?: string;
  area: string;
  label: string;
  ownerParty?: string;
  status?: string;
  instructions?: string;
  credentialRef?: string;
  position?: number;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  const label = required(input.label, 160);
  if (!label) return { ok: false, error: "Give the item a label." };
  const area = [
    "repository", "hosting", "domain", "accounts", "database", "documentation",
    "third_party", "deployment", "maintenance", "issues",
  ].includes(input.area) ? input.area : "documentation";
  const status = ["pending", "in_progress", "transferred", "not_applicable"].includes(input.status ?? "")
    ? input.status!
    : "pending";

  const values = {
    area,
    label,
    ownerParty: text(input.ownerParty, 160),
    status,
    instructions: text(input.instructions, 4000),
    credentialRef: text(input.credentialRef, 200),
    position: Number.isFinite(input.position) ? Number(input.position) : 0,
    updatedAt: new Date(),
  };

  let id = input.id ?? null;
  if (id && UUID.test(id)) {
    await getDb().update(handoverItems).set(values).where(and(eq(handoverItems.id, id), eq(handoverItems.engagementId, input.engagementId)));
  } else {
    const [row] = await getDb().insert(handoverItems).values({ engagementId: input.engagementId, ...values }).returning({ id: handoverItems.id });
    id = row?.id ?? null;
  }
  await audit(actor.email, "admin.handover.save", id ?? input.engagementId, { area, status });
  refresh(input.engagementId);
  return { ok: true, id: id ?? undefined, message: "Handover item saved." };
}

/* ── Clients ─────────────────────────────────────────────────── */

/** Link an existing enquiry to an engagement. */
export async function linkSubmission(input: { engagementId: string; submissionId: string }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId) || !UUID.test(input.submissionId)) {
    return { ok: false, error: "Invalid request." };
  }
  const [submission] = await getDb()
    .select({ clientId: submissions.clientId })
    .from(submissions)
    .where(eq(submissions.id, input.submissionId))
    .limit(1);
  if (!submission?.clientId) return { ok: false, error: "That enquiry has no client identity." };

  await getDb()
    .insert(engagementRequests)
    .values({ engagementId: input.engagementId, submissionId: input.submissionId, clientId: submission.clientId })
    .onConflictDoNothing();
  await audit(actor.email, "admin.engagement.linkSubmission", input.engagementId, { submissionId: input.submissionId });
  refresh(input.engagementId);
  return { ok: true, message: "Request linked to the project." };
}

void clientNotifications;
void inArray;
void sql;

/* ── Documents ───────────────────────────────────────────────── */

/** Clear an uploaded document for clients, or revoke it. */
export async function setDocumentStatus(input: { documentId: string; status: "available" | "revoked" }): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.documentId)) return { ok: false, error: "Invalid document." };
  if (input.status !== "available" && input.status !== "revoked") {
    return { ok: false, error: "Unknown status." };
  }

  const [document] = await getDb()
    .select()
    .from(projectDocuments)
    .where(eq(projectDocuments.id, input.documentId))
    .limit(1);
  if (!document) return { ok: false, error: "Document not found." };

  await getDb()
    .update(projectDocuments)
    .set({ status: input.status, revokedAt: input.status === "revoked" ? new Date() : null })
    .where(eq(projectDocuments.id, input.documentId));

  await audit(actor.email, `admin.document.${input.status}`, input.documentId, {
    engagementId: document.engagementId,
  });
  refresh(document.engagementId);
  return {
    ok: true,
    message: input.status === "available" ? "Cleared for the client." : "Revoked. The client can no longer download it.",
  };
}
