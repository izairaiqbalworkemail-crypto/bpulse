-- Optional client-visible context, independent of the date revision history.
ALTER TABLE milestones
  ADD COLUMN delay_reason text,
  ADD COLUMN recovery_plan text;
