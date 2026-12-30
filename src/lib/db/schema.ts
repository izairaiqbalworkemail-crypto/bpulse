import { pgTable, integer, text, timestamp, jsonb, uuid, numeric, bigint, boolean, uniqueIndex, index, foreignKey } from "drizzle-orm/pg-core";
import type { MatchOutcome, MatchResult } from "@/lib/match/types";
import type { PreliminaryRead } from "@/lib/read/types";

export const workspaceClients = pgTable("workspace_clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  /** First name from the client's own enquiry, for a personal welcome. */
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  /** When the client last opened the workspace. Sets the "since your last visit" window. */
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
});

function credentials() {
  return {
    digest: text("digest").primaryKey(),
    clientId: uuid("client_id").notNull().references(() => workspaceClients.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  };
}

export const studioLinkUses = pgTable("studio_link_uses", {
  digest: text("digest").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [index("studio_link_uses_expiry").on(table.expiresAt)]);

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

export const messageDrafts = pgTable("workspace_message_drafts", {
  id: uuid("id").primaryKey(),
  clientId: uuid("client_id").notNull(),
  submissionId: uuid("submission_id").notNull(),
  body: text("body").notNull(),
  replyTo: uuid("reply_to"),
  updatedAt: timestamp("updated_at", {withTimezone:true}).notNull().defaultNow()
});

/**
 * A published, client-facing reply. Written before the email is attempted so a
 * delivery failure never removes what the client may read. The composite FK
 * (migration 0009) ties it to a submission owned by the same client.
 */
export const clientReplies = pgTable("conversation_messages", {
  replyTo: uuid("reply_to"),
  saved: boolean("client_saved").notNull().default(false),
  acknowledged: boolean("client_acknowledged").notNull().default(false),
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
  profile: jsonb("profile").notNull().default({}),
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
  introduction: text("introduction"),
  portfolio: text("portfolio"),
  state: text("state").notNull().default("active"),
  assignee: text("assignee"),
  interviewAt: timestamp("interview_at", { withTimezone: true }),
  sample: jsonb("sample"),
  offer: jsonb("offer"),
  onboarding: jsonb("onboarding"),
  privacyRequest: text("privacy_request"),
});

export const careerMessages = pgTable("career_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: text("application_id").notNull().references(() => applications.id),
  kind: text("kind").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
  attempts: integer("attempts").notNull().default(0),
  state: text("state").notNull().default("queued"),
  providerId: text("provider_id"),
  accessDigest: text("access_digest").unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  usedAt: timestamp("used_at", { withTimezone: true }),
}, (table) => [
  index("career_delivery").on(table.state, table.availableAt),
  index("career_thread").on(table.applicationId, table.createdAt),
]);

export const careerSessions = pgTable("career_sessions", {
  digest: text("digest").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [index("career_expiry").on(table.expiresAt)]);

export const careerReviews = pgTable("career_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: text("application_id").notNull().references(() => applications.id),
  reviewer: text("reviewer").notNull(),
  decision: text("decision"),
  assessment: jsonb("assessment"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("career_reviews_application_id_reviewer_key").on(table.applicationId, table.reviewer),
  index("reviewer_queue").on(table.reviewer, table.submittedAt),
]);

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

/* ── Client platform (migrations 0014–0016) ──────────────────────────────
 *
 * bpulse owns client identity, access and the client-facing surface. Kept owns
 * delivery; `engagements.keptProjectRef` is the opaque studio-side reference to
 * it and is never selected for a client.
 *
 * Access to an engagement requires BOTH an active membership in its
 * organization and an explicit participant row. See `@/lib/platform/access`.
 */

export const clientOrganizations = pgTable("client_organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ClientOrganization = typeof clientOrganizations.$inferSelect;

export const clientMemberships = pgTable(
  "client_memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => clientOrganizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => workspaceClients.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("invited"),
    invitedBy: text("invited_by"),
    invitedAt: timestamp("invited_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("client_memberships_org_client_idx").on(table.organizationId, table.clientId),
    index("client_memberships_client_idx").on(table.clientId, table.status),
  ],
);

export type ClientMembership = typeof clientMemberships.$inferSelect;

export const engagements = pgTable(
  "engagements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => clientOrganizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    summary: text("summary"),
    stage: text("stage").notNull().default("scoping"),
    visibility: text("visibility").notNull().default("published"),
    /** Studio-side only. Never selected for a client. */
    keptProjectRef: text("kept_project_ref"),
    timeZone: text("time_zone").notNull().default("UTC"),
    coverId: uuid("cover_id"),
    startAt: timestamp("start_at", { withTimezone: true }),
    targetAt: timestamp("target_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    position: bigint("position", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("engagements_org_idx").on(table.organizationId, table.position, table.createdAt),
    index("engagements_kept_idx").on(table.keptProjectRef),
  ],
);

export type Engagement = typeof engagements.$inferSelect;

export const engagementParticipants = pgTable(
  "engagement_participants",
  {
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => workspaceClients.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("engagement_participants_client_idx").on(table.clientId),
  ],
);

export const engagementRequests = pgTable(
  "engagement_requests",
  {
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id").notNull(),
    clientId: uuid("client_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("engagement_requests_engagement_idx").on(table.engagementId),
    foreignKey({
      columns: [table.clientId, table.submissionId],
      foreignColumns: [submissions.clientId, submissions.id],
    }).onDelete("cascade"),
  ],
);

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    detail: text("detail"),
    status: text("status").notNull().default("planned"),
    targetAt: timestamp("target_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ownerName: text("owner_name"),
    dependency: text("dependency"),
    previousTargetAt: timestamp("previous_target_at", { withTimezone: true }),
    revisionReason: text("revision_reason"),
    delayReason: text("delay_reason"),
    recoveryPlan: text("recovery_plan"),
    clientAction: text("client_action"),
    isEstimate: boolean("is_estimate").notNull().default(false),
    position: bigint("position", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("milestones_engagement_idx").on(table.engagementId, table.position, table.targetAt)],
);

export type Milestone = typeof milestones.$inferSelect;

export const projectUpdates = pgTable(
  "project_updates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    changed: text("changed").notNull(),
    whyItMatters: text("why_it_matters"),
    clientCanTest: text("client_can_test"),
    technicalNote: text("technical_note"),
    evidenceUrl: text("evidence_url"),
    screenshotId: uuid("screenshot_id"),
    milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
    engineerName: text("engineer_name"),
    engineerSlug: text("engineer_slug"),
    nextStep: text("next_step"),
    status: text("status").notNull().default("draft"),
    version: bigint("version", { mode: "number" }).notNull().default(1),
    keptUpdateRef: text("kept_update_ref"),
    createdBy: text("created_by"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_updates_kept_ref_idx").on(table.engagementId, table.keptUpdateRef),
    index("project_updates_published_idx").on(table.engagementId, table.publishedAt),
  ],
);

export type ProjectUpdate = typeof projectUpdates.$inferSelect;

export const deliverables = pgTable(
  "deliverables",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    summary: text("summary"),
    status: text("status").notNull().default("draft"),
    position: bigint("position", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("deliverables_engagement_idx").on(table.engagementId, table.position, table.createdAt)],
);

export type Deliverable = typeof deliverables.$inferSelect;

export const deliverableVersions = pgTable(
  "deliverable_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deliverableId: uuid("deliverable_id")
      .notNull()
      .references(() => deliverables.id, { onDelete: "cascade" }),
    version: bigint("version", { mode: "number" }).notNull(),
    notes: text("notes"),
    demoUrl: text("demo_url"),
    screenshotId: uuid("screenshot_id"),
    reviewGuide: text("review_guide"),
    walkthroughUrl: text("walkthrough_url"),
    fileIds: jsonb("file_ids").$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("submitted"),
    submittedBy: text("submitted_by"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("deliverable_versions_deliverable_version_idx").on(table.deliverableId, table.version),
    index("deliverable_versions_deliverable_idx").on(table.deliverableId, table.version),
  ],
);

export type DeliverableVersion = typeof deliverableVersions.$inferSelect;

export const deliverableReviews = pgTable(
  "deliverable_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deliverableVersionId: uuid("deliverable_version_id")
      .notNull()
      .references(() => deliverableVersions.id, { onDelete: "cascade" }),
    decision: text("decision").notNull(),
    note: text("note"),
    actor: text("actor").notNull(),
    actorName: text("actor_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("deliverable_reviews_version_idx").on(table.deliverableVersionId, table.createdAt)],
);

export const projectDocuments = pgTable(
  "project_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    deliverableId: uuid("deliverable_id").references(() => deliverables.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("general"),
    storageKey: text("storage_key").notNull().unique(),
    byteSize: bigint("byte_size", { mode: "number" }).notNull().default(0),
    mimeType: text("mime_type").notNull().default("application/octet-stream"),
    checksum: text("checksum"),
    version: bigint("version", { mode: "number" }).notNull().default(1),
    uploadedBy: text("uploaded_by"),
    status: text("status").notNull().default("quarantined"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [index("project_documents_engagement_idx").on(table.engagementId, table.category, table.createdAt)],
);

export type ProjectDocument = typeof projectDocuments.$inferSelect;

export const decisionRecords = pgTable(
  "decision_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    decision: text("decision").notNull(),
    problem: text("problem"),
    alternatives: text("alternatives"),
    rationale: text("rationale"),
    impact: text("impact"),
    tradeoffs: text("tradeoffs"),
    ownerName: text("owner_name"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("decision_records_engagement_idx").on(table.engagementId, table.decidedAt)],
);

export const knowledgeArticles = pgTable(
  "knowledge_articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id").references(() => engagements.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    category: text("category").notNull().default("guide"),
    body: text("body").notNull(),
    internalNote: text("internal_note"),
    status: text("status").notNull().default("draft"),
    updatedBy: text("updated_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("knowledge_articles_published_idx").on(table.engagementId, table.category, table.title),
    index("knowledge_articles_slug_idx").on(table.slug),
  ],
);

export type KnowledgeArticle = typeof knowledgeArticles.$inferSelect;

export const handoverItems = pgTable(
  "handover_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    area: text("area").notNull(),
    label: text("label").notNull(),
    ownerParty: text("owner_party"),
    status: text("status").notNull().default("pending"),
    instructions: text("instructions"),
    credentialRef: text("credential_ref"),
    position: bigint("position", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("handover_items_engagement_idx").on(table.engagementId, table.position)],
);

export const clientNotifications = pgTable(
  "client_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => workspaceClients.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    delivery: text("delivery").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("client_notifications_client_idx").on(table.clientId, table.createdAt),
    index("client_notifications_unread_idx").on(table.clientId, table.createdAt),
  ],
);

export type ClientNotification = typeof clientNotifications.$inferSelect;

export const notificationPreferences = pgTable("notification_preferences", {
  clientId: uuid("client_id")
    .notNull()
    .references(() => workspaceClients.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const engagementEngineers = pgTable(
  "engagement_engineers",
  {
    engagementId: uuid("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug"),
    role: text("role").notNull().default("engineer"),
    responsibility: text("responsibility"),
    position: bigint("position", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("engagement_engineers_engagement_idx").on(table.engagementId, table.position)],
);
