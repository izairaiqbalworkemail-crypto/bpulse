// Package handover is the permanent record of giving a product back:
// ownership of code, hosting, domains, infrastructure, documentation,
// third-party services, outstanding responsibilities and operating
// instructions — and the client's acknowledgement that they received it.
//
// Completion is derived, never typed: done over applicable. No plaintext
// credential is ever stored; an item records where and how ownership moved,
// not the secret itself.
package handover

import (
	"context"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notify"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

// Areas, in the order a handover is read.
var Areas = []string{
	"source_code", "hosting", "domains", "infrastructure",
	"documentation", "services", "responsibilities", "instructions",
}

// Item is one transferable thing.
type Item struct {
	ID        uuid.UUID `json:"id"`
	Area      string    `json:"area"`
	Title     string    `json:"title"`
	Detail    string    `json:"detail"`
	Status    string    `json:"status"`
	OwnerName string    `json:"owner_name"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Confirmation is the client's acknowledgement.
type Confirmation struct {
	ConfirmedName string    `json:"confirmed_name"`
	Note          string    `json:"note"`
	ConfirmedAt   time.Time `json:"confirmed_at"`
}

// State is the whole handover for one project.
type State struct {
	Items []Item `json:"items"`
	// Done and Applicable derive the completion indicator: done/applicable.
	Done         int           `json:"done"`
	Applicable   int           `json:"applicable"`
	Confirmation *Confirmation `json:"confirmation"`
}

type Service struct {
	db *platform.DB
}

func NewService(db *platform.DB) *Service { return &Service{db: db} }

// Looks like a secret: long token-ish strings, key material, or an
// assignment of a password-like field. Refused outright — a handover item
// explains where ownership went, never carries the credential.
var secretish = regexp.MustCompile(`(?i)(-----BEGIN|AKIA[0-9A-Z]{16}|password\s*[:=]\s*\S|secret\s*[:=]\s*\S|api[_-]?key\s*[:=]\s*\S|token\s*[:=]\s*\S{12})`)

// ItemInput creates or updates one item.
type ItemInput struct {
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	ItemID         uuid.UUID // zero: create
	Area           string
	Title          string
	Detail         string
	Status         string
	OwnerName      string
	ActorID        uuid.UUID
	IP             string
}

func (s *Service) UpsertItem(ctx context.Context, actor platform.Actor, in ItemInput) (Item, error) {
	var out Item

	title := strings.TrimSpace(in.Title)
	if len(title) < 2 || len(title) > 160 {
		return out, platform.BadRequest("invalid_title", "give the item a title")
	}
	valid := false
	for _, a := range Areas {
		if in.Area == a {
			valid = true
			break
		}
	}
	if !valid {
		return out, platform.BadRequest("invalid_area", "unknown handover area")
	}
	switch in.Status {
	case "", "pending", "in_progress", "done", "not_applicable":
	default:
		return out, platform.BadRequest("invalid_status", "unknown item status")
	}
	if secretish.MatchString(in.Detail) || secretish.MatchString(title) {
		return out, platform.BadRequest("looks_like_secret",
			"this looks like a credential; record where ownership moved, never the secret itself")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		// A confirmed handover is a closed record.
		var confirmed bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (SELECT 1 FROM handover_confirmations WHERE project_id = $1)`,
			in.ProjectID).Scan(&confirmed); err != nil {
			return err
		}
		if confirmed {
			return platform.Conflict("handover_confirmed", "the client has confirmed; the record is closed")
		}

		if in.ItemID == uuid.Nil {
			status := in.Status
			if status == "" {
				status = "pending"
			}
			return tx.QueryRow(ctx, `
				INSERT INTO handover_items
					(project_id, organization_id, area, title, detail, status, owner_name, updated_by)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
				RETURNING id, area, title, detail, status, owner_name, updated_at`,
				in.ProjectID, in.OrganizationID, in.Area, title,
				strings.TrimSpace(in.Detail), status, strings.TrimSpace(in.OwnerName), in.ActorID).
				Scan(&out.ID, &out.Area, &out.Title, &out.Detail, &out.Status, &out.OwnerName, &out.UpdatedAt)
		}

		err := tx.QueryRow(ctx, `
			UPDATE handover_items
			   SET area = $3, title = $4, detail = $5,
			       status = COALESCE(NULLIF($6, ''), status),
			       owner_name = $7, updated_by = $8, updated_at = now()
			 WHERE id = $1 AND project_id = $2
			RETURNING id, area, title, detail, status, owner_name, updated_at`,
			in.ItemID, in.ProjectID, in.Area, title, strings.TrimSpace(in.Detail),
			in.Status, strings.TrimSpace(in.OwnerName), in.ActorID).
			Scan(&out.ID, &out.Area, &out.Title, &out.Detail, &out.Status, &out.OwnerName, &out.UpdatedAt)
		if err == pgx.ErrNoRows {
			return platform.NotFound("handover item not found")
		}
		if err != nil {
			return err
		}
		return realtime.Emit(ctx, tx, realtime.Event{
			Type: "handover.updated", OrganizationID: in.OrganizationID,
			ProjectID: in.ProjectID, ResourceType: "handover", ResourceID: in.ProjectID,
		})
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// Get returns the full handover state for a project.
func (s *Service) Get(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) (State, error) {
	out := State{Items: []Item{}}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, area, title, detail, status, owner_name, updated_at
			  FROM handover_items
			 WHERE project_id = $1
			 ORDER BY array_position($2::text[], area), created_at`, projectID, Areas)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var it Item
			if err := rows.Scan(&it.ID, &it.Area, &it.Title, &it.Detail, &it.Status,
				&it.OwnerName, &it.UpdatedAt); err != nil {
				return err
			}
			if it.Status != "not_applicable" {
				out.Applicable++
				if it.Status == "done" {
					out.Done++
				}
			}
			out.Items = append(out.Items, it)
		}
		if err := rows.Err(); err != nil {
			return err
		}

		var c Confirmation
		err = tx.QueryRow(ctx, `
			SELECT confirmed_name, note, confirmed_at
			  FROM handover_confirmations WHERE project_id = $1`, projectID).
			Scan(&c.ConfirmedName, &c.Note, &c.ConfirmedAt)
		if err == nil {
			out.Confirmation = &c
		} else if err != pgx.ErrNoRows {
			return err
		}
		return nil
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

// Confirm records the client's acknowledgement. Client-only: a published,
// unrevoked owner/stakeholder participant. Idempotent: confirming twice
// returns the first confirmation.
func (s *Service) Confirm(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID, note string, actorID uuid.UUID, actorName, ip string) (Confirmation, error) {
	var out Confirmation

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var allowed bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (
			  SELECT 1 FROM project_participants pp
			   WHERE pp.project_id = $1 AND pp.user_id = $2
			     AND pp.revoked_at IS NULL AND pp.visibility = 'published'
			     AND pp.role IN ('owner', 'stakeholder'))`,
			projectID, actorID).Scan(&allowed); err != nil {
			return err
		}
		if !allowed {
			return platform.Forbidden("only a client stakeholder can confirm the handover")
		}

		// Confirming an empty or unfinished handover is refused: there must
		// be at least one applicable item and every applicable item done.
		var applicable, done int
		if err := tx.QueryRow(ctx, `
			SELECT count(*) FILTER (WHERE status <> 'not_applicable'),
			       count(*) FILTER (WHERE status = 'done')
			  FROM handover_items WHERE project_id = $1`, projectID).
			Scan(&applicable, &done); err != nil {
			return err
		}
		if applicable == 0 {
			return platform.Conflict("nothing_to_confirm", "the studio has not prepared the handover yet")
		}
		if done < applicable {
			return platform.Conflict("handover_incomplete", "some items are still open; ask the studio to finish them first")
		}

		err := tx.QueryRow(ctx, `
			INSERT INTO handover_confirmations
				(project_id, organization_id, confirmed_by, confirmed_name, note)
			VALUES ($1, $2, $3, $4, $5)
			ON CONFLICT (project_id) DO NOTHING
			RETURNING confirmed_name, note, confirmed_at`,
			projectID, orgID, actorID, actorName, strings.TrimSpace(note)).
			Scan(&out.ConfirmedName, &out.Note, &out.ConfirmedAt)
		if err == pgx.ErrNoRows {
			// Already confirmed: return the existing record.
			return tx.QueryRow(ctx, `
				SELECT confirmed_name, note, confirmed_at
				  FROM handover_confirmations WHERE project_id = $1`, projectID).
				Scan(&out.ConfirmedName, &out.Note, &out.ConfirmedAt)
		}
		if err != nil {
			return err
		}

		if err := notify.Participants(ctx, tx, notify.Event{
			OrganizationID: orgID,
			ProjectID:      projectID,
			ActorID:        actorID,
			Kind:           "system",
			Title:          "Handover confirmed",
			Body:           actorName + " confirmed receipt of the handover.",
			Href:           "/projects/" + projectID.String(),
			ResourceType:   "handover",
			ResourceID:     projectID,
			EventType:      "handover.confirmed",
			StaffToo:       true,
		}); err != nil {
			return err
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "handover.confirmed", OrganizationID: orgID,
			ProjectID: projectID, ResourceType: "handover", ResourceID: projectID,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "user",
			Action:         "handover.confirmed",
			ResourceType:   "project",
			ResourceID:     &projectID,
			IP:             ip,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}
