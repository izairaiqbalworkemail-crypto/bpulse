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
	keptEnabled bool
	db          *platform.DB
	mailer      platform.Mailer
	baseURL     string
	now         func() time.Time
}

// EnableKept registers explicit enquiry links for scheduled reconciliation.
func (s *Service) EnableKept() { s.keptEnabled = true }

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
				SELECT EXISTS (SELECT 1 FROM enquiries e WHERE e.id=$1 AND (e.organization_id IS NULL OR e.organization_id=$2)
 AND EXISTS (SELECT FROM studio_grants g WHERE g.user_id=$3 AND g.organization_id=$2 AND g.role='founder' AND g.revoked_at IS NULL))`, *in.EnquiryID, in.OrganizationID, in.ActorID).Scan(&exists); err != nil {
				return err
			}
			if !exists {
				return platform.BadRequest("invalid_enquiry", "that enquiry does not exist")
			}
		}

		if in.EnquiryID != nil {
			tag, err := tx.Exec(ctx, `UPDATE enquiries SET organization_id=$2,status='won',updated_at=now()
 WHERE id=$1 AND (organization_id IS NULL OR organization_id=$2) AND status NOT IN ('lost','closed')`, *in.EnquiryID, in.OrganizationID)
			if err != nil {
				return err
			}
			if tag.RowsAffected() != 1 {
				return platform.Conflict("invalid_enquiry", "enquiry unavailable")
			}
			if s.keptEnabled {
				if _, err := tx.Exec(ctx, `INSERT INTO integration_bindings(organization_id,provider,external_id)
                VALUES($1,'kept',$2) ON CONFLICT(organization_id,provider,external_id) DO NOTHING`,
					in.OrganizationID, "enquiry:"+in.EnquiryID.String()); err != nil {
					return err
				}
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

		identityID, userID, err := identity.Ensure(ctx, tx, email, in.Name, "pending")
		if err != nil {
			return err
		}

		out = Member{UserID: userID, Name: in.Name, Email: email, Role: participantRole, Visibility: "published"}

		var member bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS (
          SELECT FROM organization_memberships m JOIN identities i ON i.user_id=m.user_id
          JOIN users u ON u.id=m.user_id
           WHERE i.id=$1 AND i.verified_at IS NOT NULL AND u.status='active'
             AND m.organization_id=$2 AND m.status='active')`, identityID, in.OrganizationID).Scan(&member); err != nil {
			return err
		}
		if member {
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

		} else {
			if !in.Invite {
				return platform.BadRequest("invite_required", "invite this person to the organization first")
			}
			out.Visibility = "pending"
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

			var invitation uuid.UUID
			if err := tx.QueryRow(ctx, `INSERT INTO invitations
                (organization_id,email_normalized,role,invited_by,credential_id,expires_at)
                VALUES ($1,$2,$3,$4,$5,$6)
                ON CONFLICT (organization_id,email_normalized) WHERE status='pending'
                DO UPDATE SET credential_id=excluded.credential_id,expires_at=excluded.expires_at
                RETURNING id`, in.OrganizationID, email, membershipRole, in.ActorID, credentialID, s.now().Add(7*24*time.Hour)).Scan(&invitation); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `INSERT INTO invitation_projects(organization_id,invitation_id,project_id,role,granted_by)
              VALUES ($1,$2,$3,$4,$5) ON CONFLICT(invitation_id,project_id)
              DO UPDATE SET role=excluded.role,granted_by=excluded.granted_by`, in.OrganizationID, invitation, in.ProjectID, participantRole, in.ActorID); err != nil {
				return err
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
			return out, platform.Internal("invitation saved but delivery failed. Retry to issue a fresh link")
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
			 WHERE project_id = $1 AND user_id = $2 AND organization_id=$3 AND revoked_at IS NULL`, projectID, userID, orgID)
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

type MilestoneInput struct {
	Title        string     `json:"title"`
	Objective    string     `json:"objective"`
	Criteria     string     `json:"criteria"`
	Evidence     string     `json:"evidence"`
	OwnerID      *uuid.UUID `json:"owner_id"`
	DependencyID *uuid.UUID `json:"dependency_id"`
	TargetAt     *time.Time `json:"target_at"`
	Estimate     *bool      `json:"is_estimate"`
	Status       string     `json:"status"`
	Reason       string     `json:"reason"`
	Recovery     string     `json:"recovery"`
	Revision     int        `json:"revision"`
}

// PublishMilestone serializes dependency edits per project. Older status-only
// requests retain the existing plan and do not clear dates or assignments.
func (s *Service) PublishMilestone(ctx context.Context, actor platform.Actor, orgID, projectID, milestoneID uuid.UUID, in MilestoneInput, ip string) error {
	if !actor.Staff {
		return platform.Forbidden("staff access is required")
	}
	actorID := actor.UserID
	creating := milestoneID == uuid.Nil
	full := creating || in.Title != ""
	title := strings.TrimSpace(in.Title)
	if full && (len(title) < 2 || len(title) > 160 || strings.TrimSpace(in.Objective) == "" || strings.TrimSpace(in.Criteria) == "") {
		return platform.BadRequest("invalid_plan", "provide a title, business objective and acceptance criteria")
	}
	if !full && in.Status == "" && in.TargetAt == nil {
		return platform.BadRequest("invalid_plan", "provide a change")
	}
	switch in.Status {
	case "", "planned", "in_progress", "completed", "deferred":
	default:
		return platform.BadRequest("invalid_status", "choose a known milestone status")
	}
	if creating && in.TargetAt != nil && in.Estimate == nil {
		return platform.BadRequest("missing_commitment", "choose proposed or confirmed")
	}
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var locked uuid.UUID
		if err := tx.QueryRow(ctx, `SELECT id FROM projects WHERE id=$1 AND organization_id=$2 FOR UPDATE`, projectID, orgID).Scan(&locked); err != nil {
			if err == pgx.ErrNoRows {
				return ErrProjectNotFound
			}
			return err
		}
		if in.OwnerID != nil {
			var ok bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT FROM bp_project_members($1) WHERE user_id=$2 AND visibility='published')`, projectID, in.OwnerID).Scan(&ok); err != nil {
				return err
			}
			if !ok {
				return platform.BadRequest("invalid_owner", "choose a current project member")
			}
		}
		if in.DependencyID != nil {
			var valid bool
			if err := tx.QueryRow(ctx, `WITH RECURSIVE chain AS (
              SELECT id,dependency_id FROM milestones WHERE project_id=$1 AND id=$2
              UNION SELECT m.id,m.dependency_id FROM milestones m JOIN chain c ON c.dependency_id=m.id WHERE m.project_id=$1)
              SELECT count(*)>0 AND NOT coalesce(bool_or(id=$3),false) FROM chain`, projectID, in.DependencyID, milestoneID).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return platform.BadRequest("invalid_dependency", "choose a dependency on this project without a cycle")
			}
		}
		if creating {
			if err := tx.QueryRow(ctx, `INSERT INTO milestones(project_id,organization_id,title,objective,criteria,evidence,owner_id,dependency_id,status,target_at,is_estimate,completed_at)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,coalesce(nullif($9,''),'planned'),$10,coalesce($11,true),CASE WHEN $9='completed' THEN now() END) RETURNING id`,
				projectID, orgID, title, in.Objective, in.Criteria, in.Evidence, in.OwnerID, in.DependencyID, in.Status, in.TargetAt, in.Estimate).Scan(&milestoneID); err != nil {
				return err
			}
		} else {
			var previous *time.Time
			var revision int
			var priorTitle string
			if err := tx.QueryRow(ctx, `SELECT target_at,title,revision FROM milestones WHERE id=$1 AND project_id=$2 FOR UPDATE`, milestoneID, projectID).Scan(&previous, &priorTitle, &revision); err != nil {
				if err == pgx.ErrNoRows {
					return platform.NotFound("milestone not found")
				}
				return err
			}
			if (full || in.Revision != 0) && in.Revision != revision {
				return platform.Conflict("stale_milestone", "the plan changed. Reopen the milestone to review the latest revision")
			}
			if !full {
				title = priorTitle
			}
			if previous != nil && in.TargetAt != nil && !in.TargetAt.Equal(*previous) {
				if in.TargetAt.After(*previous) && (strings.TrimSpace(in.Reason) == "" || strings.TrimSpace(in.Recovery) == "") {
					return platform.BadRequest("missing_recovery", "explain the delay and the recovery plan")
				}
				if _, err := tx.Exec(ctx, `INSERT INTO milestone_delays(milestone_id,organization_id,previous_at,revised_at,reason,recovery_plan,recorded_by)
                    VALUES($1,$2,$3,$4,$5,$6,$7)`, milestoneID, orgID, previous, in.TargetAt, in.Reason, in.Recovery, actorID); err != nil {
					return err
				}
			}
			if _, err := tx.Exec(ctx, `UPDATE milestones SET title=$2,status=coalesce(nullif($3,''),status),
                completed_at=CASE WHEN $3='' THEN completed_at WHEN $3='completed' THEN coalesce(completed_at,now()) END,
                target_at=coalesce($4,target_at),is_estimate=coalesce($5,is_estimate),
                objective=CASE WHEN $6 THEN $7 ELSE objective END,criteria=CASE WHEN $6 THEN $8 ELSE criteria END,
                evidence=CASE WHEN $6 THEN $9 ELSE evidence END,owner_id=CASE WHEN $6 THEN $10 ELSE owner_id END,
                dependency_id=CASE WHEN $6 THEN $11 ELSE dependency_id END,revision=revision+1,updated_at=now() WHERE id=$1`,
				milestoneID, title, in.Status, in.TargetAt, in.Estimate, full, in.Objective, in.Criteria, in.Evidence, in.OwnerID, in.DependencyID); err != nil {
				return err
			}
		}
		if _, err := tx.Exec(ctx, `INSERT INTO milestone_history(organization_id,project_id,milestone_id,revision,snapshot,changed_by)
            SELECT organization_id,project_id,id,revision,to_jsonb(m),$2 FROM milestones m WHERE id=$1`, milestoneID, actorID); err != nil {
			return err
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
			Title:          "Roadmap · " + title,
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
			Metadata:       map[string]any{"status": in.Status},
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
