// Package api wires the HTTP surface. It holds no business rules: every
// handler validates its input, resolves the actor, and calls a service.
package api

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/delivery"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/handover"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/keptsync"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/knowledge"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/projects"
)

// Server is the API. Every dependency is explicit.
type Server struct {
	cfg       platform.Config
	log       *slog.Logger
	db        *platform.DB
	identity  *identity.Service
	intake    *intake.Service
	messaging *messaging.Service
	hub       *messaging.Hub
	emailer   *notifications.Emailer
	relay     *notifications.Relay
	projects  *projects.Service
	knowledge *knowledge.Service
	delivery  *delivery.Service
	documents *documents.Service
	handover  *handover.Service
	kept      *keptsync.Syncer

	mux *http.ServeMux
}

func New(
	cfg platform.Config,
	log *slog.Logger,
	db *platform.DB,
	ident *identity.Service,
	in *intake.Service,
	msg *messaging.Service,
	hub *messaging.Hub,
	emailer *notifications.Emailer,
	relay *notifications.Relay,
	projectService *projects.Service,
	knowledgeService *knowledge.Service,
	deliveryService *delivery.Service,
	documentService *documents.Service,
	handoverService *handover.Service,
) *Server {
	if log == nil {
		log = slog.Default()
	}
	s := &Server{
		cfg:       cfg,
		log:       log,
		db:        db,
		identity:  ident,
		intake:    in,
		messaging: msg,
		hub:       hub,
		emailer:   emailer,
		relay:     relay,
		projects:  projectService,
		knowledge: knowledgeService,
		delivery:  deliveryService,
		documents: documentService,
		handover:  handoverService,
		mux:       http.NewServeMux(),
	}
	s.routes()
	return s
}

// SetKept attaches the runtime reconciler. A nil syncer leaves Kept disabled.
func (s *Server) SetKept(syncer *keptsync.Syncer) { s.kept = syncer }

func (s *Server) Handler() http.Handler {
	var h http.Handler = s.mux
	h = platform.RequireSameOrigin(h)
	h = platform.SecurityHeaders(h)
	h = platform.Recoverer(h)
	h = s.logRequests(h)
	h = platform.Tracing(h)
	h = platform.RequestID(h)
	return h
}

func (s *Server) logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusRecorder{ResponseWriter: w}
		next.ServeHTTP(sw, r)

		// Health checks are noisy and carry no signal.
		if r.URL.Path == "/healthz" || r.URL.Path == "/readyz" {
			return
		}

		trace := platform.TraceFrom(r.Context())
		count, micros := platform.QueryTotals(r.Context())
		acquire, held := platform.PoolTimes(r.Context())
		s.log.Info("request",
			"method", r.Method,
			"route", r.Pattern,
			"acquire_us", acquire, "held_us", held, "db_queries", count, "db_us", micros,
			"status", sw.status,
			"ms", time.Since(start).Milliseconds(),
			"request_id", platform.RequestIDFrom(r.Context()),
			"trace_id", trace.TraceID,
			"span_id", trace.SpanID,
		)
	})
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (s *statusRecorder) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

func (s *statusRecorder) Write(b []byte) (int, error) {
	if s.status == 0 {
		s.status = http.StatusOK
	}
	return s.ResponseWriter.Write(b)
}

func (s *statusRecorder) Flush() {
	if f, ok := s.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

func (s *statusRecorder) Unwrap() http.ResponseWriter { return s.ResponseWriter }

func (s *Server) routes() {
	// Health and readiness. No authentication, no tenant data.
	s.mux.HandleFunc("GET /healthz", s.handleHealth)
	s.mux.HandleFunc("GET /readyz", s.handleReady)
	s.mux.HandleFunc("GET /opsz", s.handleOpsHealth)
	s.mux.HandleFunc("GET /api/v1/dev/mail", s.handleDevMail)

	// Identity.
	s.mux.HandleFunc("POST /api/v1/auth/request-link", s.handleRequestLink)
	s.mux.HandleFunc("POST /api/v1/auth/verify", s.handleVerify)
	s.mux.HandleFunc("POST /api/v1/auth/logout", s.withSession(s.handleLogout))
	s.mux.HandleFunc("GET /api/v1/auth/session", s.withSession(s.handleSession))
	s.mux.HandleFunc("GET /api/v1/auth/sessions", s.withSession(s.handleListSessions))
	s.mux.HandleFunc("DELETE /api/v1/auth/sessions/{id}", s.withSession(s.handleRevokeSession))

	// Intake and consent.
	s.mux.HandleFunc("POST /api/v1/enquiries", s.handleCreateEnquiry)
	s.mux.HandleFunc("POST /api/v1/integrations/relay/v1/enquiries", s.handleRelayEnquiry)
	s.mux.HandleFunc("POST /api/v1/admin/integrations/kept/reconcile", s.requireStudio(s.handleKeptReconcile, "founder"))
	s.mux.HandleFunc("GET /api/v1/enquiries", s.requireStudio(s.handleListEnquiries, "founder"))
	s.mux.HandleFunc("POST /api/v1/invitations/accept", s.handleAcceptInvitation)

	// Workspace.
	s.mux.HandleFunc("GET /api/v1/workspace/overview", s.withSession(s.handleOverview))
	s.mux.HandleFunc("POST /api/v1/workspace/visit", s.withSession(s.handleVisit))
	s.mux.HandleFunc("GET /api/v1/workspace/notifications", s.withSession(s.handleNotifications))
	s.mux.HandleFunc("POST /api/v1/workspace/notifications/{id}/read", s.withSession(s.handleReadNotification))
	s.mux.HandleFunc("GET /api/v1/workspace/notification-preferences", s.withSession(s.handlePreferencesGet))
	s.mux.HandleFunc("PUT /api/v1/workspace/notification-preferences", s.withSession(s.handlePreferencesPut))

	// Projects.
	s.mux.HandleFunc("GET /api/v1/projects", s.withSession(s.handleListProjects))
	s.mux.HandleFunc("GET /api/v1/projects/{id}", s.withSession(s.handleGetProject))

	// Messaging.
	s.mux.HandleFunc("GET /api/v1/conversations", s.withSession(s.handleListConversations))
	s.mux.HandleFunc("POST /api/v1/conversations", s.withSession(s.handleCreateConversation))
	s.mux.HandleFunc("GET /api/v1/conversations/{id}/messages", s.withSession(s.handleListMessages))
	s.mux.HandleFunc("POST /api/v1/conversations/{id}/messages", s.withSession(s.handleSendMessage))
	s.mux.HandleFunc("PUT /api/v1/conversations/{id}/draft", s.withSession(s.handlePutDraft))
	s.mux.HandleFunc("GET /api/v1/conversations/{id}/draft", s.withSession(s.handleGetDraft))
	s.mux.HandleFunc("POST /api/v1/conversations/{id}/read", s.withSession(s.handleMarkRead))
	s.mux.HandleFunc("POST /api/v1/messages/{id}/save", s.withSession(s.handleToggleSave))
	s.mux.HandleFunc("POST /api/v1/messages/{id}/reactions", s.withSession(s.handleReaction))

	// Real time.
	s.mux.HandleFunc("GET /api/v1/events", s.withSession(s.handleEvents))

	// Project delivery (studio).
	s.mux.HandleFunc("POST /api/v1/admin/projects", s.withStaff(s.handleAdminCreateProject))
	s.mux.HandleFunc("GET /api/v1/admin/projects/{id}", s.withStaff(s.handleAdminProjectDetail))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/members", s.withStaff(s.handleAdminAddMember))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/members/{userId}/revoke", s.withStaff(s.handleAdminRevokeMember))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/updates", s.withStaff(s.handleAdminPublishUpdate))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/status", s.withStaff(s.handleAdminProjectStatus))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/milestones", s.withStaff(s.handleAdminMilestone))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/milestones/{milestoneId}", s.withStaff(s.handleAdminMilestone))
	s.mux.HandleFunc("POST /api/v1/admin/jobs/{id}/requeue", s.requireStudio(s.handleAdminRequeueJob, "founder"))
	s.mux.HandleFunc("GET /api/v1/admin/clients", s.withStaff(s.handleAdminListClients))
	s.mux.HandleFunc("POST /api/v1/admin/clients", s.withStaff(s.handleAdminCreateClient))
	s.mux.HandleFunc("GET /api/v1/admin/organizations", s.withStaff(s.handleAdminOrganizations))

	// Customer project history.
	s.mux.HandleFunc("GET /api/v1/projects/{id}/updates", s.withSession(s.handleProjectUpdates))
	s.mux.HandleFunc("GET /api/v1/projects/{id}/members", s.withSession(s.handleProjectMembers))
	s.mux.HandleFunc("PUT /api/v1/workspace/enquiries/{id}/brief", s.withSession(s.handleBrief))
	s.mux.HandleFunc("POST /api/v1/admin/enquiries/{id}/assess", s.requireStudio(s.handleAssess, "founder"))
	s.mux.HandleFunc("GET /api/v1/workspace/enquiries", s.withSession(s.handleOwnEnquiries))

	// Customer knowledge.
	// Gate 3: deliverables, version reviews, decisions.
	s.mux.HandleFunc("GET /api/v1/projects/{id}/deliverables", s.withSession(s.handleListDeliverables))
	s.mux.HandleFunc("POST /api/v1/deliverables/{id}/versions/{versionId}/review", s.withSession(s.handleReviewVersion))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/deliverables", s.withStaff(s.handleAdminCreateDeliverable))
	s.mux.HandleFunc("POST /api/v1/admin/deliverables/{id}/versions", s.withStaff(s.handleAdminSubmitVersion))
	s.mux.HandleFunc("GET /api/v1/projects/{id}/decisions", s.withSession(s.handleListDecisions))
	s.mux.HandleFunc("POST /api/v1/decisions/{id}/transition", s.withSession(s.handleTransition))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/decisions", s.withStaff(s.handleAdminRecordDecision))

	// Gate 3: documents, handover, knowledge authoring, review queue.
	s.mux.HandleFunc("GET /api/v1/projects/{id}/documents", s.withSession(s.handleListDocuments))
	s.mux.HandleFunc("POST /api/v1/projects/{id}/documents", s.withSession(s.handleClientUpload(false)))
	s.mux.HandleFunc("POST /api/v1/documents/{id}/versions", s.withSession(s.handleClientUpload(true)))
	s.mux.HandleFunc("GET /api/v1/documents/{id}/versions/{versionId}/download", s.withSession(s.handleDownloadVersion))
	s.mux.HandleFunc("POST /api/v1/admin/projects/{id}/documents", s.withStaff(s.handleAdminUploadDocument(false)))
	s.mux.HandleFunc("POST /api/v1/admin/documents/{id}/versions", s.withStaff(s.handleAdminUploadDocument(true)))
	s.mux.HandleFunc("POST /api/v1/admin/documents/{id}/publication", s.withStaff(s.handleAdminPublishDocument))
	s.mux.HandleFunc("POST /api/v1/admin/documents/{id}/versions/{versionId}/rescan", s.withStaff(s.handleAdminRescanVersion))
	s.mux.HandleFunc("GET /api/v1/projects/{id}/handover", s.withSession(s.handleGetHandover))
	s.mux.HandleFunc("POST /api/v1/projects/{id}/handover/confirm", s.withSession(s.handleConfirmHandover))
	s.mux.HandleFunc("PUT /api/v1/admin/projects/{id}/handover/items", s.withStaff(s.handleAdminUpsertHandoverItem))
	s.mux.HandleFunc("POST /api/v1/admin/knowledge/articles", s.withStaff(s.handleAdminAuthorArticle))
	s.mux.HandleFunc("POST /api/v1/admin/knowledge/articles/{id}/status", s.withStaff(s.handleAdminArticleStatus))
	s.mux.HandleFunc("POST /api/v1/admin/knowledge/categories", s.withStaff(s.handleAdminCreateCategory))
	s.mux.HandleFunc("GET /api/v1/admin/reviews", s.withStaff(s.handleAdminReviewQueue))

	s.mux.HandleFunc("GET /api/v1/knowledge", s.withSession(s.handleKnowledgeIndex))
	s.mux.HandleFunc("GET /api/v1/knowledge/{slug}", s.withSession(s.handleKnowledgeArticle))

	// Operations.
	s.mux.HandleFunc("GET /api/v1/admin/overview", s.requireStudio(s.handleAdminOverview, "founder"))
	s.mux.HandleFunc("GET /api/v1/admin/deliveries", s.withStaff(s.handleAdminDeliveries))
	s.mux.HandleFunc("GET /api/v1/admin/invitations", s.withStaff(s.handlePendingInvitations))
	s.mux.HandleFunc("POST /api/v1/admin/invitations/{id}/cancel", s.withStaff(s.handlePendingInvitations))
	s.mux.HandleFunc("POST /api/v1/admin/invitations", s.withStaff(s.handleAdminCreateInvitation))

	// Provider webhook. Authenticated by signature, not by session.
	s.mux.HandleFunc("POST /api/v1/webhooks/resend", s.handleResendWebhook)
}

// ── Session middleware ────────────────────────────────────────────────

type sessionCtxKey struct{}

func SessionFrom(ctx context.Context) (identity.Session, bool) {
	s, ok := ctx.Value(sessionCtxKey{}).(identity.Session)
	return s, ok
}

// withSession requires a valid session of either kind.
func (s *Server) withSession(next func(http.ResponseWriter, *http.Request, identity.Session)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(s.cfg.SessionCookie)
		if err != nil || cookie.Value == "" {
			platform.WriteProblem(w, platform.Unauthorized("sign in to continue"))
			return
		}

		sess, err := s.identity.Authenticate(r.Context(), cookie.Value)
		if err != nil {
			platform.WriteErr(w, err)
			return
		}
		s.identity.Touch(sess.ID)

		next(w, r.WithContext(context.WithValue(r.Context(), sessionCtxKey{}, sess)), sess)
	}
}

// withStaff requires a session whose kind is staff.
func (s *Server) withStaff(next func(http.ResponseWriter, *http.Request, identity.Session)) http.HandlerFunc {
	return s.withSession(func(w http.ResponseWriter, r *http.Request, sess identity.Session) {
		if sess.Kind != "staff" {
			platform.WriteProblem(w, platform.Forbidden("staff access is required"))
			return
		}
		next(w, r, sess)
	})
}

// actor converts a session into the transaction authorization context.
func actorFor(sess identity.Session) platform.Actor {
	return platform.Actor{UserID: sess.UserID, Staff: sess.Kind == "staff"}
}

// ── Cookies ───────────────────────────────────────────────────────────

func (s *Server) setSessionCookie(w http.ResponseWriter, token string, expires time.Time) {
	http.SetCookie(w, &http.Cookie{
		Name:     s.cfg.SessionCookie,
		Value:    token,
		Path:     "/",
		Expires:  expires,
		HttpOnly: true,
		Secure:   s.cfg.AllowSecureCookie,
		SameSite: http.SameSiteLaxMode,
	})
}

func (s *Server) clearSessionCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     s.cfg.SessionCookie,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   s.cfg.AllowSecureCookie,
		SameSite: http.SameSiteLaxMode,
	})
}

// ── Health ────────────────────────────────────────────────────────────

func (s *Server) handleHealth(w http.ResponseWriter, _ *http.Request) {
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (s *Server) handleReady(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()

	if err := s.db.Ping(ctx); err != nil {
		platform.WriteJSON(w, http.StatusServiceUnavailable, map[string]any{
			"status":   "unavailable",
			"database": false,
		})
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"status":   "ok",
		"database": true,
	})
}

// resolveOrg determines which organization a request is scoped to. Staff may
// name one; a client gets the organization they actually belong to.
func (s *Server) resolveOrg(ctx context.Context, sess identity.Session, requested string) (uuid.UUID, error) {
	if sess.Kind == "staff" {
		return s.studioOrg(ctx, sess, requested, nil)
	}
	if requested != "" {
		id, err := uuid.Parse(requested)
		if err != nil {
			return uuid.Nil, platform.BadRequest("invalid_org", "unknown organization")
		}
		var ok bool
		err = s.db.Auth(ctx, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
			return tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM organization_memberships
				                WHERE organization_id = $1 AND user_id = $2 AND status = 'active')`,
				id, sess.UserID).Scan(&ok)
		})
		if err != nil || !ok {
			return uuid.Nil, platform.NotFound("organization not found")
		}
		return id, nil
	}

	// Authenticate already loaded the default membership in the session
	// transaction. An explicit ?org= is still checked above.
	return sess.OrganizationID, nil
}

// noOrg reports whether the request has no organization scope. Handlers that
// can render an empty state use this; handlers that mutate refuse.
func noOrg(w http.ResponseWriter, orgID uuid.UUID, empty any) bool {
	if orgID != uuid.Nil {
		return false
	}
	platform.WriteJSON(w, http.StatusOK, empty)
	return true
}

// refuseNoOrg turns a missing organization into a not-found response so a
// revoked member never reaches a tenant transaction with a zero id.
func refuseNoOrg(w http.ResponseWriter, orgID uuid.UUID, what string) bool {
	if orgID != uuid.Nil {
		return false
	}
	platform.WriteProblem(w, platform.NotFound(what+" not found"))
	return true
}

// Resolve only current Studio grants. A customer membership, even owner,
// never serves as authority to run a Studio operation.
func (s *Server) studioOrg(ctx context.Context, sess identity.Session, requested string, roles []string) (uuid.UUID, error) {
	var selected *uuid.UUID
	if requested != "" {
		id, err := uuid.Parse(requested)
		if err != nil {
			return uuid.Nil, platform.BadRequest("invalid_org", "unknown organization")
		}
		selected = &id
	}
	var id uuid.UUID
	err := s.db.Staff(ctx, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT o.id FROM studio_grants g JOIN organizations o ON o.id=g.organization_id
            WHERE g.user_id=$1 AND g.revoked_at IS NULL AND o.status='active'
              AND ($2::uuid IS NULL OR o.id=$2)
              AND ($3::text[] IS NULL OR g.role=ANY($3))
            ORDER BY o.name,o.id LIMIT 1`, sess.UserID, selected, roles).Scan(&id)
	})
	if err == pgx.ErrNoRows {
		return uuid.Nil, platform.NotFound("organization not found")
	}
	return id, err
}

func (s *Server) requireStudio(next func(http.ResponseWriter, *http.Request, identity.Session), roles ...string) http.HandlerFunc {
	return s.withStaff(func(w http.ResponseWriter, r *http.Request, sess identity.Session) {
		if _, err := s.studioOrg(r.Context(), sess, r.URL.Query().Get("org"), roles); err != nil {
			platform.WriteErr(w, err)
			return
		}
		next(w, r, sess)
	})
}

// Authorize the exact organization that the handler will use. A grant in
// another organization must never elevate an implicit default selection.
func (s *Server) leadOrg(ctx context.Context, sess identity.Session, requested string) (uuid.UUID, error) {
	if requested == "" {
		id, err := s.studioOrg(ctx, sess, "", nil)
		if err != nil {
			return uuid.Nil, err
		}
		requested = id.String()
	}
	return s.studioOrg(ctx, sess, requested, []string{"founder", "admin", "project_lead"})
}
