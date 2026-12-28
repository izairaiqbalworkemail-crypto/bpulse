import { pgTable, text, timestamp, jsonb, uuid, numeric, uniqueIndex, index, foreignKey } from "drizzle-orm/pg-core";
import type { MatchOutcome, MatchResult } from "@/lib/match/types";
import type { PreliminaryRead } from "@/lib/read/types";

export const workspaceClients = pgTable("workspace_clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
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
export const clientReplies = pgTable("client_replies", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  submissionId: uuid("submission_id").notNull(),
  clientId: uuid("client_id").notNull(),
  author: text("author").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  channel: text("channel").notNull().default("email"),
  delivery: text("delivery").notNull().default("pending"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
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
