"use server";

import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { specialists } from "@/content/specialists";
import { getDb } from "@/lib/db";
import { calendarDay, parseTarget } from "./milestone-summary";
import { demonstrationLink } from "./update-link";
import { approvedImage, notifyUpdate, projectVisible, removeUpdateNotices } from "./journal-publication";
import { deliveryImage } from "./delivery-media";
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

  if (input.submissionId && !UUID.test(input.submissionId))
    return { ok: false, error: "Choose a valid enquiry." };
  const engagementId = await getDb().transaction(async (tx) => {
    let organizationId: string | null = null;
    if (input.submissionId && UUID.test(input.submissionId)) {
      const [submission] = await tx
        .select({ clientId: submissions.clientId })
        .from(submissions)
        .where(eq(submissions.id, input.submissionId))
        .limit(1)
        .for("update");
      if (!submission?.clientId) return null;
      const [linked] = await tx
        .select({ id: engagementRequests.submissionId })
        .from(engagementRequests)
        .where(eq(engagementRequests.submissionId, input.submissionId));
      if (linked) return null;
      if (submission.clientId) {
        // Reuse the organization the client already owns, if any.
        const [existing] = await tx
          .select({ organizationId: clientMemberships.organizationId })
          .from(clientMemberships)
          .where(
            and(
              eq(clientMemberships.clientId, submission.clientId),
              eq(clientMemberships.role, "owner"),
              eq(clientMemberships.status, "active")
            )
          )
          .limit(1);
        organizationId = existing?.organizationId ?? null;
      }
    }

    if (!organizationId) {
      const [org] = await tx
        .insert(clientOrganizations)
        .values({ name: organizationName })
        .returning({ id: clientOrganizations.id });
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
          .values({
            engagementId: engagement.id,
            submissionId: input.submissionId,
            clientId: submission.clientId,
          })
          .onConflictDoNothing();
        await tx
          .insert(submissionLead)
          .values({ submissionId: input.submissionId, owner: actor.email, qualification: "qualified" })
          .onConflictDoUpdate({
            target: submissionLead.submissionId,
            set: {
              owner: actor.email,
              qualification: "qualified",
              updatedAt: new Date(),
              updatedBy: actor.email,
            },
          });
      }
    }

    return engagement.id;
  });

  if (!engagementId)
    return { ok: false, error: "This enquiry is unavailable or already linked to a project." };
  await audit(actor.email, "admin.engagement.create", engagementId, {
    name,
    organizationName,
    stage,
    visibility,
  });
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
  timeZone?: string;
  coverId?: string;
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

  if (input.timeZone !== undefined) {
    try {
      patch.timeZone = new Intl.DateTimeFormat("en", {
        timeZone: input.timeZone,
      }).resolvedOptions().timeZone;
    } catch {
      return { ok: false, error: "Enter a valid time zone, such as Europe/London." };
    }
  }
  const saved = await getDb().transaction(async (tx) => {
    if (input.coverId !== undefined) {
      if (
        input.coverId &&
        (!UUID.test(input.coverId) || !(await approvedImage(tx, input.engagementId, input.coverId)))
      )
        return false;
      patch.coverId = input.coverId || null;
    }
    const rows = await tx
      .update(engagements)
      .set(patch)
      .where(eq(engagements.id, input.engagementId))
      .returning({ id: engagements.id });
    return rows.length === 1;
  });
  if (!saved) return { ok: false, error: "Check the project and select a cleared project image." };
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

    let [client] = await tx
      .select({ id: workspaceClients.id })
      .from(workspaceClients)
      .where(eq(workspaceClients.email, email))
      .limit(1);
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
      .onConflictDoUpdate({
        target: [engagementParticipants.engagementId, engagementParticipants.clientId],
        set: { role },
      });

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

export async function removeParticipant(input: {
  engagementId: string;
  clientId: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId) || !UUID.test(input.clientId)) {
    return { ok: false, error: "Invalid request." };
  }
  await getDb()
    .delete(engagementParticipants)
    .where(
      and(
        eq(engagementParticipants.engagementId, input.engagementId),
        eq(engagementParticipants.clientId, input.clientId)
      )
    );
  await audit(actor.email, "admin.participant.remove", input.engagementId, { clientId: input.clientId });
  refresh(input.engagementId);
  return { ok: true, message: "Removed from the project." };
}

export async function setEngineers(input: {
  engagementId: string;
  names: string[];
  roles?: string[];
  duties?: string[];
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId)) return { ok: false, error: "Invalid project." };
  if (!Array.isArray(input.names) || input.names.length > 8)
    return { ok: false, error: "Choose up to eight engineers." };
  const previous = await getDb()
    .select()
    .from(engagementEngineers)
    .where(eq(engagementEngineers.engagementId, input.engagementId));
  const assignments = input.names.flatMap((value, index) => {
    const name = text(value, 120);
    if (!name) return [];
    const person = specialists.find((person) => person.name === name);
    return [
      {
        name,
        slug: person?.id ?? null,
        engagementId: input.engagementId,
        position: index,
        role: text(input.roles?.[index], 80) || "Engineer",
        responsibility: text(input.duties?.[index], 180),
      },
    ];
  });
  const names = assignments.map((a) => a.name);
  if (
    new Set(names).size !== names.length ||
    assignments.some((a) => !a.slug && !previous.some((p) => p.name === a.name))
  ) {
    return { ok: false, error: "Select each engineer once from the roster." };
  }
  await getDb().transaction(async (tx) => {
    await tx.delete(engagementEngineers).where(eq(engagementEngineers.engagementId, input.engagementId));
    if (assignments.length) await tx.insert(engagementEngineers).values(assignments);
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
  clientAction?: string;
  revisionReason?: string;
  delayReason?: string;
  recoveryPlan?: string;
  isEstimate?: boolean;
  position?: number;
  expectedRevision?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId) || (input.id && !UUID.test(input.id))) {
    return { ok: false, error: "Invalid project or milestone." };
  }
  const title = required(input.title, 160);
  if (!title) return { ok: false, error: "Give the milestone a title." };
  const status = input.status ?? "planned";
  if (!["planned", "active", "awaiting_review", "completed", "blocked"].includes(status)) {
    return { ok: false, error: "Choose a milestone status." };
  }
  const targetAt = input.targetAt ? parseTarget(input.targetAt) : null;
  if (input.targetAt && !targetAt) return { ok: false, error: "Provide a valid date." };

  const saved = await getDb().transaction(async (tx) => {
    const [current] = input.id
      ? await tx
          .select()
          .from(milestones)
          .where(and(eq(milestones.id, input.id), eq(milestones.engagementId, input.engagementId)))
          .for("update")
      : [];
    if (input.id && (!current || current.updatedAt.toISOString() !== input.expectedRevision)) {
      return { error: "This milestone has changed. Refresh before editing." };
    }
    const revised = !!current?.targetAt && calendarDay(current.targetAt) !== calendarDay(targetAt);
    const reason = text(input.revisionReason, 600);
    if (revised && !reason) return { error: "Explain why the date has changed for the client." };

    const values = {
      title,
      detail: text(input.detail, 2000),
      status,
      targetAt,
      completedAt:
        status === "completed"
          ? current?.status === "completed"
            ? current.completedAt
            : new Date()
          : null,
      ownerName: text(input.ownerName, 120),
      dependency: text(input.dependency, 400),
      clientAction: text(input.clientAction, 600),
      delayReason: input.delayReason === undefined ? current?.delayReason : text(input.delayReason, 600),
      recoveryPlan: input.recoveryPlan === undefined ? current?.recoveryPlan : text(input.recoveryPlan, 1000),
      isEstimate: Boolean(input.isEstimate),
      position: Number.isSafeInteger(input.position) ? Number(input.position) : 0,
      updatedAt: new Date(Math.max(Date.now(), (current?.updatedAt.getTime() ?? 0) + 1)),
      ...(revised ? { previousTargetAt: current.targetAt, revisionReason: reason } : {}),
    };

    const [row] = current
      ? await tx.update(milestones).set(values).where(eq(milestones.id, current.id)).returning()
      : await tx
          .insert(milestones)
          .values({ engagementId: input.engagementId, ...values })
          .returning();
    return { row, revised, review: status === "awaiting_review" && current?.status !== status };
  });

  if (!saved.row) return { ok: false, error: saved.error ?? "Milestone not saved." };
  const id = saved.row.id;
  await audit(actor.email, "admin.milestone.save", id, { status, title, revised: saved.revised });
  if (saved.review || saved.revised) {
    await notifyEngagement(input.engagementId, {
      kind: "milestone",
      title: saved.review ? "A milestone is ready for your review" : "A milestone date changed",
      body: saved.review ? `Review ${title} on the roadmap.` : `See the revised schedule for ${title}.`,
      href: `/workspace/projects/${input.engagementId}/roadmap#milestone-${id}`,
    });
  }
  refresh(input.engagementId);
  revalidatePath(`/workspace/projects/${input.engagementId}/roadmap`);
  return { ok: true, id, message: "Milestone saved." };
}

/* ── Updates ─────────────────────────────────────────────────── */

export async function saveUpdate(input: {
  engagementId: string;
  id?: string;
  expectedVersion?: number;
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
  milestoneId?: string;
  screenshotId?: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (
    !UUID.test(input.engagementId) ||
    ![input.id, input.screenshotId, input.milestoneId].every((id) => id === undefined || UUID.test(id))
  ) {
    return { ok: false, error: "Invalid project or attachment." };
  }
  const title = required(input.title, 160);
  const changed = required(input.changed, 4000);
  if (!title) return { ok: false, error: "Give the update a title." };
  if (!changed) return { ok: false, error: "Say what changed." };
  const evidenceUrl = demonstrationLink(input.evidenceUrl);
  if (input.evidenceUrl && !evidenceUrl)
    return { ok: false, error: "Use an HTTPS link without credentials." };
  const status = input.status ?? "draft";
  const correction = status === "corrected";
  if (!["draft", "review", "corrected"].includes(status) || (correction && !input.id)) {
    return { ok: false, error: "Save a draft before publishing." };
  }
  const saved = await getDb().transaction(async (tx) => {
    const [current] = input.id
      ? await tx
          .select()
          .from(projectUpdates)
          .where(and(eq(projectUpdates.id, input.id), eq(projectUpdates.engagementId, input.engagementId)))
          .for("update")
      : [];
    if (
      input.id &&
      (!current ||
        current.version !== input.expectedVersion ||
        !(correction ? ["published", "corrected"] : ["draft", "review"]).includes(current.status))
    ) {
      return { error: "This update has changed. Refresh before editing." };
    }
    if (input.screenshotId && !(await approvedImage(tx, input.engagementId, input.screenshotId))) {
      return { error: "Choose an approved image from this project." };
    }
    if (input.milestoneId) {
      const [milestone] = await tx
        .select({ id: milestones.id })
        .from(milestones)
        .where(and(eq(milestones.id, input.milestoneId), eq(milestones.engagementId, input.engagementId)));
      if (!milestone) return { error: "Choose a milestone on this project." };
    }
    const engineerName = text(input.engineerName, 120);
    const [engineer] = engineerName
      ? await tx
          .select()
          .from(engagementEngineers)
          .where(
            and(
              eq(engagementEngineers.engagementId, input.engagementId),
              eq(engagementEngineers.name, engineerName)
            )
          )
      : [];
    if (engineerName && !engineer && engineerName !== current?.engineerName) {
      return { error: "Choose an engineer assigned to this project." };
    }

    const values = {
      title,
      changed,
      whyItMatters: text(input.whyItMatters, 1000),
      clientCanTest: text(input.clientCanTest, 1000),
      technicalNote: text(input.technicalNote, 4000),
      evidenceUrl,
      screenshotId: input.screenshotId ?? null,
      milestoneId: input.milestoneId ?? null,
      engineerName,
      engineerSlug: engineer?.slug ?? null,
      nextStep: text(input.nextStep, 600),
      status,
      updatedAt: new Date(),
    };

    if (current && correction) await removeUpdateNotices(tx, current);
    const [row] = current
      ? await tx
          .update(projectUpdates)
          .set({
            ...values,
            version: current.version + 1,
            ...(correction ? { publishedAt: new Date() } : {}),
          })
          .where(eq(projectUpdates.id, current.id))
          .returning()
      : await tx
          .insert(projectUpdates)
          .values({
            ...values,
            engagementId: input.engagementId,
            createdBy: actor.email,
            keptUpdateRef: text(input.keptUpdateRef, 160),
          })
          .onConflictDoNothing()
          .returning();
    return { row };
  });
  if (!saved.row) return { ok: false, error: saved.error ?? "This update already exists." };
  await audit(actor.email, correction ? "admin.update.correct" : "admin.update.save", saved.row.id, {
    status,
    version: saved.row.version,
  });
  if (correction) await notifyUpdate(saved.row);
  refresh(input.engagementId);
  revalidatePath(`/workspace/projects/${input.engagementId}/updates`);
  revalidatePath("/workspace/notifications");
  return {
    ok: true,
    id: saved.row.id,
    message: correction
      ? "Correction published."
      : status === "review"
        ? "Sent for review."
        : "Draft saved.",
  };
}

export async function publishUpdate(input: {
  updateId: string;
  expectedVersion: number;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.updateId)) return { ok: false, error: "Invalid update." };

  const result = await getDb().transaction(async (tx) => {
    const [update] = await tx
      .select()
      .from(projectUpdates)
      .where(eq(projectUpdates.id, input.updateId))
      .for("update");
    if (
      !update ||
      !["draft", "review"].includes(update.status) ||
      update.version !== input.expectedVersion
    ) {
      return { error: "This draft has changed. Refresh to review the latest version." };
    }
    if (
      !update.changed ||
      !update.title ||
      (update.evidenceUrl && !demonstrationLink(update.evidenceUrl))
    ) {
      return { error: "Check the title, changes and demonstration link before publishing." };
    }
    if (update.screenshotId && !(await approvedImage(tx, update.engagementId, update.screenshotId))) {
      return { error: "The screenshot is no longer available. Edit this draft." };
    }
    const [row] = await tx
      .update(projectUpdates)
      .set({ status: "published", publishedAt: new Date(), updatedAt: new Date() })
      .where(eq(projectUpdates.id, update.id))
      .returning();
    return { row };
  });
  if (!result.row) return { ok: false, error: result.error ?? "Could not publish." };
  const update = result.row;
  await audit(actor.email, "admin.update.publish", update.id, { engagementId: update.engagementId });
  await notifyUpdate(update);
  refresh(update.engagementId);
  revalidatePath(`/workspace/projects/${update.engagementId}/updates`);
  revalidatePath("/workspace/notifications");
  return { ok: true, message: "Update published." };
}

export async function withdrawUpdate(input: {
  updateId: string;
  expectedVersion: number;
  status: string;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.updateId)) return { ok: false, error: "Invalid update." };
  const update = await getDb().transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(projectUpdates)
      .where(eq(projectUpdates.id, input.updateId))
      .for("update");
    if (
      !current ||
      current.status === "withdrawn" ||
      current.status !== input.status ||
      current.version !== input.expectedVersion
    )
      return null;
    await tx
      .update(projectUpdates)
      .set({ status: "withdrawn", withdrawnAt: new Date(), updatedAt: new Date() })
      .where(eq(projectUpdates.id, input.updateId));
    if (current.publishedAt) await removeUpdateNotices(tx, current);
    return current;
  });
  if (!update) return { ok: false, error: "This update has changed. Refresh and try again." };
  await audit(actor.email, "admin.update.withdraw", update.id, { version: update.version });
  refresh(update.engagementId);
  revalidatePath(`/workspace/projects/${update.engagementId}/updates`);
  revalidatePath("/workspace/notifications");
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

  if (input.milestoneId) {
    if (!UUID.test(input.milestoneId)) return { ok: false, error: "Invalid milestone." };
    const [milestone] = await getDb()
      .select({ id: milestones.id })
      .from(milestones)
      .where(and(eq(milestones.engagementId, input.engagementId), eq(milestones.id, input.milestoneId)));
    if (!milestone) return { ok: false, error: "Choose a milestone from this project." };
  }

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

/** The parent delivery lock is shared with client reviews and revision publishing. */
export async function submitDeliverableVersion(input: {
  deliverableId: string;
  previousVersionId: string | null;
  notes: string;
  reviewGuide: string;
  demoUrl?: string;
  walkthroughUrl?: string;
  screenshotId?: string;
  fileIds?: string[];
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.deliverableId)) return { ok: false, error: "Invalid deliverable." };
  const notes = required(input.notes, 3000);
  const reviewGuide = required(input.reviewGuide, 1200);
  if (!notes || !reviewGuide) {
    return { ok: false, error: "Describe the changes and what the client should review." };
  }
  const demoUrl = demonstrationLink(input.demoUrl);
  const walkthroughUrl = demonstrationLink(input.walkthroughUrl);
  if ((input.demoUrl && !demoUrl) || (input.walkthroughUrl && !walkthroughUrl)) {
    return { ok: false, error: "Use an HTTPS link without embedded credentials." };
  }
  const screenshotId = input.screenshotId || null;
  const fileIds = Array.isArray(input.fileIds) ? [...new Set(input.fileIds)] : [];
  const attachments = [...new Set(screenshotId ? [...fileIds, screenshotId] : fileIds)];
  if (fileIds.length > 20 || attachments.some((id) => typeof id !== "string" || !UUID.test(id))) {
    return { ok: false, error: "Choose valid project files." };
  }

  const result = await getDb().transaction(async (tx) => {
    const [deliverable] = await tx
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, input.deliverableId))
      .limit(1)
      .for("update");
    if (!deliverable) return { ok: false as const, error: "Deliverable not found." };

    const [latest] = await tx
      .select({ id: deliverableVersions.id, version: deliverableVersions.version })
      .from(deliverableVersions)
      .where(eq(deliverableVersions.deliverableId, deliverable.id))
      .orderBy(desc(deliverableVersions.version))
      .limit(1);
    if ((latest?.id ?? null) !== input.previousVersionId) {
      return {
        ok: false as const,
        error: "Someone has submitted another version. Refresh before continuing.",
      };
    }
    if (attachments.length) {
      const files = await tx
        .select({
          id: projectDocuments.id,
          mimeType: projectDocuments.mimeType,
          status: projectDocuments.status,
        })
        .from(projectDocuments)
        .where(
          and(
            eq(projectDocuments.engagementId, deliverable.engagementId),
            eq(projectDocuments.status, "available"),
            inArray(projectDocuments.id, attachments)
          )
        )
        .for("share");
      if (
        files.length !== attachments.length ||
        (screenshotId && !files.some((file) => file.id === screenshotId && deliveryImage(file)))
      ) {
        return {
          ok: false as const,
          error: "Choose cleared files from this project and a PNG, JPEG or WebP screenshot.",
        };
      }
    }

    const version = (latest?.version ?? 0) + 1;
    const [row] = await tx
      .insert(deliverableVersions)
      .values({
        deliverableId: deliverable.id,
        version,
        notes,
        reviewGuide,
        demoUrl,
        walkthroughUrl,
        screenshotId,
        fileIds,
        status: "submitted",
        submittedBy: actor.email,
        submittedAt: new Date(),
      })
      .returning({ id: deliverableVersions.id });

    await tx
      .update(deliverables)
      .set({ status: "ready", updatedAt: new Date() })
      .where(eq(deliverables.id, deliverable.id));

    return {
      ok: true as const,
      versionId: row.id,
      engagementId: deliverable.engagementId,
      title: deliverable.title,
      version,
    };
  });

  if (!result.ok) return result;
  await audit(actor.email, "admin.deliverable.submit", result.versionId, { version: result.version });
  refresh(result.engagementId);
  if (await projectVisible(result.engagementId)) {
    try {
      await notifyEngagement(result.engagementId, {
        kind: "deliverable",
        title: `${result.title} is ready for review`,
        body: `Review version ${result.version} and approve it or request changes.`,
        href: `/workspace/projects/${result.engagementId}/deliverables#delivery-${input.deliverableId}`,
      });
    } catch {
      return {
        ok: true,
        id: result.versionId,
        message: `Version ${result.version} saved. Check notification delivery.`,
      };
    }
  }
  return { ok: true, id: result.versionId, message: `Version ${result.version} submitted for review.` };
}

/* ── Decisions and knowledge ─────────────────────────────────── */

export async function saveDecision(input: {
  engagementId: string;
  id?: string;
  expectedRevision?: string;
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
  if (!UUID.test(input.engagementId) || (input.id !== undefined && !UUID.test(input.id))) {
    return { ok: false, error: "Invalid project or record." };
  }
  const decision = required(input.decision, 240);
  if (!decision) return { ok: false, error: "Say what was decided." };

  if (input.decidedAt && !parseTarget(input.decidedAt))
    return { ok: false, error: "Choose a valid decision date." };
  const values = {
    decision,
    problem: text(input.problem, 2000),
    alternatives: text(input.alternatives, 2000),
    rationale: text(input.rationale, 2000),
    impact: text(input.impact, 1000),
    tradeoffs: text(input.tradeoffs, 1000),
    ownerName: text(input.ownerName, 120),
    decidedAt: dateOrNull(input.decidedAt) ?? new Date(),
    status: input.publish === true ? "published" : "draft",
    updatedAt: new Date(),
  };

  const href = `/workspace/projects/${input.engagementId}/decisions`;
  const saved = await getDb().transaction(async (tx) => {
    const [current] = input.id
      ? await tx
          .select()
          .from(decisionRecords)
          .where(
            and(eq(decisionRecords.id, input.id), eq(decisionRecords.engagementId, input.engagementId))
          )
          .for("update")
      : [];
    if (input.id && (!current || current.updatedAt.toISOString() !== input.expectedRevision)) return null;
    const [record] = current
      ? await tx
          .update(decisionRecords)
          .set({
            ...values,
            updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)),
          })
          .where(eq(decisionRecords.id, current.id))
          .returning()
      : await tx
          .insert(decisionRecords)
          .values({ engagementId: input.engagementId, ...values })
          .returning();
    // Existing notices contained the decision itself. Revoke those copies on edits.
    if (current?.status === "published") {
      await tx
        .delete(clientNotifications)
        .where(
          and(
            eq(clientNotifications.kind, "decision"),
            eq(clientNotifications.href, href),
            eq(clientNotifications.body, current.decision)
          )
        );
      if (record.status === "draft") {
        await tx
          .delete(clientNotifications)
          .where(
            and(
              eq(clientNotifications.kind, "decision"),
              eq(clientNotifications.href, href + "?decision=" + record.id)
            )
          );
      }
    }
    return { id: record.id, notify: record.status === "published" && current?.status !== "published" };
  });
  if (!saved) return { ok: false, error: "This decision has changed. Refresh before editing." };
  await audit(actor.email, "admin.decision.save", saved.id, { published: input.publish === true });
  refresh(input.engagementId);
  revalidatePath(href);
  revalidatePath("/workspace/notifications");
  if (saved.notify) {
    try {
      await notifyEngagement(input.engagementId, {
        kind: "decision",
        title: "A project decision was published",
        body: "Open the project to see what was decided and why.",
        href: href + "?decision=" + saved.id,
      });
    } catch {
      return { ok: true, id: saved.id, message: "Decision published. Check notification delivery." };
    }
  }
  return {
    ok: true,
    id: saved.id,
    message: input.publish === true ? "Decision published." : "Draft saved.",
  };
}

export async function saveArticle(input: {
  engagementId: string;
  id?: string;
  expectedRevision?: string;
  slug: string;
  title: string;
  category?: string;
  body: string;
  internalNote?: string;
  publish?: boolean;
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.engagementId) || (input.id !== undefined && !UUID.test(input.id))) {
    return { ok: false, error: "Invalid project or record." };
  }
  const title = required(input.title, 160);
  const body = required(input.body, 20000);
  const slug = (text(input.slug, 80) || title || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (!title) return { ok: false, error: "Give the article a title." };
  if (!body) return { ok: false, error: "Write the article." };
  if (slug.length < 3)
    return { ok: false, error: "Enter an article ID with at least three letters or numbers." };

  const category = ["guide", "how_to", "reference", "release", "maintenance", "question"].includes(
    input.category ?? ""
  )
    ? input.category!
    : "guide";
  const engagementId = input.engagementId;

  const values = {
    engagementId,
    slug,
    title,
    category,
    body,
    internalNote: text(input.internalNote, 4000),
    status: input.publish === true ? "published" : "draft",
    updatedBy: actor.email,
    updatedAt: new Date(),
  };

  const revision = dateOrNull(input.expectedRevision);
  if (input.id && !revision) return { ok: false, error: "Refresh before editing." };
  const [saved] =
    input.id && revision
      ? await getDb()
          .update(knowledgeArticles)
          .set({ ...values, updatedAt: new Date(Math.max(Date.now(), revision.getTime() + 1)) })
          .where(
            and(
              eq(knowledgeArticles.id, input.id),
              eq(knowledgeArticles.engagementId, input.engagementId),
              sql`date_trunc('milliseconds', ${knowledgeArticles.updatedAt}) = ${revision.toISOString()}::timestamptz`
            )
          )
          .returning({ id: knowledgeArticles.id })
      : await getDb().insert(knowledgeArticles).values(values).returning({ id: knowledgeArticles.id });
  if (!saved) return { ok: false, error: "This article has changed. Refresh before editing." };
  const id = saved.id;
  await audit(actor.email, "admin.knowledge.save", id, { published: input.publish === true, slug });
  refresh(engagementId);
  revalidatePath(`/workspace/projects/${engagementId}/handbook`);
  return { ok: true, id, message: input.publish === true ? "Article published." : "Draft saved." };
}

/* ── Handover ────────────────────────────────────────────────── */

export async function saveHandoverItem(input: {
  engagementId: string;
  id?: string;
  expectedRevision?: string;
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
  if (!UUID.test(input.engagementId) || (input.id !== undefined && !UUID.test(input.id))) {
    return { ok: false, error: "Invalid project or record." };
  }
  const label = required(input.label, 160);
  if (!label) return { ok: false, error: "Give the item a label." };
  const area = [
    "repository",
    "hosting",
    "domain",
    "accounts",
    "database",
    "documentation",
    "third_party",
    "deployment",
    "maintenance",
    "issues",
  ].includes(input.area)
    ? input.area
    : "documentation";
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
    position: Number.isSafeInteger(input.position) ? Number(input.position) : 0,
    updatedAt: new Date(),
  };

  const revision = dateOrNull(input.expectedRevision);
  if (input.id && !revision) return { ok: false, error: "Refresh before editing." };
  const [saved] =
    input.id && revision
      ? await getDb()
          .update(handoverItems)
          .set({ ...values, updatedAt: new Date(Math.max(Date.now(), revision.getTime() + 1)) })
          .where(
            and(
              eq(handoverItems.id, input.id),
              eq(handoverItems.engagementId, input.engagementId),
              sql`date_trunc('milliseconds', ${handoverItems.updatedAt}) = ${revision.toISOString()}::timestamptz`
            )
          )
          .returning({ id: handoverItems.id })
      : await getDb()
          .insert(handoverItems)
          .values({ engagementId: input.engagementId, ...values })
          .returning({ id: handoverItems.id });
  if (!saved) return { ok: false, error: "This item has changed. Refresh before editing." };
  const id = saved.id;
  revalidatePath(`/workspace/projects/${input.engagementId}/handover`);
  await audit(actor.email, "admin.handover.save", id, { area, status });
  refresh(input.engagementId);
  return { ok: true, id, message: "Handover item saved." };
}

/* ── Clients ─────────────────────────────────────────────────── */

/** Link an existing enquiry to an engagement. */
export async function linkSubmission(input: {
  engagementId: string;
  submissionId: string;
}): Promise<Outcome> {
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

  const [participant] = await getDb()
    .select({ id: engagementParticipants.clientId })
    .from(engagementParticipants)
    .where(
      and(
        eq(engagementParticipants.clientId, submission.clientId),
        eq(engagementParticipants.engagementId, input.engagementId)
      )
    );
  if (!participant) return { ok: false, error: "Choose a request from a project participant." };
  const [linked] = await getDb()
    .insert(engagementRequests)
    .values({
      engagementId: input.engagementId,
      submissionId: input.submissionId,
      clientId: submission.clientId,
    })
    .onConflictDoNothing()
    .returning({ id: engagementRequests.submissionId });
  if (!linked) return { ok: false, error: "That request is already linked." };
  await audit(actor.email, "admin.engagement.linkSubmission", input.engagementId, {
    submissionId: input.submissionId,
  });
  refresh(input.engagementId);
  return { ok: true, message: "Request linked to the project." };
}

void clientNotifications;
void inArray;
void sql;

/* ── Documents ───────────────────────────────────────────────── */

/** Clear an uploaded document for clients, or revoke it. */
export async function setDocumentStatus(input: {
  documentId: string;
  status: "available" | "revoked";
}): Promise<Outcome> {
  const actor = await session();
  if (!actor) return { ok: false, error: "Your session has expired." };
  if (!UUID.test(input.documentId)) return { ok: false, error: "Invalid document." };
  if (input.status !== "available" && input.status !== "revoked") {
    return { ok: false, error: "Unknown status." };
  }

  const { changeDocumentStatus } = await import("./document-management");
  const result = await changeDocumentStatus(
    input.documentId,
    input.status,
    actor.email,
    extractClientIp(await headers())
  );
  if (result.ok) {
    refresh(result.engagementId);
    revalidatePath("/admin/projects/" + result.engagementId + "/documents");
    revalidatePath("/workspace/projects/" + result.engagementId + "/documents");
  }
  return result;
}
