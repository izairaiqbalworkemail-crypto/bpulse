-- Internal lead management for one enquiry (migration 0011).
--
-- Additive only: a new table, no change to `submissions`, and nothing here is
-- ever read by the client workspace. The client surface selects four columns
-- from `submissions` and never joins this table, so internal commercial
-- information stays on the studio side of the seam.
CREATE TABLE IF NOT EXISTS "submission_lead" (
	"submission_id" uuid PRIMARY KEY REFERENCES "submissions"("id") ON DELETE CASCADE,
	"owner" text,
	"qualification" text,
	"next_action" text,
	"next_action_at" timestamp with time zone,
	"first_response_at" timestamp with time zone,
	"proposal_status" text,
	"internal_notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "submission_lead_owner_idx" ON "submission_lead" USING btree ("owner");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "submission_lead_next_idx" ON "submission_lead" USING btree ("next_action_at");
