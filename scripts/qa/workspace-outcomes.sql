-- Internal operator report. No names, message text, project keys or event stream.
-- Only populations of at least five observations contribute timing summaries.
WITH first_enquiry AS (
 SELECT client_id, min(created_at) AS received FROM submissions
 WHERE client_id IS NOT NULL GROUP BY client_id
), verification AS (
 SELECT extract(epoch from (c.verified_at-f.received)) AS seconds
 FROM first_enquiry f JOIN workspace_clients c ON c.id=f.client_id
 WHERE c.verified_at>=f.received AND f.received>=now()-interval '30 days'
), approvals AS (
 SELECT extract(epoch from (reviewed_at-submitted_at)) AS seconds
 FROM deliverable_versions WHERE status='approved' AND reviewed_at>=submitted_at
 AND reviewed_at>=now()-interval '30 days'
), latest AS (
 SELECT DISTINCT ON (submission_id) submission_id,sender_type,created_at
 FROM conversation_messages ORDER BY submission_id,created_at DESC,id DESC
), waiting AS (
 SELECT count(*) AS amount FROM latest l JOIN client_conversations t USING(submission_id)
 WHERE l.sender_type='client' AND t.status='open' AND l.created_at<now()-interval '24 hours'
)
SELECT
 (SELECT CASE WHEN count(*)>=5 THEN round((percentile_cont(0.5) WITHIN GROUP (ORDER BY seconds))::numeric) END FROM verification) AS median_first_verification_seconds,
 (SELECT CASE WHEN count(*)>=5 THEN round((percentile_cont(0.5) WITHIN GROUP (ORDER BY seconds))::numeric) END FROM approvals) AS median_approval_seconds,
 (SELECT amount FROM waiting) AS open_threads_awaiting_studio_over_24h;
