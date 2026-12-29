// Package projects owns the studio's delivery side: creating a project from
// an enquiry, granting a person access to it, and publishing an update the
// client can read.
//
// Every method takes the acting user explicitly. Nothing here assumes the
// caller is staff; the staff check is part of the transaction.
package projects

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notify"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

var (
	ErrProjectNotFound = platform.NotFound("project not found")
	ErrInvalidName     = platform.BadRequest("invalid_name", "give the project a name")
	ErrInvalidRole     = platform.BadRequest("invalid_role", "choose engineer or stakeholder")
)

// Project is a delivery engagement.
type Project struct {
	ID        uuid.UUID  `json:"id"`
	Reference string     `json:"reference"`
	Name      string     `json:"name"`
	Summary   string     `json:"summary"`
	Stage     string     `json:"stage"`
	Health    string     `json:"health"`
	EnquiryID *uuid.UUID `json:"enquiry_id"`
	CreatedAt time.Time  `json:"created_at"`
}

// Update is a published journal entry. Title and body are the minimum; the
// structured fields teach the client what happened and why.
type Update struct {
	ID               uuid.UUID  `json:"id"`
	Title            string     `json:"title"`
	Body             string     `json:"body"`
	AuthorName       string     `json:"author_name"`
	ClientVisible    bool       `json:"client_visible"`
	Why              string     `json:"why"`
	Problem          string     `json:"problem"`
	CanTest          string     `json:"can_test"`
	Technical        string     `json:"technical"`
	Limitations      string     `json:"limitations"`
	NextAction       string     `json:"next_action"`
	MilestoneID      *uuid.UUID `json:"milestone_id"`
	MilestoneTitle   string     `json:"milestone_title"`
	DeliverableID    *uuid.UUID `json:"deliverable_id"`
	DeliverableTitle string     `json:"deliverable_title"`
	PublishedAt      *time.Time `json:"published_at"`
	CreatedAt        time.Time  `json:"created_at"`
}

// Member is a person with access to a project.
type Member struct {
	UserID     uuid.UUID `json:"user_id"`
	Name       string    `json:"name"`
	Email      string    `json:"email"`
	Role       string    `json:"role"`
	Visibility string    `json:"visibility"`
}

type Service struct {
	db      *platform.DB
	mailer  platform.Mailer
	baseURL string
	now     func() time.Time
}

func NewService(db *platform.DB, mailer platform.Mailer, baseURL string) *Service {
	return &Service{db: db, mailer: mailer, baseURL: baseURL, now: time.Now}
}

// CreateInput is what a staff member supplies to start a project.
type CreateInput struct {
	OrganizationID uuid.UUID
	Name           string
	Reference      string
	Summary        string
	Stage          string
	EnquiryID      *uuid.UUID
	ActorID        uuid.UUID
	IP             string
}

// Create starts a project inside an organization. The reference is unique per
// organization, so a typo is rejected rather than silently duplicated.
func (s *Service) Create(ctx context.Context, actor platform.Actor, in CreateInput) (Project, error) {
	var out Project

	name := strings.TrimSpace(in.Name)
	if len(name) < 2 || len(name) > 120 {
		return out, ErrInvalidName
	}

	reference := strings.ToUpper(strings.TrimSpace(in.Reference))
	if reference == "" {
		reference = strings.ToUpper(strings.ReplaceAll(name, " ", "-"))
		if len(reference) > 40 {
			reference = reference[:40]
		}
	}
	if len(reference) > 40 {
		return out, platform.BadRequest("invalid_reference", "keep the reference under 40 characters")
	}

	stage := in.Stage
	if stage == "" {
		stage = "scoping"
	}
	switch stage {
	case "scoping", "active", "paused", "launched", "closed":
	default:
		return out, platform.BadRequest("invalid_stage", "choose a valid stage")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		// An enquiry may be attached, but only one that exists. A dangling
		// reference would make the customer's history lie.
		if in.EnquiryID != nil {
			var exists bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM enquiries WHERE id = $1)`, *in.EnquiryID).Scan(&exists); err != nil {
				return err
			}
			if !exists {
				return platform.BadRequest("invalid_enquiry", "that enquiry does not exist")
			}
		}

		row := tx.QueryRow(ctx, `
			INSERT INTO projects (organization_id, reference, name, summary, stage, enquiry_id)
			VALUES ($1, $2, $3, NULLIF($4, ''), $5, $6)
			RETURNING id, reference, name, coalesce(summary, ''), stage, health, enquiry_id, created_at`,
			in.OrganizationID, reference, name, in.Summary, stage, in.EnquiryID)

		if err := row.Scan(&out.ID, &out.Reference, &out.Name, &out.Summary, &out.Stage, &out.Health, &out.EnquiryID, &out.CreatedAt); err != nil {
			if isUniqueViolation(err) {
				return platform.Conflict("duplicate_reference", "that reference is already in use")
			}
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "project.created",
			ResourceType:   "project",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"reference": out.Reference, "stage": out.Stage},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// MemberInput grants one person access to one project.
type MemberInput struct {
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	Email          string
	Name           string
	// Role is "engineer" (studio side) or "stakeholder" (client side).
	Role string
	// Invite sends a single-use invitation when the person has never signed in.
	Invite  bool
	ActorID uuid.UUID
	IP      string
}

// AddMember grants project access.
//
// Access needs three things and this writes all of them: an identity, an
// active organization membership, and a published participant row on the
// project. Missing any one of them is the difference between "invited" and
// "able to see the work".
func (s *Service) AddMember(ctx context.Context, actor platform.Actor, in MemberInput) (Member, error) {
	var out Member

	email, err := identity.NormalizeEmail(in.Email)
	if err != nil {
		return out, platform.BadRequest("invalid_email", "enter a valid email address")
	}

	var membershipRole, participantRole string
	switch in.Role {
	case "engineer":
		membershipRole, participantRole = "engineer", "engineer"
	case "stakeholder", "client":
		membershipRole, participantRole = "client", "stakeholder"
	default:
		return out, ErrInvalidRole
	}

	var (
		inviteToken  string
		inviteNeeded bool
	)

	err = s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var projectExists bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2)`,
			in.ProjectID, in.OrganizationID).Scan(&projectExists); err != nil {
			return err
		}
		if !projectExists {
			return ErrProjectNotFound
		}

		identityID, userID, err := identity.Ensure(ctx, tx, email, in.Name, "active")
		if err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO organization_memberships (organization_id, user_id, role, status)
			VALUES ($1, $2, $3, 'active')
			ON CONFLICT (organization_id, user_id)
			DO UPDATE SET role = EXCLUDED.role, status = 'active', revoked_at = NULL`,
			in.OrganizationID, userID, membershipRole); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO project_participants
				(project_id, organization_id, user_id, role, visibility, granted_by)
			VALUES ($1, $2, $3, $4, 'published', $5)
			ON CONFLICT (project_id, user_id)
			DO UPDATE SET role = EXCLUDED.role, visibility = 'published',
			              revoked_at = NULL, granted_by = EXCLUDED.granted_by`,
			in.ProjectID, in.OrganizationID, userID, participantRole, in.ActorID); err != nil {
			return err
		}

		out = Member{UserID: userID, Name: in.Name, Email: email, Role: participantRole, Visibility: "published"}

		// A person who has never verified their address cannot sign in. Grant
		// access and invite them in the same operation, so the studio does not
		// have to remember a second step.
		if in.Invite {
			var verifiedAt *time.Time
			if err := tx.QueryRow(ctx, `
				SELECT verified_at FROM identities WHERE id = $1`, identityID).Scan(&verifiedAt); err != nil {
				return err
			}
			if verifiedAt == nil {
				token, err := identity.RandomToken()
				if err != nil {
					return err
				}
				inviteToken = token
				inviteNeeded = true

				var credentialID uuid.UUID
				if err := tx.QueryRow(ctx, `
					INSERT INTO credentials (identity_id, purpose, token_digest, expires_at)
					VALUES ($1, $2, $3, $4) RETURNING id`,
					identityID, identity.PurposeInvitation, identity.DigestToken(token),
					s.now().Add(7*24*time.Hour)).Scan(&credentialID); err != nil {
					return err
				}

				if _, err := tx.Exec(ctx, `
					INSERT INTO invitations
						(organization_id, email_normalized, role, invited_by, credential_id, expires_at)
					VALUES ($1, $2, $3, $4, $5, $6)
					ON CONFLICT (organization_id, email_normalized) WHERE status = 'pending'
					DO UPDATE SET role = EXCLUDED.role, credential_id = EXCLUDED.credential_id,
					              expires_at = EXCLUDED.expires_at`,
					in.OrganizationID, email, membershipRole, in.ActorID, credentialID,
					s.now().Add(7*24*time.Hour)); err != nil {
					return err
				}
			}
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "project.member_added",
			ResourceType:   "project",
			ResourceID:     &in.ProjectID,
			Metadata:       map[string]any{"role": participantRole, "invited": inviteNeeded},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}

	_ = s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		return realtime.Emit(ctx, tx, realtime.Event{
			Type: "membership.changed", OrganizationID: in.OrganizationID,
			ProjectID: in.ProjectID, ResourceType: "project", ResourceID: in.ProjectID,
		})
	})

	if inviteNeeded {
		link := fmt.Sprintf("%s/accept?token=%s", s.baseURL, inviteToken)
		if _, err := s.mailer.Send(ctx, platform.Mail{
			To:       email,
			Subject:  "You have been invited to a Breakthrough Pulse workspace",
			Template: "invitation",
			Text: fmt.Sprintf(`You have been invited to join a workspace at Breakthrough Pulse.

This invitation works once and expires in 7 days.

%s

If you were not expecting this, you can ignore it.`, link),
			HTML: fmt.Sprintf(`<p>You have been invited to join a workspace at Breakthrough Pulse.</p>
<p>This invitation works once and expires in 7 days.</p>
<p><a href="%s">Accept invitation</a></p>
<p>If you were not expecting this, you can ignore it.</p>`, link),
		}); err != nil {
			// Access is already granted. A failed invitation is recoverable by
			// resending; it must not roll the grant back.
			platform.Logger(ctx).Error("invitation email failed", "error", err)
		}
	}

	return out, nil
}

// UpdateInput is one published journal entry.
type UpdateInput struct {
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	Title          string
	Body           string
	ClientVisible  bool
	Why            string
	Problem        string
	CanTest        string
	Technical      string
	Limitations    string
	NextAction     string
	MilestoneID    *uuid.UUID
	DeliverableID  *uuid.UUID
	ActorID        uuid.UUID
	AuthorName     string
	IP             string
}

// PublishUpdate writes a progress note. A client-visible note is published
// immediately; an internal one stays invisible to the client by policy.
func (s *Service) PublishUpdate(ctx context.Context, actor platform.Actor, in UpdateInput) (Update, error) {
	var out Update

	title := strings.TrimSpace(in.Title)
	if len(title) < 2 || len(title) > 160 {
		return out, platform.BadRequest("invalid_title", "give the update a title")
	}
	body := strings.TrimSpace(in.Body)
	if len(body) < 10 {
		return out, platform.BadRequest("invalid_body", "say a little more about what changed")
	}
	if len(body) > 20000 {
		return out, platform.BadRequest("invalid_body", "keep the update under 20000 characters")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var exists bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2)`,
			in.ProjectID, in.OrganizationID).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return ErrProjectNotFound
		}

		var publishedAt any
		if in.ClientVisible {
			publishedAt = s.now()
		}

		// A named milestone or deliverable must belong to this project; a
		// stray id would let an entry point at another customer's work.
		if in.MilestoneID != nil {
			var ok bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM milestones WHERE id = $1 AND project_id = $2)`,
				*in.MilestoneID, in.ProjectID).Scan(&ok); err != nil {
				return err
			}
			if !ok {
				return platform.BadRequest("invalid_milestone", "that milestone is not on this project")
			}
		}
		if in.DeliverableID != nil {
			var ok bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM deliverables WHERE id = $1 AND project_id = $2)`,
				*in.DeliverableID, in.ProjectID).Scan(&ok); err != nil {
				return err
			}
			if !ok {
				return platform.BadRequest("invalid_deliverable", "that deliverable is not on this project")
			}
		}

		row := tx.QueryRow(ctx, `
			INSERT INTO project_updates
				(project_id, organization_id, title, body, author_id, author_name,
				 client_visible, published_at, why, problem, can_test, technical,
				 limitations, next_action, milestone_id, deliverable_id)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8,
			        NULLIF($9, ''), NULLIF($10, ''), NULLIF($11, ''), NULLIF($12, ''),
			        NULLIF($13, ''), NULLIF($14, ''), $15, $16)
			RETURNING id, title, body, author_name, client_visible, published_at, created_at`,
			in.ProjectID, in.OrganizationID, title, body, in.ActorID, in.AuthorName,
			in.ClientVisible, publishedAt,
			strings.TrimSpace(in.Why), strings.TrimSpace(in.Problem),
			strings.TrimSpace(in.CanTest), strings.TrimSpace(in.Technical),
			strings.TrimSpace(in.Limitations), strings.TrimSpace(in.NextAction),
			in.MilestoneID, in.DeliverableID)

		if err := row.Scan(&out.ID, &out.Title, &out.Body, &out.AuthorName,
			&out.ClientVisible, &out.PublishedAt, &out.CreatedAt); err != nil {
			return err
		}
		out.Why, out.Problem, out.CanTest = strings.TrimSpace(in.Why), strings.TrimSpace(in.Problem), strings.TrimSpace(in.CanTest)
		out.Technical, out.Limitations, out.NextAction = strings.TrimSpace(in.Technical), strings.TrimSpace(in.Limitations), strings.TrimSpace(in.NextAction)
		out.MilestoneID, out.DeliverableID = in.MilestoneID, in.DeliverableID

		if in.ClientVisible {
			if err := notify.Participants(ctx, tx, notify.Event{
				OrganizationID: in.OrganizationID,
				ProjectID:      in.ProjectID,
				ActorID:        in.ActorID,
				Kind:           "update",
				Title:          "New update: " + title,
				Body:           firstLine(body, 200),
				Href:           "/projects/" + in.ProjectID.String(),
				ResourceType:   "project_update",
				ResourceID:     out.ID,
				EventType:      "update.published",
			}); err != nil {
				return err
			}
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "journal.published", OrganizationID: in.OrganizationID,
			ProjectID: in.ProjectID, ResourceType: "project_update", ResourceID: out.ID,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "project.update_published",
			ResourceType:   "project_update",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"client_visible": in.ClientVisible},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// ListUpdates returns the updates a caller may read. Row-level security
// removes internal notes from a client's result even if this query is wrong.
func (s *Service) ListUpdates(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID, limit int) ([]Update, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	var out []Update

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if err := authorizeProject(ctx, tx, actor, orgID, projectID); err != nil {
			return err
		}

		rows, err := tx.Query(ctx, `
			SELECT u.id, u.title, u.body, u.author_name, u.client_visible,
			       coalesce(u.why, ''), coalesce(u.problem, ''), coalesce(u.can_test, ''),
			       coalesce(u.technical, ''), coalesce(u.limitations, ''), coalesce(u.next_action, ''),
			       u.milestone_id, coalesce(m.title, ''),
			       u.deliverable_id, coalesce(d.title, ''),
			       u.published_at, u.created_at
			  FROM project_updates u
			  LEFT JOIN milestones m ON m.id = u.milestone_id
			  LEFT JOIN deliverables d ON d.id = u.deliverable_id
			 WHERE u.project_id = $1
			 ORDER BY u.published_at DESC NULLS LAST, u.created_at DESC
			 LIMIT $2`, projectID, limit)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var u Update
			if err := rows.Scan(&u.ID, &u.Title, &u.Body, &u.AuthorName, &u.ClientVisible,
				&u.Why, &u.Problem, &u.CanTest, &u.Technical, &u.Limitations, &u.NextAction,
				&u.MilestoneID, &u.MilestoneTitle, &u.DeliverableID, &u.DeliverableTitle,
				&u.PublishedAt, &u.CreatedAt); err != nil {
				return err
			}
			out = append(out, u)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}

// ListMembers returns the people with access to a project.
func (s *Service) ListMembers(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) ([]Member, error) {
	var out []Member

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if err := authorizeProject(ctx, tx, actor, orgID, projectID); err != nil {
			return err
		}

		rows, err := tx.Query(ctx, `SELECT * FROM public.bp_project_members($1)`, projectID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var m Member
			if err := rows.Scan(&m.UserID, &m.Name, &m.Email, &m.Role, &m.Visibility); err != nil {
				return err
			}
			out = append(out, m)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}

// Get returns one project the caller may see.
// RevokeMember ends a person's access to one project and, if they have no
// remaining published participation in the organization, their membership.
// The live stream is told so the client's workspace can clear immediately.
func (s *Service) RevokeMember(ctx context.Context, actor platform.Actor, orgID, projectID, userID, actorID uuid.UUID, ip string) error {
	if !actor.Staff {
		return platform.Forbidden("staff access is required")
	}
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE project_participants
			   SET revoked_at = now()
			 WHERE project_id = $1 AND user_id = $2 AND revoked_at IS NULL`, projectID, userID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return platform.NotFound("member not found")
		}

		var remaining int
		if err := tx.QueryRow(ctx, `
			SELECT count(*) FROM project_participants
			 WHERE organization_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
			orgID, userID).Scan(&remaining); err != nil {
			return err
		}
		if remaining == 0 {
			if _, err := tx.Exec(ctx, `
				UPDATE organization_memberships
				   SET status = 'revoked', revoked_at = now()
				 WHERE organization_id = $1 AND user_id = $2`, orgID, userID); err != nil {
				return err
			}
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "membership.revoked", OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "user", ResourceID: userID, Audience: "user", AudienceUserID: userID,
		}); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "project.member_revoked",
			ResourceType:   "project",
			ResourceID:     &projectID,
			Metadata:       map[string]any{"user_id": userID.String()},
			IP:             ip,
		})
	})
}

// UpdateStatus records a stage or health change the client can see.
func (s *Service) UpdateStatus(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID, stage, health string, actorID uuid.UUID, ip string) error {
	if !actor.Staff {
		return platform.Forbidden("staff access is required")
	}
	switch stage {
	case "", "scoping", "active", "paused", "launched", "closed":
	default:
		return platform.BadRequest("invalid_stage", "choose a known project stage")
	}
	switch health {
	case "", "on_track", "at_risk", "blocked", "unknown":
	default:
		return platform.BadRequest("invalid_health", "choose a known health value")
	}
	if stage == "" && health == "" {
		return platform.BadRequest("invalid_status", "name a stage or a health value")
	}
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE projects
			   SET stage = CASE WHEN $3 = '' THEN stage ELSE $3 END,
			       health = CASE WHEN $4 = '' THEN health ELSE $4 END,
			       updated_at = now()
			 WHERE id = $1 AND organization_id = $2`, projectID, orgID, stage, health)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return ErrProjectNotFound
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "project.updated", OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "project", ResourceID: projectID,
		}); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "project.status_updated",
			ResourceType:   "project",
			ResourceID:     &projectID,
			Metadata:       map[string]any{"stage": stage, "health": health},
			IP:             ip,
		})
	})
}

// UpdateMilestone changes a milestone the client already sees on the roadmap.
func (s *Service) UpdateMilestone(ctx context.Context, actor platform.Actor, orgID, projectID, milestoneID uuid.UUID, status string, targetAt *time.Time, actorID uuid.UUID, ip string) error {
	if !actor.Staff {
		return platform.Forbidden("staff access is required")
	}
	switch status {
	case "", "planned", "in_progress", "completed", "deferred":
	default:
		return platform.BadRequest("invalid_status", "choose a known milestone status")
	}
	if status == "" && targetAt == nil {
		return platform.BadRequest("invalid_milestone", "name a status or a target date")
	}
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var previous *time.Time
		var title string
		if err := tx.QueryRow(ctx, `
			SELECT target_at, title FROM milestones
			 WHERE id = $1 AND project_id = $2 AND organization_id = $3`,
			milestoneID, projectID, orgID).Scan(&previous, &title); err != nil {
			if err == pgx.ErrNoRows {
				return platform.NotFound("milestone not found")
			}
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE milestones
			   SET status = CASE WHEN $4 = '' THEN status ELSE $4 END,
			       target_at = COALESCE($5, target_at),
			       completed_at = CASE WHEN $4 = 'completed' THEN now()
			                           WHEN $4 = '' THEN completed_at
			                           ELSE NULL END,
			       updated_at = now()
			 WHERE id = $1 AND project_id = $2 AND organization_id = $3`,
			milestoneID, projectID, orgID, status, targetAt); err != nil {
			return err
		}
		if targetAt != nil && previous != nil && !targetAt.Equal(*previous) {
			if _, err := tx.Exec(ctx, `
				INSERT INTO milestone_delays
					(milestone_id, organization_id, previous_at, revised_at, reason, recorded_by)
				VALUES ($1, $2, $3, $4, $5, $6)`,
				milestoneID, orgID, previous, targetAt, "Target date revised", actorID); err != nil {
				return err
			}
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "milestone.updated", OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "milestone", ResourceID: milestoneID,
		}); err != nil {
			return err
		}
		if err := notify.Participants(ctx, tx, notify.Event{
			OrganizationID: orgID,
			ProjectID:      projectID,
			ActorID:        actorID,
			Kind:           "milestone",
			Title:          "Milestone moved: " + title,
			Body:           "The studio updated this milestone on the project roadmap.",
			Href:           "/projects/" + projectID.String(),
			ResourceType:   "milestone",
			ResourceID:     milestoneID,
			EventType:      "milestone.updated",
		}); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "milestone.updated",
			ResourceType:   "milestone",
			ResourceID:     &milestoneID,
			Metadata:       map[string]any{"status": status},
			IP:             ip,
		})
	})
}

func (s *Service) Get(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) (Project, error) {
	var out Project

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if err := authorizeProject(ctx, tx, actor, orgID, projectID); err != nil {
			return err
		}

		return tx.QueryRow(ctx, `
			SELECT id, reference, name, coalesce(summary, ''), stage, health, enquiry_id, created_at
			  FROM projects WHERE id = $1 AND organization_id = $2`,
			projectID, orgID).
			Scan(&out.ID, &out.Reference, &out.Name, &out.Summary, &out.Stage, &out.Health, &out.EnquiryID, &out.CreatedAt)
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// authorizeProject proves the caller may see the project. A client needs an
// active membership and a published, unrevoked participant row. Membership
// alone is never enough.
func authorizeProject(ctx context.Context, tx pgx.Tx, actor platform.Actor, orgID, projectID uuid.UUID) error {
	var allowed bool

	err := tx.QueryRow(ctx, `
		SELECT EXISTS (
		  SELECT 1 FROM projects p
		   WHERE p.id = $1 AND p.organization_id = $2
		     AND (
		       $3::boolean
		       OR EXISTS (
		         SELECT 1 FROM organization_memberships m
		          WHERE m.organization_id = p.organization_id
		            AND m.user_id = $4 AND m.status = 'active')
		     )
		     AND (
		       $3::boolean
		       OR EXISTS (
		         SELECT 1 FROM project_participants pp
		          WHERE pp.project_id = p.id AND pp.user_id = $4
		            AND pp.revoked_at IS NULL AND pp.visibility = 'published')
		     ))`,
		projectID, orgID, actor.Staff, actor.UserID).Scan(&allowed)
	if err != nil {
		return err
	}
	if !allowed {
		return ErrProjectNotFound
	}
	return nil
}

func firstLine(s string, max int) string {
	if i := strings.IndexByte(s, '\n'); i >= 0 {
		s = s[:i]
	}
	if len(s) > max {
		s = s[:max-1] + "…"
	}
	return s
}

func isUniqueViolation(err error) bool {
	var pgErr interface{ SQLState() string }
	if errors.As(err, &pgErr) {
		return pgErr.SQLState() == "23505"
	}
	return false
}
