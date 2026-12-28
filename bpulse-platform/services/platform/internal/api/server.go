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

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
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
		mux:       http.NewServeMux(),
	}
	s.routes()
	return s
}

func (s *Server) Handler() http.Handler {
	var h http.Handler = s.mux
	h = platform.RequireSameOrigin(h)
	h = platform.SecurityHeaders(h)
	h = platform.Recoverer(h)
	h = s.logRequests(h)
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

		s.log.Info("request",
			"method", r.Method,
			"path", r.URL.Path,
			"status", sw.status,
			"ms", time.Since(start).Milliseconds(),
			"request_id", platform.RequestIDFrom(r.Context()),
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

func (s *Server) routes() {
	// Health and readiness. No authentication, no tenant data.
	s.mux.HandleFunc("GET /healthz", s.handleHealth)
	s.mux.HandleFunc("GET /readyz", s.handleReady)

	// Identity.
	s.mux.HandleFunc("POST /api/v1/auth/request-link", s.handleRequestLink)
	s.mux.HandleFunc("POST /api/v1/auth/verify", s.handleVerify)
	s.mux.HandleFunc("POST /api/v1/auth/logout", s.withSession(s.handleLogout))
	s.mux.HandleFunc("GET /api/v1/auth/session", s.withSession(s.handleSession))
	s.mux.HandleFunc("GET /api/v1/auth/sessions", s.withSession(s.handleListSessions))
	s.mux.HandleFunc("DELETE /api/v1/auth/sessions/{id}", s.withSession(s.handleRevokeSession))

	// Intake and consent.
	s.mux.HandleFunc("POST /api/v1/enquiries", s.handleCreateEnquiry)
	s.mux.HandleFunc("GET /api/v1/enquiries", s.withStaff(s.handleListEnquiries))
	s.mux.HandleFunc("POST /api/v1/invitations/accept", s.handleAcceptInvitation)

	// Workspace.
	s.mux.HandleFunc("GET /api/v1/workspace/overview", s.withSession(s.handleOverview))
	s.mux.HandleFunc("GET /api/v1/workspace/notifications", s.withSession(s.handleNotifications))
	s.mux.HandleFunc("POST /api/v1/workspace/notifications/{id}/read", s.withSession(s.handleReadNotification))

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

	// Operations.
	s.mux.HandleFunc("GET /api/v1/admin/overview", s.withStaff(s.handleAdminOverview))
	s.mux.HandleFunc("GET /api/v1/admin/deliveries", s.withStaff(s.handleAdminDeliveries))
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
	if requested != "" {
		id, err := uuid.Parse(requested)
		if err != nil {
			return uuid.Nil, platform.BadRequest("invalid_org", "unknown organization")
		}
		var ok bool
		err = s.db.Auth(ctx, platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
			if sess.Kind == "staff" {
				return tx.QueryRow(ctx, `SELECT true FROM organizations WHERE id = $1`, id).Scan(&ok)
			}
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

	var orgID uuid.UUID
	err := s.db.Auth(ctx, platform.Actor{UserID: sess.UserID}, func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `
			SELECT organization_id FROM organization_memberships
			 WHERE user_id = $1 AND status = 'active'
			 ORDER BY created_at
			 LIMIT 1`, sess.UserID).Scan(&orgID)
	})
	if err != nil {
		// A verified customer with no organization yet is a real lifecycle
		// state, not an error. Callers render the pre-activation workspace.
		return uuid.Nil, nil
	}
	return orgID, nil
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
