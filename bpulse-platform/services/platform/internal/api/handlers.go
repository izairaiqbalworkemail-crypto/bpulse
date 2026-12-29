package api

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// ── Identity ──────────────────────────────────────────────────────────

func (s *Server) handleRequestLink(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Email string `json:"email"`
		Kind  string `json:"kind"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if in.Kind == "" {
		in.Kind = "client"
	}

	// The service never reveals whether the address exists. The handler
	// returns the same 202 either way.
	if err := s.identity.RequestSignIn(r.Context(), in.Email, in.Kind,
		platform.ClientIP(r), r.UserAgent()); err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusAccepted, map[string]string{
		"status": "sent",
		// Honest copy: this does not confirm delivery to the inbox.
		"message": "If that address can open a workspace, a link is on its way.",
	})
}

func (s *Server) handleVerify(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Token string `json:"token"`
		Kind  string `json:"kind"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if in.Kind == "" {
		in.Kind = "client"
	}

	token, expires, err := s.identity.Verify(r.Context(), in.Token, in.Kind,
		platform.ClientIP(r), r.UserAgent())
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	s.setSessionCookie(w, token, expires)
	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"status":  "authenticated",
		"expires": expires.UTC().Format(time.RFC3339),
	})
}

func (s *Server) handleAcceptInvitation(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Token string `json:"token"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	token, expires, err := s.identity.AcceptInvitation(r.Context(), in.Token,
		platform.ClientIP(r), r.UserAgent())
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	s.setSessionCookie(w, token, expires)
	platform.WriteJSON(w, http.StatusOK, map[string]any{"status": "authenticated"})
}

func (s *Server) handleLogout(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	if err := s.identity.Revoke(r.Context(), sess.UserID, sess.ID); err != nil {
		platform.WriteErr(w, err)
		return
	}
	s.clearSessionCookie(w)
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "signed_out"})
}

func (s *Server) handleSession(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, _ := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))

	// The account screen and the greeting both need a name. Reading the
	// caller's own row is allowed without auth mode, but the verified email
	// lives on the identity, so this one query uses it.
	var name, email string
	_ = s.db.Auth(r.Context(), platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
		_ = tx.QueryRow(ctx, `
			SELECT coalesce(u.display_name, ''), coalesce(i.email_normalized, '')
			  FROM users u
			  LEFT JOIN identities i ON i.user_id = u.id AND i.verified_at IS NOT NULL
			 WHERE u.id = $1
			 LIMIT 1`, sess.UserID).Scan(&name, &email)
		return nil
	})

	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"authenticated": true,
		"user_id":       sess.UserID,
		"kind":          sess.Kind,
		"name":          name,
		"email":         email,
		"expires":       sess.ExpiresAt.UTC().Format(time.RFC3339),
		"organization":  orgOrNil(orgID),
	})
}

func orgOrNil(orgID uuid.UUID) any {
	if orgID == uuid.Nil {
		return nil
	}
	return orgID
}

func (s *Server) handleListSessions(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	rows, err := s.identity.ListSessions(r.Context(), sess.UserID, sess.ID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"sessions": rows})
}

func (s *Server) handleRevokeSession(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown session"))
		return
	}
	if err := s.identity.Revoke(r.Context(), sess.UserID, id); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "revoked"})
}

// ── Intake ────────────────────────────────────────────────────────────

func (s *Server) handleCreateEnquiry(w http.ResponseWriter, r *http.Request) {
	if !s.allowShared(w, r, "enquiry:"+platform.ClientIP(r), 0.05, 3) {
		return
	}
	var in intake.EnquiryInput
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	in.IP = platform.ClientIP(r)
	in.UserAgent = r.UserAgent()

	enquiry, err := s.intake.CreateEnquiry(r.Context(), in)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	// The response confirms receipt. It never confirms an account, a
	// delivery or an email address on file.
	platform.WriteJSON(w, http.StatusCreated, map[string]any{
		"id":                enquiry.ID,
		"reference":         enquiry.Reference,
		"status":            enquiry.Status,
		"workspace_consent": enquiry.WorkspaceConsent,
		"message":           "Your enquiry is with the studio. You will hear back from a person.",
	})
}

func (s *Server) handleListEnquiries(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	limit := 50
	var out []map[string]any

	err := s.db.Staff(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, reference, name, email, company, status, workspace_consent, created_at,message,
 (SELECT b.answers FROM project_briefs b WHERE b.enquiry_id=enquiries.id AND submitted_at IS NOT NULL)
 FROM enquiries
			 ORDER BY created_at DESC
			 LIMIT $1`, limit)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var (
				id                     uuid.UUID
				reference, name, email string
				company                *string
				status                 string
				consent                bool
				createdAt              time.Time
			)
			var message string
			var answers map[string]string
			if err := rows.Scan(&id, &reference, &name, &email, &company, &status, &consent, &createdAt, &message, &answers); err != nil {
				return err
			}
			out = append(out, map[string]any{
				"id": id, "reference": reference, "name": name, "email": email,
				"company": company, "status": status, "workspace_consent": consent, "message": message, "answers": answers, "submitted": answers != nil,
				"created_at": createdAt,
			})
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"enquiries": out})
}

// ── Workspace ─────────────────────────────────────────────────────────

// NextReview names the exact pending review for the Today spotlight.
type NextReview struct {
	VersionID     uuid.UUID `json:"version_id"`
	ProjectID     uuid.UUID `json:"project_id"`
	ProjectName   string    `json:"project_name"`
	DeliverableID uuid.UUID `json:"deliverable_id"`
	Title         string    `json:"title"`
	Number        int       `json:"number"`
}

// Overview is the Today screen's data. Every field is a count or a row that
// exists; nothing is estimated and nothing is invented.
type Overview struct {
	Projects    int `json:"projects"`
	Active      int `json:"active_projects"`
	Unread      int `json:"unread"`
	OpenReviews int `json:"open_reviews"`
	Milestones  int `json:"milestones"`

	// NextReview deep-links the oldest version awaiting this caller's
	// review; nil when nothing waits.
	NextReview *NextReview `json:"next_review"`

	// PreviousSeenAt is the visit before the current one. Overview reads it
	// and does not advance it. An explicit visit records the boundary.
	PreviousSeenAt *time.Time `json:"previous_seen_at"`

	UpcomingMilestones []MilestoneBrief `json:"upcoming_milestones"`
	RecentUpdates      []UpdateBrief    `json:"recent_updates"`
	UnreadThreads      int              `json:"unread_conversations"`
}

type MilestoneBrief struct {
	ID          string     `json:"id"`
	Title       string     `json:"title"`
	Status      string     `json:"status"`
	ProjectID   string     `json:"project_id"`
	ProjectName string     `json:"project_name"`
	TargetAt    *time.Time `json:"target_at"`
	IsEstimate  bool       `json:"is_estimate"`
}

type UpdateBrief struct {
	ID          string     `json:"id"`
	Title       string     `json:"title"`
	Summary     string     `json:"summary"`
	ProjectID   string     `json:"project_id"`
	ProjectName string     `json:"project_name"`
	AuthorName  string     `json:"author_name"`
	PublishedAt *time.Time `json:"published_at"`
}

func (s *Server) handleOverview(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if noOrg(w, orgID, Overview{}) {
		return
	}

	out := Overview{UpcomingMilestones: []MilestoneBrief{}, RecentUpdates: []UpdateBrief{}}

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		// The caller may read their own user row. This does not write:
		// concurrent dashboard requests must not advance the visit and hide
		// unread activity.
		if err := tx.QueryRow(ctx, `
			SELECT CASE
			         WHEN visit_started_at IS NOT NULL
			          AND visit_started_at > now() - interval '30 minutes'
			         THEN previous_seen_at
			         ELSE last_seen_at
			       END
			  FROM users WHERE id = $1`, sess.UserID).Scan(&out.PreviousSeenAt); err != nil {
			return err
		}

		staff := sess.Kind == "staff"
		visible := func(alias string) string {
			return `EXISTS (
				SELECT 1 FROM project_participants pp
				 WHERE pp.project_id = ` + alias + `.id AND pp.user_id = $3
				   AND pp.revoked_at IS NULL AND pp.visibility = 'published')`
		}

		if err := tx.QueryRow(ctx, `
			SELECT count(*)::int FROM projects p
			 WHERE p.organization_id = $1 AND ($2 OR `+visible("p")+`)`, orgID, staff, sess.UserID).
			Scan(&out.Projects); err != nil {
			return err
		}

		if err := tx.QueryRow(ctx, `
			SELECT count(*)::int FROM projects p
			 WHERE p.organization_id = $1 AND p.stage IN ('scoping', 'active')
			   AND ($2 OR `+visible("p")+`)`, orgID, staff, sess.UserID).
			Scan(&out.Active); err != nil {
			return err
		}

		if err := tx.QueryRow(ctx, `
			SELECT count(*)::int FROM notifications n
			 WHERE n.user_id = $1 AND n.organization_id = $2 AND n.read_at IS NULL
			   AND n.suppressed_at IS NULL
			   AND `+notifyVisibleSQL(),
			sess.UserID, orgID).Scan(&out.Unread); err != nil {
			return err
		}

		if err := tx.QueryRow(ctx, `
			SELECT count(*)::int FROM milestones m JOIN projects p ON p.id=m.project_id
 WHERE m.organization_id=$1 AND m.status<>'completed' AND ($2 OR `+visible("p")+`)`, orgID, staff, sess.UserID).Scan(&out.Milestones); err != nil {
			return err
		}

		// A review is a submitted deliverable version awaiting the client's
		// decision. Row scope matches what the caller can actually open.
		if err := tx.QueryRow(ctx, `
			SELECT count(*)::int FROM deliverable_versions v
			  JOIN deliverables d ON d.id = v.deliverable_id
			  JOIN projects p ON p.id = d.project_id
			 WHERE v.organization_id = $1 AND v.status = 'submitted'
			   AND ($2 OR `+visible("p")+`)`, orgID, staff, sess.UserID).
			Scan(&out.OpenReviews); err != nil {
			return err
		}

		if out.OpenReviews > 0 {
			var nr NextReview
			err := tx.QueryRow(ctx, `
				SELECT p.id, p.name, d.id, d.title, v.number,v.id
				  FROM deliverable_versions v
				  JOIN deliverables d ON d.id = v.deliverable_id
				  JOIN projects p ON p.id = d.project_id
				 WHERE v.organization_id = $1 AND v.status = 'submitted'
				   AND ($2 OR `+visible("p")+`)
				 ORDER BY v.submitted_at
				 LIMIT 1`, orgID, staff, sess.UserID).
				Scan(&nr.ProjectID, &nr.ProjectName, &nr.DeliverableID, &nr.Title, &nr.Number, &nr.VersionID)
			if err == nil {
				out.NextReview = &nr
			} else if err != pgx.ErrNoRows {
				return err
			}
		}

		rows, err := tx.Query(ctx, `
			SELECT m.id, m.title, m.status, m.project_id, p.name, m.target_at, m.is_estimate
			  FROM milestones m
			  JOIN projects p ON p.id = m.project_id
			 WHERE m.organization_id = $1
			   AND m.status IN ('planned', 'in_progress')
			   AND ($2 OR EXISTS (
			     SELECT 1 FROM project_participants pp
			      WHERE pp.project_id = m.project_id AND pp.user_id = $3
			        AND pp.revoked_at IS NULL AND pp.visibility = 'published'))
			 ORDER BY m.target_at NULLS LAST, m.created_at
			 LIMIT 4`, orgID, staff, sess.UserID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var m MilestoneBrief
			if err := rows.Scan(&m.ID, &m.Title, &m.Status, &m.ProjectID, &m.ProjectName,
				&m.TargetAt, &m.IsEstimate); err != nil {
				return err
			}
			out.UpcomingMilestones = append(out.UpcomingMilestones, m)
		}
		if err := rows.Err(); err != nil {
			return err
		}

		updates, err := tx.Query(ctx, `
			SELECT u.id, u.title,
			       -- Cut at a word boundary. A preview that ends mid-word reads
			       -- as a rendering bug rather than a summary.
			       CASE WHEN length(u.body) > 200
			            THEN regexp_replace(left(u.body, 200), '\s+\S*$', '') || '…'
			            ELSE u.body END,
			       u.project_id, p.name, u.author_name, u.published_at
			  FROM project_updates u
			  JOIN projects p ON p.id = u.project_id
			 WHERE u.organization_id = $1
			   AND u.client_visible = true
			   AND u.published_at IS NOT NULL
			   AND ($2 OR EXISTS (
			     SELECT 1 FROM project_participants pp
			      WHERE pp.project_id = u.project_id AND pp.user_id = $3
			        AND pp.revoked_at IS NULL AND pp.visibility = 'published'))
			 ORDER BY u.published_at DESC NULLS LAST
			 LIMIT 3`, orgID, staff, sess.UserID)
		if err != nil {
			return err
		}
		defer updates.Close()

		for updates.Next() {
			var u UpdateBrief
			if err := updates.Scan(&u.ID, &u.Title, &u.Summary, &u.ProjectID, &u.ProjectName,
				&u.AuthorName, &u.PublishedAt); err != nil {
				return err
			}
			out.RecentUpdates = append(out.RecentUpdates, u)
		}
		if err := updates.Err(); err != nil {
			return err
		}

		return tx.QueryRow(ctx, `
			SELECT count(*)::int FROM conversations c
			 WHERE c.organization_id = $1 AND c.status <> 'archived'
			   AND EXISTS (SELECT 1 FROM conversation_participants p
			                WHERE p.conversation_id = c.id AND p.user_id = $2 AND p.left_at IS NULL)
			   AND ($3 OR c.project_id IS NULL OR EXISTS (
			         SELECT 1 FROM project_participants pp
			          WHERE pp.project_id = c.project_id AND pp.user_id = $2
			            AND pp.revoked_at IS NULL AND pp.visibility = 'published'))
			   AND EXISTS (
			     SELECT 1 FROM messages m
			      WHERE m.conversation_id = c.id AND m.status = 'published'
			        AND m.author_id IS DISTINCT FROM $2
			        AND m.created_at > COALESCE((
			          SELECT last_read_at FROM read_cursors rc
			           WHERE rc.conversation_id = c.id AND rc.user_id = $2), to_timestamp(0)))`,
			orgID, sess.UserID, staff).Scan(&out.UnreadThreads)
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, out)
}

// handleVisit records an explicit workspace visit. Concurrent tabs share one
// visit for 30 minutes, so a second tab cannot advance the previous-visit
// clock and hide activity the first tab has not finished showing.
func (s *Server) handleVisit(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	var previous *time.Time
	err := s.db.Auth(r.Context(), platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `
			UPDATE users
			   SET previous_seen_at = CASE
			         WHEN visit_started_at IS NULL OR visit_started_at < now() - interval '30 minutes'
			         THEN last_seen_at
			         ELSE previous_seen_at
			       END,
			       last_seen_at = CASE
			         WHEN visit_started_at IS NULL OR visit_started_at < now() - interval '30 minutes'
			         THEN now()
			         ELSE last_seen_at
			       END,
			       visit_started_at = CASE
			         WHEN visit_started_at IS NULL OR visit_started_at < now() - interval '30 minutes'
			         THEN now()
			         ELSE visit_started_at
			       END,
			       updated_at = now()
			 WHERE id = $1
			 RETURNING previous_seen_at`, sess.UserID).Scan(&previous)
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"previous_seen_at": previous})
}

func notifyVisibleSQL() string {
	return `(public.bp_is_staff() OR public.bp_project_reader(n.organization_id,n.project_id,n.user_id))
    AND (n.resource_type IS DISTINCT FROM 'message' OR EXISTS(
        SELECT FROM messages m JOIN conversations c ON c.id=m.conversation_id
         JOIN conversation_participants cp ON cp.conversation_id=c.id
        WHERE m.id=n.resource_id AND m.status='published' AND cp.user_id=n.user_id AND cp.left_at IS NULL
          AND (public.bp_is_staff() OR public.bp_project_reader(n.organization_id,c.project_id,n.user_id))))
    AND (n.resource_type IS DISTINCT FROM 'document' OR EXISTS(
        SELECT FROM documents d WHERE d.id=n.resource_id AND d.status='published'))
    AND NOT EXISTS (
		SELECT 1 FROM notification_preferences pref
		 WHERE pref.user_id = n.user_id
		   AND pref.organization_id = n.organization_id
		   AND pref.in_app = false
		   AND pref.event_type = coalesce(n.event_type, CASE n.kind
		         WHEN 'message' THEN 'message.created'
		         WHEN 'deliverable' THEN 'deliverable.submitted'
		         WHEN 'update' THEN 'update.published'
		         WHEN 'milestone' THEN 'milestone.updated'
		         WHEN 'decision' THEN 'deliverable.reviewed'
		         ELSE ''
		       END)
	)`
}

func (s *Server) handleNotifications(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if noOrg(w, orgID, map[string]any{"notifications": []any{}}) {
		return
	}

	var out []map[string]any

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, kind, title, body, href, resource_type, resource_id, read_at, created_at
			  FROM notifications n
			 WHERE n.user_id = $1 AND n.organization_id = $2
			   AND n.suppressed_at IS NULL
			   AND `+notifyVisibleSQL()+`
			 ORDER BY created_at DESC
			 LIMIT 50`, sess.UserID, orgID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var (
				id, resourceID uuid.UUID
				kind, title    string
				body, href     *string
				resourceType   *string
				readAt         *time.Time
				createdAt      time.Time
			)
			if err := rows.Scan(&id, &kind, &title, &body, &href, &resourceType, &resourceID, &readAt, &createdAt); err != nil {
				return err
			}
			out = append(out, map[string]any{
				"id": id, "kind": kind, "title": title, "body": body, "href": href,
				"resource_type": resourceType, "resource_id": resourceID,
				"read": readAt != nil, "created_at": createdAt,
			})
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"notifications": out})
}

func (s *Server) handleReadNotification(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "notification") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown notification"))
		return
	}

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE notifications SET read_at = now()
			 WHERE id = $1 AND user_id = $2 AND organization_id = $3 AND read_at IS NULL`,
			id, sess.UserID, orgID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return platform.NotFound("notification not found")
		}
		return nil
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "read"})
}

// ── Projects ──────────────────────────────────────────────────────────

func (s *Server) handleListProjects(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if noOrg(w, orgID, map[string]any{"projects": []any{}}) {
		return
	}

	var out []map[string]any

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT p.id, p.reference, p.name, p.summary, p.stage, p.health,
			       (SELECT count(*)::int FROM milestones m
			         WHERE m.project_id = p.id AND m.status = 'completed') AS done,
			       (SELECT count(*)::int FROM milestones m
			         WHERE m.project_id = p.id) AS total
			  FROM projects p
			 WHERE p.organization_id = $1
			   AND ($2 OR EXISTS (
			     SELECT 1 FROM project_participants pp
			      WHERE pp.project_id = p.id AND pp.user_id = $3
			        AND pp.revoked_at IS NULL AND pp.visibility = 'published'))
			 ORDER BY p.created_at DESC`, orgID, sess.Kind == "staff", sess.UserID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var (
				id, ref, name string
				summary       *string
				stage, health string
				done, total   int
			)
			if err := rows.Scan(&id, &ref, &name, &summary, &stage, &health, &done, &total); err != nil {
				return err
			}
			out = append(out, map[string]any{
				"id": id, "reference": ref, "name": name, "summary": summary,
				"stage": stage, "health": health, "milestones_done": done, "milestones_total": total,
			})
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"projects": out})
}

func (s *Server) handleGetProject(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "project") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	var (
		project    map[string]any
		milestones []map[string]any
	)

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		var (
			ref, name, stage, health string
			summary                  *string
		)
		err := tx.QueryRow(ctx, `
			SELECT reference, name, summary, stage, health
			  FROM projects p
			 WHERE p.id = $1 AND p.organization_id = $2
			   AND ($3 OR EXISTS (
			     SELECT 1 FROM project_participants pp
			      WHERE pp.project_id = p.id AND pp.user_id = $4
			        AND pp.revoked_at IS NULL AND pp.visibility = 'published'))`,
			id, orgID, sess.Kind == "staff", sess.UserID).
			Scan(&ref, &name, &summary, &stage, &health)
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.NotFound("project not found")
		}
		if err != nil {
			return err
		}
		project = map[string]any{
			"id": id, "reference": ref, "name": name, "summary": summary,
			"stage": stage, "health": health,
		}

		rows, err := tx.Query(ctx, `
            SELECT jsonb_build_object('id',m.id,'title',m.title,'status',m.status,'target_at',m.target_at,
              'is_estimate',m.is_estimate,'completed_at',m.completed_at,'objective',m.objective,'criteria',m.criteria,
              'evidence',m.evidence,'owner_id',owner.user_id,'owner',owner.name,'dependency_id',m.dependency_id,
              'dependency',dep.title,'reason',delay.reason,'recovery',delay.recovery_plan,'previous_at',delay.previous_at,
              'revision',m.revision,'history',(
                SELECT jsonb_agg(jsonb_build_object('revision',h.revision,'changed_at',h.changed_at,'title',h.snapshot->>'title',
                    'status',h.snapshot->>'status','target_at',h.snapshot->>'target_at','is_estimate',h.snapshot->'is_estimate',
                    'evidence',h.snapshot->>'evidence') ORDER BY h.revision DESC)
                FROM milestone_history h WHERE h.milestone_id=m.id))
            FROM milestones m
            LEFT JOIN bp_project_members($1) owner ON owner.user_id=m.owner_id AND owner.visibility='published'
            LEFT JOIN milestones dep ON dep.id=m.dependency_id AND dep.project_id=m.project_id
            LEFT JOIN LATERAL (SELECT * FROM milestone_delays WHERE milestone_id=m.id ORDER BY recorded_at DESC LIMIT 1) delay ON true
            WHERE m.project_id=$1 ORDER BY m.target_at NULLS LAST,m.created_at`, id)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var item map[string]any
			if err := rows.Scan(&item); err != nil {
				return err
			}
			milestones = append(milestones, item)
		}
		return rows.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"project":    project,
		"milestones": milestones,
	})
}

// ── Messaging ─────────────────────────────────────────────────────────

func (s *Server) handleListConversations(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if noOrg(w, orgID, map[string]any{"conversations": []any{}}) {
		return
	}

	rows, err := s.messaging.ListConversations(r.Context(), actorFor(sess), orgID, 50)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"conversations": rows})
}

func (s *Server) handleCreateConversation(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "organization") {
		return
	}

	var in struct {
		ProjectID *uuid.UUID `json:"project_id"`
		Topic     string     `json:"topic"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	in.Topic = strings.TrimSpace(in.Topic)
	if len(in.Topic) > 120 {
		platform.WriteProblem(w, platform.BadRequest("invalid_topic", "keep the topic under 120 characters"))
		return
	}

	var conversationID uuid.UUID

	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		if in.ProjectID != nil {
			var valid bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT FROM projects WHERE id=$1 AND organization_id=$2)`, in.ProjectID, orgID).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return platform.NotFound("project not found")
			}
		}
		// A client may only start a conversation on a project they can see.
		if in.ProjectID != nil && sess.Kind != "staff" {
			var allowed bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (
				  SELECT 1 FROM project_participants
				   WHERE project_id = $1 AND user_id = $2
				     AND revoked_at IS NULL AND visibility = 'published')`,
				*in.ProjectID, sess.UserID).Scan(&allowed); err != nil {
				return err
			}
			if !allowed {
				return platform.NotFound("project not found")
			}
		}

		kind := "direct"
		if in.ProjectID != nil {
			kind = "project"
		}

		if err := tx.QueryRow(ctx, `
			INSERT INTO conversations (organization_id, project_id, kind, topic, created_by)
			VALUES ($1, $2, $3, NULLIF($4, ''), $5)
			RETURNING id`,
			orgID, in.ProjectID, kind, in.Topic, sess.UserID).Scan(&conversationID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO conversation_participants (conversation_id, user_id, role)
			VALUES ($1, $2, 'member')`, conversationID, sess.UserID); err != nil {
			return err
		}

		// Only people explicitly assigned to this project join its shared thread.
		// New client conversations also need a recipient in Studio.
		if sess.Kind == "client" {
			if _, err := tx.Exec(ctx, `
                INSERT INTO conversation_participants(conversation_id,user_id,role)
                SELECT $1,pp.user_id,'member' FROM project_participants pp
                 WHERE pp.organization_id=$2 AND pp.project_id=$3 AND pp.revoked_at IS NULL
                   AND pp.role IN ('engineer','lead') AND pp.user_id<>$4
                ON CONFLICT DO NOTHING`, conversationID, orgID, in.ProjectID, sess.UserID); err != nil {
				return err
			}
		}

		// Staff starting a project conversation brings the published project
		// participants in, so the client is not left outside their own thread.
		if sess.Kind == "staff" && in.ProjectID != nil {
			if _, err := tx.Exec(ctx, `
				INSERT INTO conversation_participants (conversation_id, user_id, role)
				SELECT $1, pp.user_id, 'member'
				  FROM project_participants pp
				 WHERE pp.project_id = $2 AND pp.revoked_at IS NULL
				   AND pp.visibility = 'published' AND pp.user_id <> $3
				ON CONFLICT DO NOTHING`, conversationID, *in.ProjectID, sess.UserID); err != nil {
				return err
			}
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &sess.UserID,
			ActorKind:      "user",
			Action:         "conversation.created",
			ResourceType:   "conversation",
			ResourceID:     &conversationID,
		})
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	conv, err := s.messaging.GetConversation(r.Context(), actorFor(sess), orgID, conversationID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, conv)
}

func (s *Server) handleListMessages(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "conversation") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown conversation"))
		return
	}

	limit := 50
	if raw := r.URL.Query().Get("limit"); raw != "" {
		if n, err := parsePositiveInt(raw); err == nil {
			limit = n
		}
	}

	messages, next, err := s.messaging.SearchMessages(r.Context(), actorFor(sess), orgID, id,
		r.URL.Query().Get("before"), limit, r.URL.Query().Get("q"), r.URL.Query().Get("saved") == "true")
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"messages": messages,
		"next":     next,
	})
}

func (s *Server) handleSendMessage(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "conversation") {
		return
	}
	if !s.allowShared(w, r, "message:"+sess.UserID.String(), 1, 20) {
		return
	}
	conversationID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown conversation"))
		return
	}

	var in struct {
		Body        string      `json:"body"`
		ReplyToID   *uuid.UUID  `json:"reply_to_id"`
		OperationID *uuid.UUID  `json:"operation_id"`
		DocumentIDs []uuid.UUID `json:"document_ids"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	kind := "client"
	authorName := ""
	if sess.Kind == "staff" {
		kind = "staff"
	}
	_ = s.db.Auth(r.Context(), platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
		_ = tx.QueryRow(ctx, `SELECT display_name FROM users WHERE id = $1`, sess.UserID).Scan(&authorName)
		return nil
	})

	msg, err := s.messaging.Send(r.Context(), actorFor(sess), messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sess.UserID,
		AuthorKind:     kind,
		AuthorName:     authorName,
		Body:           in.Body,
		ReplyToID:      in.ReplyToID,
		OperationID:    in.OperationID,
		DocumentIDs:    in.DocumentIDs,
		IP:             platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, msg)
}

func (s *Server) handlePutDraft(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "conversation") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown conversation"))
		return
	}

	var in struct {
		Body             string `json:"body"`
		ExpectedRevision int    `json:"expected_revision"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	draft, err := s.messaging.PutDraft(r.Context(), actorFor(sess), orgID, id, in.Body, in.ExpectedRevision)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, draft)
}

func (s *Server) handleGetDraft(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "conversation") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown conversation"))
		return
	}

	draft, err := s.messaging.GetDraft(r.Context(), actorFor(sess), orgID, id)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if draft == nil {
		platform.WriteJSON(w, http.StatusOK, map[string]any{"draft": nil})
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"draft": draft})
}

func (s *Server) handleMarkRead(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "conversation") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown conversation"))
		return
	}

	if err := s.messaging.MarkRead(r.Context(), actorFor(sess), orgID, id); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "read"})
}

func (s *Server) handleToggleSave(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "message") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown message"))
		return
	}

	saved, err := s.messaging.ToggleSave(r.Context(), actorFor(sess), orgID, id)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"saved": saved})
}

func (s *Server) handleReaction(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if refuseNoOrg(w, orgID, "message") {
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown message"))
		return
	}

	var in struct {
		Kind string `json:"kind"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	if err := s.messaging.AddReaction(r.Context(), actorFor(sess), orgID, id, in.Kind); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "recorded"})
}

// ── Operations ────────────────────────────────────────────────────────

func (s *Server) handleAdminOverview(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	var out map[string]any

	var (
		newEnquiries, pendingRegistrations, pendingInvitations int
		activeOrganizations, outboxPending, jobsReady          int
		jobsDead, deliveryFailures                             int
	)

	err := s.db.Staff(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM enquiries WHERE status = 'received'`).Scan(&newEnquiries); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM pending_registrations WHERE status = 'awaiting_verification'`).Scan(&pendingRegistrations); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM invitations WHERE status = 'pending'`).Scan(&pendingInvitations); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM organizations WHERE status = 'active'`).Scan(&activeOrganizations); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM outbox_events WHERE relayed_at IS NULL`).Scan(&outboxPending); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM platform_jobs WHERE state IN ('ready','retry_wait')`).Scan(&jobsReady); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM platform_jobs WHERE state = 'dead'`).Scan(&jobsDead); err != nil {
			return err
		}
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM email_deliveries WHERE status IN ('failed','bounced','complained')`).Scan(&deliveryFailures); err != nil {
			return err
		}

		out = map[string]any{
			"new_enquiries":         newEnquiries,
			"pending_registrations": pendingRegistrations,
			"pending_invitations":   pendingInvitations,
			"active_organizations":  activeOrganizations,
			"outbox_pending":        outboxPending,
			"jobs_ready":            jobsReady,
			"jobs_dead":             jobsDead,
			"delivery_failures":     deliveryFailures,
		}
		return nil
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, out)
}

func (s *Server) handleAdminDeliveries(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	rows, err := s.emailer.ListDeliveries(r.Context(), orgID, 50)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"deliveries": rows})
}

func (s *Server) handleAdminCreateInvitation(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	var in struct {
		OrganizationID uuid.UUID `json:"organization_id"`
		Email          string    `json:"email"`
		Role           string    `json:"role"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if in.OrganizationID == uuid.Nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_org", "an organization is required"))
		return
	}

	if _, err := s.studioOrg(r.Context(), sess, in.OrganizationID.String(), []string{"founder", "admin"}); err != nil {
		platform.WriteErr(w, err)
		return
	}
	id, err := s.intake.CreateInvitation(r.Context(), intake.InvitationInput{
		OrganizationID: in.OrganizationID,
		Email:          in.Email,
		Role:           in.Role,
		InvitedBy:      sess.UserID,
		IP:             platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusCreated, map[string]any{
		"id":      id,
		"status":  "pending",
		"message": "The invitation is queued. It is not access until it is accepted.",
	})
}

// ── Webhooks ──────────────────────────────────────────────────────────

// handleResendWebhook applies signed provider events. It fails closed: with
// no signing secret configured, every event is rejected.
func (s *Server) handleResendWebhook(w http.ResponseWriter, r *http.Request) {
	event, err := s.verifyResend(r)
	if err != nil {
		platform.WriteProblem(w, platform.Unauthorized("invalid signature"))
		return
	}

	// Record first so a duplicate delivery is harmless.
	err = s.db.System(r.Context(), func(ctx context.Context, tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			INSERT INTO inbound_events (provider, event_key, event_type, payload, status)
			VALUES ('resend', $1, $2, $3::jsonb, 'processed')
			ON CONFLICT (provider, event_key) DO NOTHING`,
			event.ID, event.Type, string(event.Raw))
		return err
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if event.ProviderID != "" && event.Status != "" {
		if err := s.emailer.ApplyProviderEvent(r.Context(), event.ProviderID, event.Status); err != nil {
			platform.WriteErr(w, err)
			return
		}
	}

	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func parsePositiveInt(raw string) (int, error) {
	var n int
	_, err := fmt.Sscanf(raw, "%d", &n)
	if err != nil || n <= 0 {
		return 0, errors.New("invalid")
	}
	if n > 100 {
		n = 100
	}
	return n, nil
}
