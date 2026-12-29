// Package notify writes the notification row and its outbox event in the
// caller's transaction, for every current participant of a project except
// the actor. The outbox relay turns each event into one durable email job;
// nothing is sent inside the request.
package notify

import (
	"context"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

// Event is one business occurrence to tell project participants about.
type Event struct {
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	// ActorID is excluded from recipients: nobody is notified of their own act.
	ActorID uuid.UUID
	// Kind matches the notifications table check constraint:
	// deliverable | update | decision | milestone | system.
	Kind  string
	Title string
	Body  string
	Href  string
	// ResourceType and ResourceID make the notice resolvable and revocable.
	ResourceType string
	ResourceID   uuid.UUID
	// EventType routes the outbox: deliverable.submitted,
	// deliverable.reviewed, document.published, handover.confirmed,
	// update.published.
	EventType string
	// StaffToo includes internal (staff-side) participants. Client-only
	// events such as document publication leave it false.
	StaffToo bool
}

// Participants writes one notification per recipient and one outbox event
// per notification. The idempotency key is resource-and-recipient scoped and
// unique, so a duplicated business event fails loudly instead of notifying
// twice. No ON CONFLICT clause: with row-level security, a speculative
// insert is also checked against the SELECT policy, and the outbox is not
// client-readable. Callers de-duplicate at the business level (idempotent
// reviews and confirmations return before notifying).
func Participants(ctx context.Context, tx pgx.Tx, e Event) error {
	recipients := `
		SELECT pp.user_id FROM project_participants pp
		 WHERE pp.project_id = $8 AND pp.revoked_at IS NULL
		   AND pp.visibility = 'published'`
	if e.StaffToo {
		// Staff are reached through their assignment to the project, not
		// through participant rows, which are the client-facing roster.
		recipients = `
		SELECT pp.user_id FROM project_participants pp
		 WHERE pp.project_id = $8 AND pp.revoked_at IS NULL
		   AND pp.visibility IN ('published', 'internal')
		UNION
		SELECT sa.user_id FROM staff_assignments sa
		 WHERE sa.project_id = $8`
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO notifications
			(organization_id, user_id, kind, title, body, href, resource_type, resource_id, event_type, suppressed_at)
		SELECT $1, r.user_id, $2, $3, NULLIF($4, ''), NULLIF($5, ''), $6, $7, $10,
		       CASE WHEN public.bp_in_app_allowed(r.user_id, $1, $10) THEN NULL ELSE now() END
		  FROM (`+recipients+`) r
		 WHERE r.user_id <> $9`,
		e.OrganizationID, e.Kind, e.Title, e.Body, e.Href,
		e.ResourceType, e.ResourceID, e.ProjectID, e.ActorID, e.EventType); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO outbox_events
			(organization_id, aggregate_type, aggregate_id, event_type, payload, idempotency_key)
		SELECT $1::uuid, $2::text, $3::uuid, $4::text,
		       jsonb_build_object('notification_id', n.id, 'recipient_id', n.user_id),
		       $4::text || ':' || $3::uuid::text || ':' || n.user_id::text
		  FROM notifications n
		 WHERE n.resource_id = $3::uuid AND n.resource_type = $2::text
		   AND n.user_id <> $5::uuid`,
		e.OrganizationID, e.ResourceType, e.ResourceID, e.EventType, e.ActorID); err != nil {
		return err
	}

	// Identifiers only. Each recipient re-fetches their own notices.
	return realtime.Emit(ctx, tx, realtime.Event{
		Type: "notification.created", OrganizationID: e.OrganizationID,
		ProjectID: e.ProjectID, ResourceType: e.ResourceType, ResourceID: e.ResourceID,
	})
}
