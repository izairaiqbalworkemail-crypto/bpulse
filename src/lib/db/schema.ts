import { pgTable, text, timestamp, jsonb, uuid, numeric, bigint, uniqueIndex, index, foreignKey } from "drizzle-orm/pg-core";
import type { MatchOutcome, MatchResult } from "@/lib/match/types";
import type { PreliminaryRead } from "@/lib/read/types";

export const workspaceClients = pgTable("workspace_clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  /** First name from the client's own enquiry, for a personal welcome. */
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

function credentials() {
  return {
    digest: text("digest").primaryKey(),
    clientId: uuid("client_id").notNull().references(() => workspaceClients.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  };
}

export const workspaceLinks = pgTable("workspace_links", credentials());
export const workspaceSessions = pgTable("workspace_sessions", credentials());

export const transactionalMail = pgTable("transactional_mail", {
  providerId: text("provider_id").primaryKey(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
  outcome: text("outcome").notNull().default("accepted"),
  eventAt: timestamp("event_at", { withTimezone: true }),
});

export const submissions = pgTable("submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  clientId: uuid("client_id").references(() => workspaceClients.id),
  requestDigest: text("request_digest"),
  type: text("type").notNull(),
  source: text("source"),
  payload: jsonb("payload").notNull(),
  email: text("email"),
  status: text("status").notNull().default("received"),
  budget: text("budget"),
  timeline: text("timeline"),
  state: text("state"),
  outcome: text("outcome").notNull().default("new"),
  outcomeAt: timestamp("outcome_at", { withTimezone: true }),
  valueUsd: numeric("value_usd", { precision: 12, scale: 2 }),
  requestId: text("request_id").notNull().unique(),
  /** The page that produced the enquiry, e.g. /check. */
  landingPath: text("landing_path"),
  /** The external host the visitor came from, when there was one. */
  referrerHost: text("referrer_host"),
  /** utm_campaign or an equivalent, when the client sends one. */
  campaign: text("campaign"),
}, (table) => [
  /** Backs the composite FK from client_replies; also the workspace order key. */
  uniqueIndex("submissions_client_pair").on(table.clientId, table.id),
]);

export type Submission = typeof submissions.$inferSelect;
export type NewSubmission = typeof submissions.$inferInsert;

/**
 * A published, client-facing reply. Written before the email is attempted so a
 * delivery failure never removes what the client may read. The composite FK
 * (migration 0009) ties it to a submission owned by the same client.
 */
export const clientReplies = pgTable("conversation_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  submissionId: uuid("submission_id").notNull(),
  clientId: uuid("client_id").notNull(),
  /** The sender's identity: a staff email for studio rows, the client email otherwise. */
  author: text("author").notNull(),
  /** A studio letter has a subject; a client message does not. */
  subject: text("subject"),
  body: text("body").notNull(),
  /** 'email' for a published studio reply, 'portal' for a client message. */
  channel: text("channel").notNull().default("email"),
  /** Notification delivery state: pending, sent, failed. */
  delivery: text("delivery").notNull().default("pending"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  /** 'studio' or 'client'. Existing rows are studio replies. */
  senderType: text("sender_type").notNull().default("studio"),
  /** When the recipient read it. Null means the other side has not. */
  readAt: timestamp("read_at", { withTimezone: true }),
}, (table) => [
  index("client_replies_submission_idx").on(table.submissionId, table.createdAt),
  index("client_replies_client_idx").on(table.clientId, table.createdAt),
  foreignKey({
    columns: [table.clientId, table.submissionId],
    foreignColumns: [submissions.clientId, submissions.id],
  }).onDelete("cascade"),
]);

export type ClientReply = typeof clientReplies.$inferSelect;
export type NewClientReply = typeof clientReplies.$inferInsert;

/**
 * One conversation per request (migration 0012). Its lifecycle state and last
 * activity. Unread counts are derived from client_replies.read_at, not stored,
 * so they cannot drift. The composite FK ties it to a submission owned by the
 * same client.
 */
export const clientConversations = pgTable("client_conversations", {
  submissionId: uuid("submission_id").primaryKey(),
  clientId: uuid("client_id").notNull(),
  status: text("status").notNull().default("open"),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("client_conversations_client_idx").on(table.clientId, table.updatedAt),
  index("client_conversations_status_idx").on(table.status, table.updatedAt),
  foreignKey({
    columns: [table.clientId, table.submissionId],
    foreignColumns: [submissions.clientId, submissions.id],
  }).onDelete("cascade"),
]);

export type ClientConversation = typeof clientConversations.$inferSelect;

/**
 * A local, client-safe projection of approved Kept delivery state (migration
 * 0010). Only a status string and an approved public representative slug cross
 * the seam. The composite FK ties a row to a submission owned by the same
 * client, so a projection can never belong to another client.
 */
export const clientProjectView = pgTable("client_project_view", {
  submissionId: uuid("submission_id").primaryKey(),
  clientId: uuid("client_id").notNull(),
  status: text("status"),
  representative: text("representative"),
  sourceVersion: bigint("source_version", { mode: "number" }).notNull().default(0),
  syncState: text("sync_state").notNull().default("pending"),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("client_project_view_client_idx").on(table.clientId, table.updatedAt),
  foreignKey({
    columns: [table.clientId, table.submissionId],
    foreignColumns: [submissions.clientId, submissions.id],
  }).onDelete("cascade"),
]);

export type ClientProjectView = typeof clientProjectView.$inferSelect;

/**
 * Durable synchronization work (migration 0010). The primary key is the
 * idempotency key; attempts + nextAttemptAt implement bounded backoff.
 */
export const clientSyncQueue = pgTable("client_sync_queue", {
  submissionId: uuid("submission_id").primaryKey(),
  clientId: uuid("client_id").notNull(),
  attempts: bigint("attempts", { mode: "number" }).notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("client_sync_queue_due_idx").on(table.nextAttemptAt),
  foreignKey({
    columns: [table.clientId, table.submissionId],
    foreignColumns: [submissions.clientId, submissions.id],
  }).onDelete("cascade"),
]);

export type ClientSyncQueue = typeof clientSyncQueue.$inferSelect;

export const matchEvents = pgTable("match_events", {
  id: uuid("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  inputHash: text("input_hash").notNull(),
  description: text("description").notNull(),
  stage: text("stage"),
  stack: jsonb("stack").$type<string[]>().notNull(),
  urgency: text("urgency"),
  results: jsonb("results").$type<MatchResult[]>().notNull(),
  confidence: text("confidence").notNull(),
  session: text("session").notNull(),
  outcome: jsonb("outcome").$type<MatchOutcome>(),
});

export const reads = pgTable("reads", {
  token: uuid("token").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  source: text("source").notNull(),
  email: text("email"),
  title: text("title").notNull(),
  document: jsonb("document").$type<PreliminaryRead>().notNull(),
});

export const matchOutcomes = pgTable("match_outcomes", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchEventId: uuid("match_event_id").notNull(),
  outcome: text("outcome").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roles = pgTable("roles", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  pod: text("pod").notNull(),
  status: text("status").notNull(),
  location: text("location").notNull(),
  band: text("band").notNull(),
  summary: text("summary").notNull(),
});

export const applications = pgTable("applications", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  roleId: text("role_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  gate: text("gate").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  source: text("source").notNull(),
});

export const diagnostics = pgTable("diagnostics", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull(),
  token: text("token").notNull().unique(),
  variant: text("variant").notNull(),
  openedAt: timestamp("opened_at", { withTimezone: true }),
  dueAt: timestamp("due_at", { withTimezone: true }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  payload: jsonb("payload"),
  draft: jsonb("draft"),
  scores: jsonb("scores"),
  reviewerIds: jsonb("reviewer_ids"),
  reviewerNote: text("reviewer_note"),
});

export const gateEvents = pgTable("gate_events", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull(),
  gate: text("gate").notNull(),
  outcome: text("outcome").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  noteInternal: text("note_internal").notNull(),
});

export const legalDocs = pgTable("legal_docs", {
  slug: text("slug").primaryKey(),
  version: text("version").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  status: text("status").notNull(),
  changelog: jsonb("changelog").notNull(),
});

/**
 * Internal lead management (migration 0011).
 *
 * One row per enquiry, studio-side only. The client workspace never joins this
 * table, so `internal_notes`, `owner` and `proposal_status` cannot reach a
 * client. `outcome` and `value_usd` already live on `submissions` and are the
 * won/lost and commercial-value fields; they are not duplicated here.
 */
export const submissionLead = pgTable(
  "submission_lead",
  {
    submissionId: uuid("submission_id")
      .primaryKey()
      .references(() => submissions.id, { onDelete: "cascade" }),
    owner: text("owner"),
    qualification: text("qualification"),
    nextAction: text("next_action"),
    nextActionAt: timestamp("next_action_at", { withTimezone: true }),
    firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
    proposalStatus: text("proposal_status"),
    internalNotes: text("internal_notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text("updated_by"),
  },
  (table) => [
    index("submission_lead_owner_idx").on(table.owner),
    index("submission_lead_next_idx").on(table.nextActionAt),
  ],
);

export type SubmissionLead = typeof submissionLead.$inferSelect;
export type NewSubmissionLead = typeof submissionLead.$inferInsert;
