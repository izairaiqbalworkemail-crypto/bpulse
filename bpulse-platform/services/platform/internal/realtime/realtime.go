// Package realtime records durable workspace hints and fans them out.
//
// An event is a hint, never the source of truth. The payload carries
// identifiers only; the subscriber re-fetches authorized content. A lost
// notification costs a reconnect replay, never a business record.
package realtime

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// Event is one durable hint.
type Event struct {
	Seq            int64     `json:"seq"`
	Type           string    `json:"type"`
	OrganizationID uuid.UUID `json:"org"`
	ProjectID      uuid.UUID `json:"project,omitempty"`
	ConversationID uuid.UUID `json:"conversation,omitempty"`
	ResourceType   string    `json:"resource_type,omitempty"`
	ResourceID     uuid.UUID `json:"resource,omitempty"`
	Audience       string    `json:"audience,omitempty"`
	AudienceUserID uuid.UUID `json:"audience_user,omitempty"`
}

// Emit writes the event in the caller's transaction and notifies listeners
// on commit. Call it after the business rows are written, before commit.
func Emit(ctx context.Context, tx pgx.Tx, e Event) error {
	if e.OrganizationID == uuid.Nil || e.Type == "" {
		return fmt.Errorf("realtime event is incomplete")
	}
	if e.Audience == "" {
		e.Audience = "org"
	}
	_, err := tx.Exec(ctx, `
		SELECT public.bp_emit_workspace_event($1, $2, $3, $4, $5, $6, $7, $8)`,
		e.OrganizationID, e.Type,
		nilUUID(e.ProjectID), nilUUID(e.ConversationID),
		nullIfEmpty(e.ResourceType), nilUUID(e.ResourceID),
		e.Audience, nilUUID(e.AudienceUserID))
	return err
}

func nilUUID(id uuid.UUID) any {
	if id == uuid.Nil {
		return nil
	}
	return id
}

func nullIfEmpty(s string) any {
	if s == "" {
		return nil
	}
	return s
}

// Parse decodes a NOTIFY payload. Unknown shapes are ignored by the hub.
func Parse(payload string) (Event, error) {
	var e Event
	if err := json.Unmarshal([]byte(payload), &e); err != nil {
		return Event{}, err
	}
	return e, nil
}

// Visible reports whether a subscriber may receive this hint. Private
// content is never in the payload; this only decides who is told that
// something changed.
func Visible(e Event, userID uuid.UUID, staff bool) bool {
	if staff {
		return true
	}
	switch e.Audience {
	case "", "org":
		return true
	case "staff":
		return false
	case "user":
		return e.AudienceUserID == userID
	default:
		return false
	}
}
