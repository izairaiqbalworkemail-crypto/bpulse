import { customerAddress } from "@/lib/platform/record-scope";
import { and, desc, eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { submissionLead, submissions } from "@/lib/db/schema";

/**
 * Internal lead management.
 *
 * Studio-side only. Nothing here is read by the client workspace, and nothing
 * here is written into `submissions.payload`, which the client surface can see.
 *
 * `outcome` (won/lost) and `value_usd` (commercial value) already live on
 * `submissions`; this module does not duplicate them.
 */
export const qualificationValues = [
  "unqualified",
  "contacted",
  "qualified",
  "disqualified",
] as const;

export const proposalValues = ["none", "draft", "sent", "accepted", "declined"] as const;

export type Qualification = (typeof qualificationValues)[number];
export type ProposalStatus = (typeof proposalValues)[number];

const LIMITS = { owner: 120, nextAction: 300, notes: 4000 } as const;

export type LeadPatch = {
  owner?: string | null;
  qualification?: Qualification | null;
  nextAction?: string | null;
  nextActionAt?: Date | null;
  firstResponseAt?: Date | null;
  proposalStatus?: ProposalStatus | null;
  internalNotes?: string | null;
};

export type Lead = {
  submissionId: string;
  owner: string | null;
  qualification: Qualification | null;
  nextAction: string | null;
  nextActionAt: string | null;
  firstResponseAt: string | null;
  proposalStatus: ProposalStatus | null;
  internalNotes: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
};

export type LeadParse = { ok: true; patch: LeadPatch } | { ok: false; error: string };

function text(value: unknown, limit: number): string | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > limit) return "invalid";
  return trimmed;
}

function instant(value: unknown): Date | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "invalid" : date;
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[]): T | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : "invalid";
}

/**
 * Validate an untrusted body into a patch. Unknown keys are ignored rather than
 * rejected, so a client that sends a stale form field cannot set anything.
 */
export function parseLeadPatch(body: Record<string, unknown>): LeadParse {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid body." };
  }

  const owner = text(body.owner, LIMITS.owner);
  const qualification = enumValue(body.qualification, qualificationValues);
  const nextAction = text(body.nextAction, LIMITS.nextAction);
  const nextActionAt = instant(body.nextActionAt);
  const firstResponseAt = instant(body.firstResponseAt);
  const proposalStatus = enumValue(body.proposalStatus, proposalValues);
  const internalNotes = text(body.internalNotes, LIMITS.notes);

  const invalid: string[] = [];
  if (owner === "invalid") invalid.push(`owner (max ${LIMITS.owner} characters)`);
  if (qualification === "invalid") invalid.push("qualification");
  if (nextAction === "invalid") invalid.push(`next action (max ${LIMITS.nextAction} characters)`);
  if (nextActionAt === "invalid") invalid.push("next action date");
  if (firstResponseAt === "invalid") invalid.push("first response date");
  if (proposalStatus === "invalid") invalid.push("proposal status");
  if (internalNotes === "invalid") invalid.push(`internal notes (max ${LIMITS.notes} characters)`);

  if (invalid.length) return { ok: false, error: `Invalid ${invalid.join(", ")}.` };

  // Only a key the caller actually sent is written, so an older form cannot
  // clear a field it never displayed. An explicit null or "" clears.
  const patch: LeadPatch = {};
  if ("owner" in body) patch.owner = owner as string | null;
  if ("qualification" in body) patch.qualification = qualification as Qualification | null;
  if ("nextAction" in body) patch.nextAction = nextAction as string | null;
  if ("nextActionAt" in body) patch.nextActionAt = nextActionAt as Date | null;
  if ("firstResponseAt" in body) patch.firstResponseAt = firstResponseAt as Date | null;
  if ("proposalStatus" in body) patch.proposalStatus = proposalStatus as ProposalStatus | null;
  if ("internalNotes" in body) patch.internalNotes = internalNotes as string | null;

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "Nothing to update." };
  }
  return { ok: true, patch };
}

export async function getLead(submissionId: string): Promise<LeadRow | null> {
  const [row] = await getDb()
    .select({
      lead: submissionLead,
      createdAt: submissions.createdAt,
      type: submissions.type,
      email: submissions.email,
      outcome: submissions.outcome,
      valueUsd: submissions.valueUsd,
    })
    .from(submissionLead)
    .innerJoin(submissions, eq(submissions.id, submissionLead.submissionId))
    .where(eq(submissionLead.submissionId, submissionId))
    .limit(1);

  if (!row) return null;
  const lead = toLead(row.lead);
  return {
    ...lead,
    createdAt: row.createdAt.toISOString(),
    type: row.type,
    email: row.email,
    outcome: row.outcome,
    valueUsd: row.valueUsd,
    due: leadDue(lead.nextActionAt),
  };
}

/**
 * Insert or update one lead row. Only the keys present in the patch change, so
 * an older client cannot wipe a field it did not send.
 */
export async function updateLead(
  submissionId: string,
  patch: LeadPatch,
  actor: string,
): Promise<boolean> {
  const now = new Date();
  const set: Record<string, unknown> = { updatedAt: now, updatedBy: actor };
  for (const [key, value] of Object.entries(patch)) set[key] = value;

  const inserted = await getDb()
    .insert(submissionLead)
    .values({ submissionId, ...patch, updatedAt: now, updatedBy: actor })
    .onConflictDoUpdate({ target: submissionLead.submissionId, set })
    .returning({ id: submissionLead.submissionId });

  return inserted.length > 0;
}

export type LeadDue = "none" | "overdue" | "today" | "upcoming";

/**
 * How soon a lead's next action is due. Pure, so it can be tested and used by
 * both the inbox and the pipeline view without a database round trip.
 */
export function leadDue(nextActionAt: string | null, now: Date = new Date()): LeadDue {
  if (!nextActionAt) return "none";
  const due = new Date(nextActionAt);
  if (Number.isNaN(due.getTime())) return "none";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 86_400_000);
  if (due < startOfToday) return "overdue";
  if (due < endOfToday) return "today";
  return "upcoming";
}

export type StageState = "measured" | "untracked" | "unavailable";

export type PipelineStage = {
  id: string;
  label: string;
  /** A real number, or null when the stage is untracked or unavailable. */
  count: number | null;
  state: StageState;
  note: string;
};

export type Pipeline = {
  since: string;
  stages: PipelineStage[];
  /** null when the revenue query did not answer, never a false zero. */
  revenueUsd: number | null;
  state: StageState;
};

type StageResult = { count: number | null; state: StageState };

/**
 * Count one stage, or say why it could not be counted.
 *
 * A database that did not answer is `unavailable`. A stage that lives in
 * analytics and is never written to the database is `untracked`. Neither is a
 * zero, and neither is rendered as one.
 */
async function stage(run: () => Promise<number>): Promise<StageResult> {
  try {
    const count = await run();
    return Number.isFinite(count) ? { count, state: "measured" } : { count: null, state: "unavailable" };
  } catch (error) {
    console.error("[analytics] stage failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return { count: null, state: "unavailable" };
  }
}

/**
 * The commercial funnel, counted from the database.
 *
 * The first three stages (organic visit, commercial page, intake started) are
 * analytics events, not database rows. They are marked `untracked` with a note
 * instead of being invented, because a number this code cannot see is not a
 * number.
 */
export async function getPipeline(windowDays: 30 | 90): Promise<Pipeline> {
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  const db = getDb();

  const [enquiries, qualified, responded, proposed, won] = await Promise.all([
    stage(async () => {
      const rows = await db
        .select({ c: sql<number>`count(*)` })
        .from(submissions)
        .where(and(customerAddress(submissions.email), gte(submissions.createdAt, since)));
      return Number(rows[0]?.c ?? 0);
    }),
    stage(async () => {
      const rows = await db
        .select({ c: sql<number>`count(*)` })
        .from(submissionLead)
        .innerJoin(submissions, eq(submissions.id, submissionLead.submissionId))
        .where(and(and(customerAddress(submissions.email), gte(submissions.createdAt, since)), eq(submissionLead.qualification, "qualified")));
      return Number(rows[0]?.c ?? 0);
    }),
    stage(async () => {
      const rows = await db
        .select({ c: sql<number>`count(*)` })
        .from(submissionLead)
        .innerJoin(submissions, eq(submissions.id, submissionLead.submissionId))
        .where(and(and(customerAddress(submissions.email), gte(submissions.createdAt, since)), sql`${submissionLead.firstResponseAt} is not null`));
      return Number(rows[0]?.c ?? 0);
    }),
    stage(async () => {
      const rows = await db
        .select({ c: sql<number>`count(*)` })
        .from(submissionLead)
        .innerJoin(submissions, eq(submissions.id, submissionLead.submissionId))
        .where(
          and(
            and(customerAddress(submissions.email), gte(submissions.createdAt, since)),
            sql`${submissionLead.proposalStatus} in ('sent','accepted')`,
          ),
        );
      return Number(rows[0]?.c ?? 0);
    }),
    stage(async () => {
      const rows = await db
        .select({ c: sql<number>`count(*)` })
        .from(submissions)
        .where(and(and(customerAddress(submissions.email), gte(submissions.createdAt, since)), eq(submissions.outcome, "paid")));
      return Number(rows[0]?.c ?? 0);
    }),
  ]);

  let revenue: number | null = null;
  try {
    const rows = await db
      .select({ v: sql<number>`coalesce(sum(${submissions.valueUsd}),0)` })
      .from(submissions)
      .where(and(and(customerAddress(submissions.email), gte(submissions.createdAt, since)), eq(submissions.outcome, "paid")));
    revenue = Number(rows[0]?.v ?? 0);
  } catch {
    revenue = null;
  }

  const untracked = (id: string, label: string): PipelineStage => ({
    id,
    label,
    count: null,
    state: "untracked",
    note: "Analytics only. Never written to this database, so it is not counted here.",
  });

  return {
    since: since.toISOString(),
    stages: [
      untracked("organic", "Organic visit"),
      untracked("commercial", "Commercial page"),
      untracked("intake", "Intake started"),
      {
        id: "enquiry",
        label: "Enquiry submitted",
        ...enquiries,
        note: "Every row written by the intake.",
      },
      {
        id: "qualified",
        label: "Qualified",
        ...qualified,
        note: "Lead qualification set to qualified.",
      },
      {
        id: "responded",
        label: "First response sent",
        ...responded,
        note: "A first-response timestamp exists.",
      },
      {
        id: "proposal",
        label: "Proposal sent",
        ...proposed,
        note: "Proposal status sent or accepted.",
      },
      {
        id: "won",
        label: "Won",
        ...won,
        note: "Outcome set to paid.",
      },
    ],
    revenueUsd: revenue,
    state: revenue === null ? "unavailable" : "measured",
  };
}

/** Every owner already in use, for the filter suggestions. */
export async function listOwners(): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({ owner: submissionLead.owner })
    .from(submissionLead)
    .orderBy(submissionLead.owner);
  return rows
    .map((row) => row.owner)
    .filter((owner): owner is string => typeof owner === "string" && owner.length > 0)
    .sort((a, b) => a.localeCompare(b));
}

export type LeadSummary = {
  total: number;
  overdue: number;
  unassigned: number;
  withNextAction: number;
};

/** A queue summary. Pure, so the numbers on the page can be tested. */
export function summariseLeads(
  rows: readonly { owner: string | null; nextActionAt: string | null }[],
  now: Date = new Date(),
): LeadSummary {
  let overdue = 0;
  let unassigned = 0;
  let withNextAction = 0;
  for (const row of rows) {
    if (!row.owner) unassigned += 1;
    if (row.nextActionAt) withNextAction += 1;
    if (leadDue(row.nextActionAt, now) === "overdue") overdue += 1;
  }
  return { total: rows.length, overdue, unassigned, withNextAction };
}

export type LeadFilters = {
  owner?: string | null;
  qualification?: string | null;
  proposal?: string | null;
  due?: string | null;
  q?: string | null;
  limit?: number;
};

/**
 * The pipeline list, filtered in SQL.
 *
 * `due` is a bucket, not a date: overdue, today, upcoming or scheduled. It is
 * computed against the start of the server's local day, which is the same
 * boundary `leadDue` uses, so the badge and the filter cannot disagree.
 */
export async function queryLeads(filters: LeadFilters = {}): Promise<LeadRow[]> {
  const limit = Math.min(Math.max(filters.limit ?? 80, 1), 200);
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTomorrow = new Date(startOfToday.getTime() + 86_400_000);

  const conditions: SQL[] = [customerAddress(submissions.email)];
  if (filters.owner === "unassigned") {
    conditions.push(sql`(${submissionLead.owner} is null or ${submissionLead.owner} = '')`);
  } else if (filters.owner) {
    conditions.push(eq(submissionLead.owner, filters.owner));
  }
  if (filters.qualification) {
    conditions.push(eq(submissionLead.qualification, filters.qualification));
  }
  if (filters.proposal) {
    conditions.push(eq(submissionLead.proposalStatus, filters.proposal));
  }
  if (filters.due === "overdue") {
    conditions.push(
      sql`${submissionLead.nextActionAt} is not null and ${submissionLead.nextActionAt} < ${startOfToday.toISOString()}`,
    );
  } else if (filters.due === "today") {
    conditions.push(
      sql`${submissionLead.nextActionAt} >= ${startOfToday.toISOString()} and ${submissionLead.nextActionAt} < ${startOfTomorrow.toISOString()}`,
    );
  } else if (filters.due === "upcoming") {
    conditions.push(sql`${submissionLead.nextActionAt} >= ${startOfTomorrow.toISOString()}`);
  } else if (filters.due === "scheduled") {
    conditions.push(sql`${submissionLead.nextActionAt} is not null`);
  }
  const term = filters.q?.trim();
  if (term) {
    const like = `%${term}%`;
    const match = or(
      ilike(submissions.email, like),
      ilike(submissions.type, like),
      ilike(submissionLead.nextAction, like),
      ilike(submissionLead.internalNotes, like),
      ilike(submissionLead.owner, like),
    );
    if (match) conditions.push(match);
  }

  const rows = await getDb()
    .select({
      submissionId: submissions.id,
      lead: submissionLead,
      createdAt: submissions.createdAt,
      type: submissions.type,
      email: submissions.email,
      outcome: submissions.outcome,
      valueUsd: submissions.valueUsd,
    })
    .from(submissions)
    // A left join, so an enquiry nobody has opened yet still appears in the
    // pipeline as unassigned. The overview counts the same set, so the two
    // views cannot disagree about the size of the queue.
    .leftJoin(submissionLead, eq(submissionLead.submissionId, submissions.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(submissionLead.nextActionAt), desc(submissions.createdAt))
    .limit(limit);

  return rows.map((row) => {
    const lead = row.lead?.submissionId
      ? toLead(row.lead)
      : {
          submissionId: row.submissionId,
          owner: null,
          qualification: null,
          nextAction: null,
          nextActionAt: null,
          firstResponseAt: null,
          proposalStatus: null,
          internalNotes: null,
          updatedAt: null,
          updatedBy: null,
        };
    return {
      ...lead,
      createdAt: row.createdAt.toISOString(),
      type: row.type,
      email: row.email,
      outcome: row.outcome,
      valueUsd: row.valueUsd,
      due: leadDue(lead.nextActionAt),
    };
  });
}

export type LeadRow = Lead & {
  createdAt: string;
  type: string;
  email: string | null;
  outcome: string;
  valueUsd: string | null;
  /** Derived from `nextActionAt`, so a row and a filter cannot disagree. */
  due: LeadDue;
};

/** Leads due for a next action, newest due first, optionally one owner. */
export async function listLeadsDue(limit = 50, owner?: string | null): Promise<LeadRow[]> {
  const rows = await getDb()
    .select({
      lead: submissionLead,
      createdAt: submissions.createdAt,
      type: submissions.type,
      email: submissions.email,
      outcome: submissions.outcome,
      valueUsd: submissions.valueUsd,
    })
    .from(submissionLead)
    .innerJoin(submissions, eq(submissions.id, submissionLead.submissionId))
    .where(owner ? eq(submissionLead.owner, owner) : undefined)
    .orderBy(desc(submissionLead.nextActionAt), desc(submissions.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));

  return rows.map((row) => {
    const lead = toLead(row.lead);
    return {
      ...lead,
      createdAt: row.createdAt.toISOString(),
      type: row.type,
      email: row.email,
      outcome: row.outcome,
      valueUsd: row.valueUsd,
      due: leadDue(lead.nextActionAt),
    };
  });
}

function toLead(row: typeof submissionLead.$inferSelect): Lead {
  return {
    submissionId: row.submissionId,
    owner: row.owner,
    qualification: (row.qualification as Qualification | null) ?? null,
    nextAction: row.nextAction,
    nextActionAt: row.nextActionAt?.toISOString() ?? null,
    firstResponseAt: row.firstResponseAt?.toISOString() ?? null,
    proposalStatus: (row.proposalStatus as ProposalStatus | null) ?? null,
    internalNotes: row.internalNotes,
    updatedAt: row.updatedAt?.toISOString() ?? null,
    updatedBy: row.updatedBy,
  };
}