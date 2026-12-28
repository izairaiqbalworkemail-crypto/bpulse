// Package audit appends security-relevant events. Rows are insert-only:
// the application role is never granted UPDATE or DELETE.
package audit

import (
	"context"
	"encoding/json"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type Event struct {
	OrganizationID *uuid.UUID
	ActorID        *uuid.UUID
	ActorKind      string // user | staff | system | integration
	Action         string
	ResourceType   string
	ResourceID     *uuid.UUID
	Metadata       map[string]any
	IP             string
}

// Record writes one audit event inside the caller's transaction. Passing the
// transaction means the audit row and the change it describes commit or
// roll back together.
func Record(ctx context.Context, tx pgx.Tx, e Event) error {
	if e.ActorKind == "" {
		e.ActorKind = "system"
	}

	metadata := "{}"
	if len(e.Metadata) > 0 {
		b, err := json.Marshal(e.Metadata)
		if err != nil {
			return err
		}
		metadata = string(b)
	}

	var org, actor, resource any
	if e.OrganizationID != nil {
		org = e.OrganizationID.String()
	}
	if e.ActorID != nil {
		actor = e.ActorID.String()
	}
	if e.ResourceID != nil {
		resource = e.ResourceID.String()
	}

	_, err := tx.Exec(ctx, `
		INSERT INTO audit_events
			(organization_id, actor_id, actor_kind, action, resource_type, resource_id, metadata, ip)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, '')::inet)`,
		org, actor, e.ActorKind, e.Action, e.ResourceType, resource, metadata, e.IP)

	return err
}
