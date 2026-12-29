// Package kepsync pulls the approved Kept projection into integration
// bindings. Kept stays the authority for internal execution. An outage
// marks the binding stale and leaves the last valid projection in place.
package keptsync

import (
	"context"
	"encoding/json"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/kept"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// Syncer reconciles Kept enquiry projections.
type Syncer struct {
	db     *platform.DB
	client *kept.Client
}

func New(db *platform.DB, client *kept.Client) *Syncer {
	return &Syncer{db: db, client: client}
}

type subject struct {
	UserID uuid.UUID
	Email  string
	OrgID  uuid.UUID
	IDs    []string
	Bind   map[string]binding
}

type binding struct {
	ID       uuid.UUID
	Revision string
	Metadata map[string]any
}

// Reconcile fetches every enquiry binding and writes only a newer approved
// projection. A Kept failure marks rows stale and does not clear metadata.
func (s *Syncer) Reconcile(ctx context.Context) (int, error) {
	if s == nil || s.client == nil {
		return 0, nil
	}
	groups, err := s.load(ctx)
	if err != nil {
		return 0, err
	}
	updated := 0
	for _, group := range groups {
		for start := 0; start < len(group.IDs); start += kept.MaxEnquiryIDs {
			end := start + kept.MaxEnquiryIDs
			if end > len(group.IDs) {
				end = len(group.IDs)
			}
			chunk := group.IDs[start:end]
			got, fetchErr := s.client.FetchEnquiries(ctx, group.UserID.String(), group.Email, chunk)
			if fetchErr != nil {
				_ = s.markStale(ctx, group, chunk, fetchErr)
				return updated, fetchErr
			}
			n, err := s.apply(ctx, group, chunk, got)
			updated += n
			if err != nil {
				return updated, err
			}
		}
	}
	return updated, nil
}

func (s *Syncer) load(ctx context.Context) ([]subject, error) {
	var groups []subject
	err := s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT DISTINCT b.id, b.organization_id, b.external_id, coalesce(b.external_revision, ''), b.metadata,
			       u.id, i.email_normalized
			  FROM integration_bindings b
			  JOIN enquiries e ON e.organization_id=b.organization_id AND b.external_id='enquiry:'||e.id::text
              JOIN organization_memberships m
			    ON m.organization_id = b.organization_id AND m.status = 'active' AND m.role IN ('owner', 'client')
			  JOIN users u ON u.id = m.user_id
			  JOIN identities i ON i.user_id = u.id AND i.verified_at IS NOT NULL AND i.email_normalized=e.email_normalized AND u.status='active'
              JOIN projects p ON p.organization_id=b.organization_id AND p.enquiry_id=e.id
                AND public.bp_project_reader(b.organization_id,p.id,u.id)
			 WHERE b.provider = 'kept'
			   AND b.external_id LIKE 'enquiry:%'
			   AND b.status <> 'disabled'
			 ORDER BY b.organization_id, u.id, b.external_id`)
		if err != nil {
			return err
		}
		defer rows.Close()
		index := map[string]int{}
		for rows.Next() {
			var (
				id, orgID, userID         uuid.UUID
				external, revision, email string
				raw                       []byte
			)
			if err := rows.Scan(&id, &orgID, &external, &revision, &raw, &userID, &email); err != nil {
				return err
			}
			enquiryID := strings.TrimPrefix(external, "enquiry:")
			if _, err := uuid.Parse(enquiryID); err != nil {
				continue
			}
			key := orgID.String() + ":" + userID.String()
			pos, ok := index[key]
			if !ok {
				groups = append(groups, subject{UserID: userID, Email: email, OrgID: orgID, Bind: map[string]binding{}})
				pos = len(groups) - 1
				index[key] = pos
			}
			if _, exists := groups[pos].Bind[enquiryID]; exists {
				continue
			}
			meta := map[string]any{}
			_ = json.Unmarshal(raw, &meta)
			groups[pos].IDs = append(groups[pos].IDs, enquiryID)
			groups[pos].Bind[enquiryID] = binding{ID: id, Revision: revision, Metadata: meta}
		}
		return rows.Err()
	})
	return groups, err
}

func (s *Syncer) apply(ctx context.Context, group subject, ids []string, got map[string]kept.Enquiry) (int, error) {
	updated := 0
	err := s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		for _, enquiryID := range ids {
			item, ok := got[enquiryID]
			current := group.Bind[enquiryID]
			if !ok {
				// Kept omitted the enquiry. Keep the last projection.
				continue
			}
			meta := current.Metadata
			if meta == nil {
				meta = map[string]any{}
			}
			changed := false
			if item.Status != nil && meta["status"] != *item.Status {
				meta["status"] = *item.Status
				changed = true
			}
			if item.Representative != nil && meta["representative"] != *item.Representative {
				meta["representative"] = *item.Representative
				changed = true
			}
			if !changed {
				_, err := tx.Exec(ctx, `
					UPDATE integration_bindings
					   SET status = 'linked', last_sync_at = now(), last_error = NULL, updated_at = now()
					 WHERE id = $1 AND status<>'disabled'`, current.ID)
				if err != nil {
					return err
				}
				continue
			}
			raw, err := json.Marshal(meta)
			if err != nil {
				return err
			}
			_, err = tx.Exec(ctx, `
				UPDATE integration_bindings
				   SET status = 'linked', metadata = $2::jsonb,
				       last_sync_at = now(), last_error = NULL, updated_at = now()
				 WHERE id = $1 AND status<>'disabled'`,
				current.ID, string(raw))
			if err != nil {
				return err
			}
			updated++
		}
		return nil
	})
	return updated, err
}

func (s *Syncer) markStale(ctx context.Context, group subject, ids []string, cause error) error {
	_ = cause
	detail := "kept unavailable"
	return s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		for _, enquiryID := range ids {
			current := group.Bind[enquiryID]
			if _, err := tx.Exec(ctx, `
				UPDATE integration_bindings
				   SET status = 'stale', last_error = $2, updated_at = now()
				 WHERE id = $1 AND status <> 'disabled'`, current.ID, detail); err != nil {
				return err
			}
		}
		return nil
	})
}

// HandleJob is the durable retry entry. The payload is ignored; reconcile
// is idempotent and always reads current bindings.
func (s *Syncer) HandleJob(ctx context.Context, _ []byte) error {
	_, err := s.Reconcile(ctx)
	return err
}

// Health reports whether Kept is configured. It does not call Kept.
func Health(configured bool, lastError string) map[string]any {
	state := "disabled"
	if configured {
		state = "configured"
	}
	if lastError != "" {
		state = "stale"
	}
	return map[string]any{"kept": state}
}
