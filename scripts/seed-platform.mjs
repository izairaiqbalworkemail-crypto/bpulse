#!/usr/bin/env node
/**
 * Synthetic data for the Mission 005 customer journey.
 *
 * Guarded: it refuses to run unless DATABASE_URL points at localhost or
 * 127.0.0.1. It never touches a hosted database.
 *
 * Usage:
 *   DATABASE_URL=postgres://postgres@127.0.0.1:55432/mg5_int node scripts/seed-platform.mjs
 */
import { createHash } from "node:crypto";
import { Client } from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required.");
const host = new URL(url).hostname;
if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
  throw new Error(`Refusing to seed ${host}. This script is for an isolated local database only.`);
}

const digest = (value) => createHash("sha256").update(value).digest("hex");

const client = new Client({ connectionString: url });
await client.connect();

const q = (text, values = []) => client.query(text, values);

/** Insert or return an existing client by email. */
async function ensureClient(email, name) {
  const { rows } = await q(
    `insert into workspace_clients (email, display_name, verified_at)
     values ($1, $2, now())
     on conflict (email) do update set display_name = excluded.display_name
     returning id`,
    [email, name],
  );
  return rows[0].id;
}

async function ensureOrg(name) {
  const { rows } = await q(
    `insert into client_organizations (name) values ($1)
     on conflict do nothing returning id`,
    [name],
  );
  if (rows[0]) return rows[0].id;
  const existing = await q(`select id from client_organizations where name = $1`, [name]);
  return existing.rows[0].id;
}

/**
 * A session cookie the browser can use. The cookie value must be 64 hex
 * characters (the app validates that shape) and the database stores its sha256.
 */
async function sessionFor(clientId, label) {
  const token = createHash("sha256").update("m5:" + label + ":" + Date.now()).digest("hex");
  await q(`delete from workspace_sessions where digest = $1`, [digest(token)]);
  await q(
    `insert into workspace_sessions (digest, client_id, expires_at)
     values ($1, $2, now() + interval '7 days')`,
    [digest(token), clientId],
  );
  return token;
}

async function main() {
  // A clean slate. This database is isolated and disposable.
  await q(`truncate table
      deliverable_reviews, deliverable_versions, deliverables, project_updates,
      milestones, decision_records, knowledge_articles, handover_items,
      engagement_requests, engagement_participants, engagement_engineers,
      engagements, client_memberships, client_organizations, client_notifications,
      notification_preferences, project_documents, client_conversations,
      conversation_messages, submissions, workspace_sessions, workspace_clients
    restart identity cascade`);

  const ada = await ensureClient("ada@northwind.test", "Ada Okafor");
  const grace = await ensureClient("grace@cobalt.test", "Grace Lin");

  const northwind = await ensureOrg("Northwind Books");
  const cobalt = await ensureOrg("Cobalt Studio");

  // Memberships. Ada owns Northwind, Grace owns Cobalt.
  await q(
    `insert into client_memberships (organization_id, client_id, role, status, invited_by, invited_at, accepted_at)
     values ($1, $2, 'owner', 'active', 'studio@bpulse.dev', now(), now())
     on conflict (organization_id, client_id) do update set status = 'active', role = 'owner'`,
    [northwind, ada],
  );
  await q(
    `insert into client_memberships (organization_id, client_id, role, status, invited_by, invited_at, accepted_at)
     values ($1, $2, 'owner', 'active', 'studio@bpulse.dev', now(), now())
     on conflict (organization_id, client_id) do update set status = 'active', role = 'owner'`,
    [cobalt, grace],
  );

  // Engagement A — Northwind, active.
  const a = await q(
    `insert into engagements (organization_id, name, summary, stage, visibility, kept_project_ref, start_at, target_at, position)
     values ($1, 'Multilingual booking platform', 'A booking site for a small publishing studio, in English and Yoruba, with online payment.', 'active', 'published', 'kept-northwind-01', now() - interval '40 days', now() + interval '35 days', 0)
     on conflict do nothing returning id`,
    [northwind],
  );
  const engagementA = a.rows[0]?.id ?? (await q(`select id from engagements where kept_project_ref = 'kept-northwind-01'`)).rows[0].id;

  // Engagement B — Cobalt, scoping. Used to prove isolation.
  const b = await q(
    `insert into engagements (organization_id, name, summary, stage, visibility, kept_project_ref, position)
     values ($1, 'Member portal', 'A private area for members of the Cobalt community.', 'scoping', 'published', 'kept-cobalt-01', 1)
     on conflict do nothing returning id`,
    [cobalt],
  );
  const engagementB = b.rows[0]?.id ?? (await q(`select id from engagements where kept_project_ref = 'kept-cobalt-01'`)).rows[0].id;

  // Participants. Ada on A, Grace on B. Neither can see the other's project.
  for (const [engagementId, clientId] of [[engagementA, ada], [engagementB, grace]]) {
    await q(
      `insert into engagement_participants (engagement_id, client_id, role) values ($1, $2, 'owner')
       on conflict do nothing`,
      [engagementId, clientId],
    );
  }

  // Engineers.
  await q(`delete from engagement_engineers where engagement_id = $1`, [engagementA]);
  for (const [name, slug, role, position] of [
    ["Aneeb Iqbal", "aneeb", "Lead engineer", 0],
    ["Madiha Rehman", "madiha", "Product designer", 1],
  ]) {
    await q(
      `insert into engagement_engineers (engagement_id, name, slug, role, position) values ($1, $2, $3, $4, $5)`,
      [engagementA, name, slug, role, position],
    );
  }

  // Milestones.
  await q(`delete from milestones where engagement_id = $1`, [engagementA]);
  const milestoneData = [
    ["Agree the scope and the booking flow", "completed", now(-30), now(-24), "Aneeb Iqbal", null, false, 0],
    ["Design the listing and checkout screens", "completed", now(-20), now(-9), "Madiha Rehman", null, false, 1],
    ["Build the booking engine and payments", "active", now(-5), now(20), "Aneeb Iqbal", null, false, 2],
    ["Translate the site into Yoruba", "planned", now(20), now(45), "Aneeb Iqbal", "Needs the final list of phrases from you.", true, 3],
    ["Load test and go live", "planned", now(45), now(60), "Aneeb Iqbal", null, true, 4],
  ];
  for (const [title, status, target, completed, owner, dependency, isEstimate, position] of milestoneData) {
    await q(
      `insert into milestones (engagement_id, title, detail, status, target_at, completed_at, owner_name, dependency, is_estimate, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [engagementA, title, null, status, target, completed, owner, dependency, isEstimate, position],
    );
  }

  // Updates. One draft must never reach the client.
  await q(`delete from project_updates where engagement_id = $1`, [engagementA]);
  const updates = [
    ["Booking flow is agreed", "We mapped the five steps from choosing a date to paying. Two steps were merged so a customer can book in under a minute.", "A shorter flow means fewer people abandon a booking.", "Open the staging site and book a test slot. Nothing is charged.", null, "Aneeb Iqbal", "aneeb", "Tell us if the flow feels rushed.", "published", now(-26)],
    ["Checkout screens are ready", "The date picker, guest details and payment screen are built and match the approved design.", "This is the part a customer sees most, so it needed to be right.", "Open the checkout and try a booking with a test card.", "The payment form uses a test key only.", "Madiha Rehman", "madiha", "Check the labels on the payment screen.", "published", now(-12)],
    ["Payments are connected", "The booking engine now creates a real booking and records the payment against it.", "Bookings now exist in the system rather than only on screen.", "Book a slot and confirm it appears in the admin list.", null, "Aneeb Iqbal", "aneeb", "Nothing needed from you.", "published", now(-4)],
    ["Internal: Yoruba translation vendor", "Draft note about a translation vendor. Not client content.", null, null, null, "Aneeb Iqbal", "aneeb", null, "draft", null],
  ];
  for (const [title, changed, why, test, technical, engineer, slug, next, status, published] of updates) {
    await q(
      `insert into project_updates (engagement_id, title, changed, why_it_matters, client_can_test, technical_note, engineer_name, engineer_slug, next_step, status, published_at, version)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 1)`,
      [engagementA, title, changed, why, test, technical, engineer, slug, next, status, published],
    );
  }

  // Deliverables: one ready for review, one approved with history.
  await q(`delete from deliverables where engagement_id = $1`, [engagementA]);
  const ready = await q(
    `insert into deliverables (engagement_id, title, summary, status, position)
     values ($1, 'Booking engine', 'The date picker, availability rules and payment step.', 'ready', 0) returning id`,
    [engagementA],
  );
  const readyId = ready.rows[0].id;
  const readyVersion = await q(
    `insert into deliverable_versions (deliverable_id, version, notes, demo_url, status, submitted_by, submitted_at)
     values ($1, 1, 'First version for review. Test a booking with the test card 4242 4242 4242 4242.', 'https://example.com/booking-demo', 'submitted', 'Aneeb Iqbal', now() - interval '1 day') returning id`,
    [readyId],
  );
  void readyVersion;

  const approved = await q(
    `insert into deliverables (engagement_id, title, summary, status, position)
     values ($1, 'Checkout design', 'The visual design of the checkout screens.', 'approved', 1) returning id`,
    [engagementA],
  );
  const approvedId = approved.rows[0].id;
  const v1 = await q(
    `insert into deliverable_versions (deliverable_id, version, notes, status, submitted_by, submitted_at, reviewed_by, reviewed_at, review_note)
     values ($1, 1, 'First design pass.', 'changes_requested', 'Madiha Rehman', now() - interval '20 days', 'ada@northwind.test', now() - interval '18 days', 'The payment button needs more contrast.') returning id`,
    [approvedId],
  );
  const v2 = await q(
    `insert into deliverable_versions (deliverable_id, version, notes, status, submitted_by, submitted_at, reviewed_by, reviewed_at, review_note)
     values ($1, 2, 'Contrast fixed on the payment button and the error state.', 'approved', 'Madiha Rehman', now() - interval '16 days', 'ada@northwind.test', now() - interval '15 days', 'Approved. Looks right.') returning id`,
    [approvedId],
  );
  await q(
    `insert into deliverable_reviews (deliverable_version_id, decision, note, actor, actor_name, created_at)
     values ($1, 'changes_requested', 'The payment button needs more contrast.', 'client', 'Ada Okafor', now() - interval '18 days')`,
    [v1.rows[0].id],
  );
  await q(
    `insert into deliverable_reviews (deliverable_version_id, decision, note, actor, actor_name, created_at)
     values ($1, 'approved', 'Approved. Looks right.', 'client', 'Ada Okafor', now() - interval '15 days')`,
    [v2.rows[0].id],
  );

  // Decisions.
  await q(`delete from decision_records where engagement_id = $1`, [engagementA]);
  const decisions = [
    ["Use a hosted payment page", "Taking card details on our own form means a large compliance burden for a small studio.", "Own payment form; hosted payment page; invoice only.", "A hosted page keeps card data off our servers and is faster to build.", "Card data never reaches the booking server.", "Adds a small fee per booking and a redirect step.", "Aneeb Iqbal", now(-22)],
    ["Store availability in weekly blocks", "Customers book by date, but the studio thinks in weekly opening hours.", "Per-slot table; weekly blocks with exceptions; manual approval.", "Weekly blocks match how the studio works and need less maintenance.", "Changing opening hours is a single edit.", "A one-off slot needs an exception row.", "Aneeb Iqbal", now(-18)],
  ];
  for (const [decision, problem, alternatives, rationale, impact, tradeoffs, owner, decided] of decisions) {
    await q(
      `insert into decision_records (engagement_id, decision, problem, alternatives, rationale, impact, tradeoffs, owner_name, decided_at, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'published')`,
      [engagementA, decision, problem, alternatives, rationale, impact, tradeoffs, owner, decided],
    );
  }

  // Handbook.
  await q(`delete from knowledge_articles where engagement_id = $1`, [engagementA]);
  const articles = [
    ["how-the-booking-flow-works", "How the booking flow works", "guide", "A customer picks a date, chooses a slot, enters their details and pays. The booking is confirmed by email and appears in the studio admin list.\n\nIf a slot is taken while someone is paying, the payment is not captured and the customer is asked to choose another slot.", "Internal: the payment provider sandbox is not the live one."],
    ["changing-opening-hours", "Changing opening hours", "how_to", "Open the admin, choose Availability, and edit the weekly blocks. Save. The change applies to new bookings immediately; existing bookings keep their slot.\n\nTo close a single day, add an exception for that date rather than editing the whole week."],
    ["release-notes", "Release notes", "release", "Version 1.3 — Booking engine\n• Date picker and availability rules\n• Test-card payments\n• Booking confirmation email\n\nVersion 1.2 — Checkout design\n• New payment screen with stronger contrast"],
  ];
  for (const [slug, title, category, body, internal] of articles) {
    await q(
      `insert into knowledge_articles (engagement_id, slug, title, category, body, internal_note, status, updated_by)
       values ($1, $2, $3, $4, $5, $6, 'published', 'Aneeb Iqbal')`,
      [engagementA, slug, title, category, body, internal ?? null],
    );
  }

  // Handover.
  await q(`delete from handover_items where engagement_id = $1`, [engagementA]);
  const handover = [
    ["repository", "Source code", "transferred", "The repository is owned by Northwind Books. You have owner access.", "1password://engineering/repo"],
    ["hosting", "Hosting account", "in_progress", "The site runs on the studio's hosting account. Transfer is scheduled before launch.", "1password://engineering/hosting"],
    ["domain", "Domain name", "transferred", "The domain is registered in your name.", null],
    ["accounts", "Application accounts", "pending", "Admin and payment accounts will be transferred at handover.", "1password://engineering/accounts"],
    ["documentation", "This handbook", "transferred", "The handbook in the workspace is the operating documentation.", null],
    ["issues", "Known issues", "pending", "Two minor issues are listed in the roadmap and will be fixed before launch.", null],
  ];
  for (const [index, [area, label, status, instructions, credentialRef]] of handover.entries()) {
    await q(
      `insert into handover_items (engagement_id, area, label, owner_party, status, instructions, credential_ref, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        engagementA,
        area,
        label,
        status === "transferred" ? "Northwind Books" : "Breakthrough Pulse",
        status,
        instructions,
        credentialRef,
        index,
      ],
    );
  }

  // A conversation for the first request, so unread and messaging are real.
  const submission = await q(
    `insert into submissions (client_id, type, source, payload, email, status, outcome, request_id)
     values ($1, 'build', 'seed', $2::jsonb, $3, 'contacted', 'new', $4) returning id`,
    [ada, JSON.stringify({ name: "Ada Okafor", email: "ada@northwind.test", build: "A multilingual booking platform." }), "ada@northwind.test", `seed-${engagementA}`],
  );
  const submissionId = submission.rows[0].id;
  await q(
    `insert into engagement_requests (engagement_id, submission_id, client_id) values ($1, $2, $3) on conflict do nothing`,
    [engagementA, submissionId, ada],
  );
  await q(
    `insert into client_conversations (submission_id, client_id, status, last_message_at) values ($1, $2, 'open', now())
     on conflict (submission_id) do nothing`,
    [submissionId, ada],
  );
  await q(
    `insert into conversation_messages (submission_id, client_id, author, subject, body, channel, delivery, sender_type, read_at)
     values ($1, $2, 'studio@bpulse.dev', 'Your booking platform', 'Thank you for the detail. We have started on the booking flow and will publish the first update shortly.', 'email', 'sent', 'studio', now() - interval '3 hours')`,
    [submissionId, ada],
  );
  await q(
    `insert into conversation_messages (submission_id, client_id, author, subject, body, channel, delivery, sender_type, read_at)
     values ($1, $2, 'ada@northwind.test', null, 'Thank you. Can you confirm the payment provider?', 'portal', 'sent', 'client', null)`,
    [submissionId, ada],
  );

  // Notifications, one unread.
  await q(`delete from client_notifications where client_id in ($1, $2)`, [ada, grace]);
  await q(
    `insert into client_notifications (client_id, kind, title, body, href, delivery)
     values ($1, 'deliverable', 'Booking engine is ready for review', 'Version 1 of the booking engine is ready for you to review.', $2, 'pending')`,
    [ada, `/workspace/projects/${engagementA}/deliverables`],
  );
  await q(
    `insert into client_notifications (client_id, kind, title, body, href, delivery)
     values ($1, 'update', 'Payments are connected', 'The booking engine now records a payment against each booking.', $2, 'sent')`,
    [ada, `/workspace/projects/${engagementA}/updates`],
  );

  // Sessions the browser can use.
  const adaToken = await sessionFor(ada, "ada");
  const graceToken = await sessionFor(grace, "grace");

  console.log(
    JSON.stringify(
      {
        engagementA,
        engagementB,
        submissionId,
        cookies: {
          "pulse-client-dev": adaToken,
          "pulse-client-dev:grace": graceToken,
        },
        urls: {
          ada: `http://localhost:3280/workspace/projects/${engagementA}`,
          grace: `http://localhost:3280/workspace/projects/${engagementB}`,
        },
      },
      null,
      2,
    ),
  );
}

function now(offsetDays) {
  return new Date(Date.now() + offsetDays * 86_400_000);
}

await main();
await client.end();
