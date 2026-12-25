-- Attribution for an enquiry: which page produced it and where the visitor came from.
-- Additive only. No existing column is touched, and no row is rewritten.
ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "landing_path" text;
ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "referrer_host" text;
ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "campaign" text;
