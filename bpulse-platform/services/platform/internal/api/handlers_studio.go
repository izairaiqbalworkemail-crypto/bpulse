package api

import (
	"context"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/projects"
)

// handleAdminCreateProject starts a project inside an organization. It may be
// attached to an enquiry, which is how a customer's history stays connected to
// the work it became.
func (s *Server) handleAdminCreateProject(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	var in struct {
		OrganizationID uuid.UUID  `json:"organization_id"`
		Name           string     `json:"name"`
		Reference      string     `json:"reference"`
		Summary        string     `json:"summary"`
		Stage          string     `json:"stage"`
		EnquiryID      *uuid.UUID `json:"enquiry_id"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if in.OrganizationID == uuid.Nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_org", "an organization is required"))
		return
	}

	if _, err := s.studioOrg(r.Context(), sess, in.OrganizationID.String(), []string{"founder", "admin", "project_lead"}); err != nil {
		platform.WriteErr(w, err)
		return
	}
	project, err := s.projects.Create(r.Context(), actorFor(sess), projects.CreateInput{
		OrganizationID: in.OrganizationID,
		Name:           in.Name,
		Reference:      in.Reference,
		Summary:        in.Summary,
		Stage:          in.Stage,
		EnquiryID:      in.EnquiryID,
		ActorID:        sess.UserID,
		IP:             platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, project)
}

// handleAdminProjectDetail returns a project with its members and updates.
func (s *Server) handleAdminProjectDetail(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	project, err := s.projects.Get(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	members, err := s.projects.ListMembers(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	updates, err := s.projects.ListUpdates(r.Context(), actorFor(sess), orgID, projectID, 50)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"project": project,
		"members": members,
		"updates": updates,
	})
}

// handleAdminAddMember grants access to one person and invites them if they
// have never signed in.
func (s *Server) handleAdminAddMember(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.leadOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	var in struct {
		Email  string `json:"email"`
		Name   string `json:"name"`
		Role   string `json:"role"`
		Invite bool   `json:"invite"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	if in.Invite {
		if _, err := s.studioOrg(r.Context(), sess, orgID.String(), []string{"admin", "founder"}); err != nil {
			platform.WriteProblem(w, platform.Forbidden("an administrator must invite new members"))
			return
		}
	}
	member, err := s.projects.AddMember(r.Context(), actorFor(sess), projects.MemberInput{
		OrganizationID: orgID,
		ProjectID:      projectID,
		Email:          in.Email,
		Name:           in.Name,
		Role:           in.Role,
		Invite:         in.Invite,
		ActorID:        sess.UserID,
		IP:             platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, member)
}

// handleAdminPublishUpdate publishes a progress note.
func (s *Server) handleAdminPublishUpdate(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	var in struct {
		Title         string     `json:"title"`
		Body          string     `json:"body"`
		ClientVisible bool       `json:"client_visible"`
		Why           string     `json:"why"`
		Problem       string     `json:"problem"`
		CanTest       string     `json:"can_test"`
		Technical     string     `json:"technical"`
		Limitations   string     `json:"limitations"`
		NextAction    string     `json:"next_action"`
		MilestoneID   *uuid.UUID `json:"milestone_id"`
		DeliverableID *uuid.UUID `json:"deliverable_id"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	authorName := ""
	_ = s.db.Auth(r.Context(), platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
		_ = tx.QueryRow(ctx, `SELECT display_name FROM users WHERE id = $1`, sess.UserID).Scan(&authorName)
		return nil
	})

	update, err := s.projects.PublishUpdate(r.Context(), actorFor(sess), projects.UpdateInput{
		OrganizationID: orgID,
		ProjectID:      projectID,
		Title:          in.Title,
		Body:           in.Body,
		ClientVisible:  in.ClientVisible,
		Why:            in.Why,
		Problem:        in.Problem,
		CanTest:        in.CanTest,
		Technical:      in.Technical,
		Limitations:    in.Limitations,
		NextAction:     in.NextAction,
		MilestoneID:    in.MilestoneID,
		DeliverableID:  in.DeliverableID,
		ActorID:        sess.UserID,
		AuthorName:     authorName,
		IP:             platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, update)
}

func (s *Server) handleAdminProjectStatus(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.leadOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}
	var in struct {
		Stage  string `json:"stage"`
		Health string `json:"health"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if err := s.projects.UpdateStatus(r.Context(), actorFor(sess), orgID, projectID, in.Stage, in.Health, sess.UserID, platform.ClientIP(r)); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleAdminMilestone(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}
	var milestoneID uuid.UUID
	if raw := r.PathValue("milestoneId"); raw != "" {
		milestoneID, err = uuid.Parse(raw)
		if err != nil || milestoneID == uuid.Nil {
			platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown milestone"))
			return
		}
	}
	var in projects.MilestoneInput
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if err := s.projects.PublishMilestone(r.Context(), actorFor(sess), orgID, projectID, milestoneID, in, platform.ClientIP(r)); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleAdminRequeueJob(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	jobID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown job"))
		return
	}
	var updated bool
	err = s.db.StaffSystem(r.Context(), func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE platform_jobs
			   SET state = 'ready', run_at = now(), last_error = NULL,
			       locked_at = NULL, locked_by = NULL, finished_at = NULL
			 WHERE id = $1 AND state = 'dead'`, jobID)
		if err != nil {
			return err
		}
		updated = tag.RowsAffected() == 1
		return nil
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if !updated {
		platform.WriteProblem(w, platform.NotFound("dead job not found"))
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "requeued"})
}

// handleProjectUpdates returns the updates a customer may read.
func (s *Server) handleProjectUpdates(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteJSON(w, http.StatusOK, map[string]any{"updates": []any{}})
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	updates, err := s.projects.ListUpdates(r.Context(), actorFor(sess), orgID, projectID, 50)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"updates": updates})
}

// handleProjectMembers returns who has access to a project.
func (s *Server) handleProjectMembers(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteJSON(w, http.StatusOK, map[string]any{"members": []any{}})
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	members, err := s.projects.ListMembers(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"members": members})
}

// handleOwnEnquiries returns the signed-in person's enquiry history.
func (s *Server) handleOwnEnquiries(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	enquiries, err := s.intake.ListOwnEnquiries(r.Context(), actorFor(sess))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"enquiries": enquiries})
}

// handleAdminOrganizations lists granted customer organizations. A staff member
// works inside one organization at a time, so this is the switcher's source.
func (s *Server) handleAdminOrganizations(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	var out []map[string]any

	err := s.db.Staff(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT o.id, o.name, o.slug, o.status, o.created_at, g.role,
			       (SELECT count(*)::int FROM organization_memberships m
			         WHERE m.organization_id = o.id AND m.status = 'active') AS members,
			       (SELECT count(*)::int FROM projects p
			         WHERE p.organization_id = o.id) AS projects
			  FROM organizations o
            JOIN studio_grants g ON g.organization_id=o.id
            WHERE g.user_id=$1 AND g.revoked_at IS NULL AND o.status='active'
			 ORDER BY o.name,o.id`, sess.UserID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var (
				id, slug, name, status, role string
				createdAt                    time.Time
				members, projects            int
			)
			if err := rows.Scan(&id, &name, &slug, &status, &createdAt, &role, &members, &projects); err != nil {
				return err
			}
			out = append(out, map[string]any{
				"id": id, "name": name, "slug": slug, "status": status,
				"created_at": createdAt, "role": role, "members": members, "projects": projects,
			})
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"organizations": out})
}

// handleAdminListClients lists the studio's client contacts.
func (s *Server) handleAdminListClients(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}

	var out []map[string]any
	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, name, coalesce(title, ''), email_normalized, created_at
			  FROM client_contacts
			 WHERE organization_id = $1
			 ORDER BY created_at DESC
			 LIMIT 100`, orgID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var (
				id                 uuid.UUID
				name, title, email string
				createdAt          time.Time
			)
			if err := rows.Scan(&id, &name, &title, &email, &createdAt); err != nil {
				return err
			}
			out = append(out, map[string]any{
				"id": id, "name": name, "title": title, "email": email, "created_at": createdAt,
			})
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"clients": out})
}

// handleAdminCreateClient records a client contact. It does not create an
// account and it does not grant access; those are separate decisions.
func (s *Server) handleAdminCreateClient(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.leadOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}

	var in struct {
		Name  string `json:"name"`
		Email string `json:"email"`
		Title string `json:"title"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	name := in.Name
	if len(name) < 2 {
		platform.WriteProblem(w, platform.BadRequest("invalid_name", "enter the client's name"))
		return
	}
	email, err := identity.NormalizeEmail(in.Email)
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_email", "enter a valid email address"))
		return
	}

	var id uuid.UUID
	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, `
			INSERT INTO client_contacts (organization_id, name, email_normalized, title)
			VALUES ($1, $2, $3, NULLIF($4, ''))
			ON CONFLICT (organization_id, email_normalized)
			DO UPDATE SET name = EXCLUDED.name, title = EXCLUDED.title, updated_at = now()
			RETURNING id`, orgID, name, email, in.Title).Scan(&id); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &sess.UserID,
			ActorKind:      "staff",
			Action:         "client.created",
			ResourceType:   "client_contact",
			ResourceID:     &id,
			IP:             platform.ClientIP(r),
		})
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, map[string]any{
		"id": id, "name": name, "email": email,
		"message": "Contact saved. This is not an account and grants no access.",
	})
}

// The invitation row serializes acceptance and cancellation. A canceled or
// replaced credential cannot pass bp_accept_invitation, so verification rolls back.
func (s *Server) handlePendingInvitations(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	org, err := uuid.Parse(r.URL.Query().Get("org"))
	if err != nil || org == uuid.Nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_org", "Choose an organization."))
		return
	}
	type pending struct {
		ID      uuid.UUID `json:"id"`
		Email   string    `json:"email"`
		Role    string    `json:"role"`
		Expires time.Time `json:"expires_at"`
	}
	list := []pending{}
	err = s.db.Tenant(r.Context(), org, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		var ok bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT FROM studio_grants g JOIN organizations o ON o.id=g.organization_id
   WHERE g.user_id=$1 AND g.organization_id=$2 AND g.revoked_at IS NULL AND g.role IN ('admin','founder') AND o.status='active')`, sess.UserID, org).Scan(&ok); err != nil {
			return err
		}
		if !ok {
			return platform.NotFound("organization not found")
		}
		if r.Method == http.MethodGet {
			rows, err := tx.Query(ctx, `SELECT id,email_normalized,role,expires_at FROM invitations
    WHERE organization_id=$1 AND status='pending' AND expires_at>now() ORDER BY created_at DESC,id LIMIT 100`, org)
			if err != nil {
				return err
			}
			defer rows.Close()
			for rows.Next() {
				var item pending
				if err := rows.Scan(&item.ID, &item.Email, &item.Role, &item.Expires); err != nil {
					return err
				}
				list = append(list, item)
			}
			return rows.Err()
		}
		id, err := uuid.Parse(r.PathValue("id"))
		if err != nil {
			return platform.NotFound("invitation unavailable")
		}
		tag, err := tx.Exec(ctx, `UPDATE invitations SET status='revoked'
   WHERE id=$1 AND organization_id=$2 AND status='pending' AND expires_at>now()`, id, org)
		if err != nil {
			return err
		}
		if tag.RowsAffected() != 1 {
			return platform.NotFound("invitation unavailable")
		}
		return audit.Record(ctx, tx, audit.Event{OrganizationID: &org, ActorID: &sess.UserID, ActorKind: "staff", Action: "invitation.revoked", ResourceType: "invitation", ResourceID: &id, IP: platform.ClientIP(r)})
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if r.Method == http.MethodGet {
		platform.WriteJSON(w, 200, map[string]any{"invitations": list})
		return
	}
	platform.WriteJSON(w, 200, map[string]string{"status": "revoked"})
}
