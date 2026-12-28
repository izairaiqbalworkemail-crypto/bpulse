import {permittedThread} from "@/lib/workspace/thread-access";
import { sql,and, desc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { clientProjectView, submissions } from "@/lib/db/schema";
import { findSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";

/** Enquiry types the studio accepts, mapped to a human title. */
const titles = new Map(
  Object.entries({
    "project-enquiry": "Project enquiry",
    contact: "Studio enquiry",
    "mission-builder": "Project plan",
    "second-chair": "Second chair",
    direct: "Specialist enquiry",
    "pulse-check": "Pulse check",
    start: "New project",
    rescue: "Project rescue",
    work: "Project enquiry",
    about: "Studio enquiry",
    read: "Preliminary read",
    "check-intake": "Project check",
    "match-email": "Project match",
  }),
);

export type StatusLine = { label: string; next: string; response: string };

/**
 * The business status vocabulary. Kept's delivery statuses (active, paused,
 * completed, archived) and bpulse's intake statuses share one surface, so a
 * client reads one consistent sentence either way.
 */
const progress = new Map<string, StatusLine>([
  ["received", { label: "Received", next: "The studio is reading your request.", response: "A reply within one business day." }],
  ["triaged", { label: "Under review", next: "A person is reviewing the detail you sent.", response: "A reply within one business day." }],
  ["contacted", { label: "Reply sent", next: "Read the studio’s reply in this request.", response: "No action needed from you." }],
  ["awaiting_client", { label: "Your reply needed", next: "Reply to the studio in this request to continue.", response: "Waiting on you." }],
  ["qualified", { label: "Under review", next: "The studio is preparing next steps.", response: "Within two business days." }],
  ["closed", { label: "Closed", next: "Contact the studio if you need more help.", response: "No action needed." }],
  ["active", { label: "In progress", next: "Your representative is working on this request.", response: "Check this workspace for updates." }],
  ["paused", { label: "Paused", next: "Contact the studio to discuss resuming work.", response: "No action needed." }],
  ["completed", { label: "Completed", next: "Contact the studio if you have a follow-up.", response: "No action needed." }],
  ["archived", { label: "Closed", next: "Contact the studio if you need more help.", response: "No action needed." }],
]);

const fallback: StatusLine = {
  label: "Received",
  next: "The studio is reading your request.",
  response: "A reply within one business day.",
};

/** A stable, human-readable reference derived from the submission id. */
export function reference(submissionId: string): string {
  return "BP-" + submissionId.replaceAll("-", "").slice(0, 8).toUpperCase();
}

/**
 * The next weekday after `from`, used for the studio's published "a reply
 * within one business day" promise. Never a guarantee, only the aim.
 */
export function nextBusinessDay(from: Date | string): Date {
  const date = new Date(from);
  let day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  do {
    day = new Date(day.getTime() + 86_400_000);
  } while (day.getUTCDay() === 0 || day.getUTCDay() === 6);
  return day;
}

/** The aim date, only while the studio has not replied and it is still ahead. */
function replyAim(createdAt: Date, status: string): string | null {
  if (!["received", "triaged"].includes(status)) return null;
  const aim = nextBusinessDay(createdAt);
  return aim.getTime() >= Date.now() - 86_400_000 ? aim.toISOString() : null;
}

export function statusLine(status: string | null | undefined): StatusLine {
  return (status && progress.get(status)) || fallback;
}

export type SyncHealth = {
  /** 'pending' means no verified observation yet; 'failed' means backoff. */
  state: "pending" | "synced" | "failed";
  syncedAt: string | null;
  /** True when a verified observation is recent enough to trust. */
  fresh: boolean;
};

export type RequestView = {
  id: string;
  reference: string;
  createdAt: string;
  type: string;
  title: string;
  status: string;
  line: StatusLine;
  representativeSlug: string | null;
  representativeName: string | null;
  representativeProfile: string | null;
  /** The aim date for a first reply, while it is still ahead. */
  replyBy: string | null;
  /** The most recent real event on this request (submission or letter). */
  updatedAt: string;
  /** Unread studio messages for this request, filled by withUnread. */
  unread: number;
  sync: SyncHealth;
};

/** Fill `unread` from the unread counts. Pure; never calls Kept. */
export function withUnread(views: RequestView[], unread: Map<string, number>): RequestView[] {
  return views.map((view) => ({ ...view, unread: unread.get(view.id) ?? 0 }));
}

/** Fill `updatedAt` from the published letters. Pure; never calls Kept. */
export function withReplyTimes(
  views: RequestView[],
  replies: Array<{ submissionId: string; createdAt: string }>,
): RequestView[] {
  const latest = new Map<string, string>();
  for (const reply of replies) {
    const current = latest.get(reply.submissionId);
    if (!current || reply.createdAt > current) latest.set(reply.submissionId, reply.createdAt);
  }
  return views.map((view) => ({ ...view, updatedAt: latest.get(view.id) ?? view.createdAt }));
}

export type ActivityEvent = {
  id: string;
  kind: "submitted" | "letter";
  title: string;
  meta: string;
  at: string;
  href: string;
};

/** A real activity feed across a client's requests. Newest first. */
export function buildActivity(
  requests: RequestView[],
  replies: Array<{ id: string; submissionId: string; subject: string | null; createdAt: string }>,
): ActivityEvent[] {
  const byId = new Map(requests.map((request) => [request.id, request]));
  const events: ActivityEvent[] = [];
  for (const reply of replies) {
    const request = byId.get(reply.submissionId);
    if (!request) continue;
    events.push({
      id: reply.id,
      kind: "letter",
      title: reply.subject ?? "Message from the studio",
      meta: "Letter from the studio · " + request.reference,
      at: reply.createdAt,
      href: "/workspace/requests/" + request.id,
    });
  }
  for (const request of requests) {
    events.push({
      id: request.id,
      kind: "submitted",
      title: "Request received",
      meta: request.title + " · " + request.reference,
      at: request.createdAt,
      href: "/workspace/requests/" + request.id,
    });
  }
  return events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
}

const FRESH_SECONDS = 24 * 60 * 60;

function health(row: {
  syncState: string | null;
  syncedAt: Date | null;
}): SyncHealth {
  if (!row.syncedAt) {
    return { state: row.syncState === "failed" ? "failed" : "pending", syncedAt: null, fresh: false };
  }
  const age = (Date.now() - row.syncedAt.getTime()) / 1000;
  return {
    state: row.syncState === "failed" ? "failed" : "synced",
    syncedAt: row.syncedAt.toISOString(),
    fresh: age <= FRESH_SECONDS,
  };
}

/**
 * Read the client-safe projection for a set of submissions. Never calls Kept:
 * a workspace render must not depend on Kept availability. The business status
 * falls back to the submission's own status when no delivery status is known.
 */
export async function readRequests(
  clientId: string,
  rows: Array<{ id: string; createdAt: Date; type: string; status: string }>,
): Promise<RequestView[]> {
  if (!rows.length) return [];
  const projections = await getDb()
    .select()
    .from(clientProjectView)
    .where(
      and(
        eq(clientProjectView.clientId, clientId),
        inArray(clientProjectView.submissionId, rows.map((row) => row.id)),
      ),
    );
  const byId = new Map(projections.map((row) => [row.submissionId, row]));

  return rows.map((row) => {
    const projection = byId.get(row.id);
    const status = projection?.status ?? row.status;
    const slug = projection?.representative ?? null;
    const specialist = slug ? findSpecialist(slug) : undefined;
    return {
      id: row.id,
      reference: reference(row.id),
      createdAt: row.createdAt.toISOString(),
      type: row.type,
      title: titles.get(row.type) ?? "Studio request",
      status,
      line: statusLine(status),
      representativeSlug: slug,
      representativeName: specialist?.name ?? null,
      representativeProfile: specialist ? "/team/" + specialist.id : null,
      replyBy: replyAim(row.createdAt, status),
      updatedAt: row.createdAt.toISOString(),
      unread: 0,
      sync: health({ syncState: projection?.syncState ?? null, syncedAt: projection?.syncedAt ?? null }),
    };
  });
}

/** The submission row for one request, scoped to the owning client. */
export async function readRequest(clientId: string, submissionId: string) {
  const [row] = await getDb()
    .select({
      id: submissions.id,
      createdAt: submissions.createdAt,
      type: submissions.type,
      status: submissions.status,
    })
    .from(submissions)
    .where(and(eq(submissions.id, submissionId), eq(submissions.clientId, clientId),permittedThread(clientId,submissions.id)))
    .limit(1);
  return row ?? null;
}

/** The approved specialist record for a slug, or null when it is not ours. */
export function specialistFor(slug: string | null): Specialist | null {
  return slug ? findSpecialist(slug) ?? null : null;
}

/** The engineer's published address where there is one, else the studio inbox. */
export function studioEmail(slug: string | null): string {
  return specialistFor(slug)?.email || "contact@bpulse.dev";
}

/** Newest first, the order the workspace and the admin both expect. */
export async function listSubmissionRows(clientId: string, limit: number, offset: number,before?:string) {
  return getDb()
    .select({
      id: submissions.id,
      createdAt: submissions.createdAt,
      type: submissions.type,
      status: submissions.status,
    })
    .from(submissions)
    .where(and(eq(submissions.clientId, clientId),permittedThread(clientId,submissions.id),
      before?sql`(${submissions.createdAt},${submissions.id}) < (select prior.created_at,prior.id from submissions prior where prior.id=${before} and prior.client_id=${clientId} and ${permittedThread(clientId,sql`prior.id`)})`:undefined))
    .orderBy(desc(submissions.createdAt), desc(submissions.id))
    .offset(offset)
    .limit(limit);
}
