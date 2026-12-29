package api

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

func (s *Server) handleEvents(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	studio := r.URL.Query().Get("scope") == "studio"
	if studio && sess.Kind != "staff" {
		platform.WriteProblem(w, platform.Forbidden("staff access is required"))
		return
	}

	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if !studio && orgID == uuid.Nil {
		platform.WriteProblem(w, platform.Forbidden("no organization is available"))
		return
	}

	var conversationID uuid.UUID
	if raw := r.URL.Query().Get("conversation"); raw != "" {
		conversationID, err = uuid.Parse(raw)
		if err != nil {
			platform.WriteProblem(w, platform.BadRequest("invalid_conversation", "unknown conversation"))
			return
		}
		if _, err := s.messaging.GetConversation(r.Context(), actorFor(sess), orgID, conversationID); err != nil {
			platform.WriteErr(w, err)
			return
		}
	}

	if s.hub != nil && s.cfg.SSEMaxConnections > 0 && s.hub.ConnectionCount() >= s.cfg.SSEMaxConnections {
		platform.WriteProblem(w, platform.TooManyRequests("too many live connections"))
		return
	}

	flusher, ok := w.(http.Flusher)
	if !ok {
		platform.WriteProblem(w, platform.Internal("streaming is not supported"))
		return
	}

	var clientProjects, clientConversations []uuid.UUID
	if sess.Kind != "staff" && !studio {
		var scopeErr error
		clientProjects, clientConversations, scopeErr = s.liveScope(r.Context(), sess, orgID)
		if scopeErr != nil {
			platform.WriteErr(w, scopeErr)
			return
		}
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	after := int64(0)
	if last := r.Header.Get("Last-Event-ID"); last != "" {
		after, _ = strconv.ParseInt(last, 10, 64)
	} else if last := r.URL.Query().Get("after"); last != "" {
		after, _ = strconv.ParseInt(last, 10, 64)
	}
	s.replayEvents(w, r, sess, orgID, conversationID, studio, after)
	flusher.Flush()

	var events <-chan realtime.Event
	cancel := func() {}
	if s.hub != nil {
		if sess.Kind == "staff" || studio {
			events, cancel = s.hub.SubscribeWorkspace(orgID, sess.UserID, true, conversationID, studio)
		} else {
			events, cancel = s.hub.SubscribeScoped(orgID, sess.UserID, conversationID, clientProjects, clientConversations)
		}
	} else {
		events = make(chan realtime.Event)
	}
	defer cancel()

	fmt.Fprint(w, ": connected\n\n")
	flusher.Flush()

	heartbeat := time.NewTicker(25 * time.Second)
	defer heartbeat.Stop()
	reauth := time.NewTicker(60 * time.Second)
	defer reauth.Stop()

	for {
		select {
		case <-r.Context().Done():
			return
		case <-heartbeat.C:
			fmt.Fprint(w, ": ping\n\n")
			flusher.Flush()
		case <-reauth.C:
			cookie, err := r.Cookie(s.cfg.SessionCookie)
			if err != nil || cookie.Value == "" {
				return
			}
			fresh, err := s.identity.Authenticate(r.Context(), cookie.Value)
			if err != nil || fresh.UserID != sess.UserID {
				fmt.Fprint(w, "event: workspace\ndata: {\"type\":\"session.revoked\"}\n\n")
				flusher.Flush()
				return
			}
			if !studio {
				if _, err := s.resolveOrg(r.Context(), fresh, orgID.String()); err != nil {
					fmt.Fprintf(w, "event: workspace\ndata: {\"type\":\"membership.revoked\",\"org\":\"%s\"}\n\n", orgID)
					flusher.Flush()
					return
				}
			}
		case ev, open := <-events:
			if !open {
				return
			}
			writeEvent(w, ev)
			flusher.Flush()
		}
	}
}

func writeEvent(w http.ResponseWriter, ev realtime.Event) {
	payload, err := json.Marshal(ev)
	if err != nil {
		return
	}
	name := "workspace"
	if ev.Type == "message.created" {
		name = "message"
	}
	fmt.Fprintf(w, "id: %d\nevent: %s\ndata: %s\n\n", ev.Seq, name, payload)
	if name != "workspace" {
		fmt.Fprintf(w, "id: %d\nevent: workspace\ndata: %s\n\n", ev.Seq, payload)
	}
}

func (s *Server) replayEvents(w http.ResponseWriter, r *http.Request, sess identity.Session, orgID, conversationID uuid.UUID, studio bool, after int64) {
	scan := func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT seq, event_type, organization_id, coalesce(project_id, '00000000-0000-0000-0000-000000000000'),
			       coalesce(conversation_id, '00000000-0000-0000-0000-000000000000'),
			       coalesce(resource_type, ''), coalesce(resource_id, '00000000-0000-0000-0000-000000000000'),
			       audience, coalesce(audience_user_id, '00000000-0000-0000-0000-000000000000')
			  FROM workspace_events
			 WHERE seq > $1
			   AND ($2::uuid IS NULL OR organization_id = $2)
			   AND ($3::uuid IS NULL OR conversation_id IS NULL OR conversation_id = $3)
			 ORDER BY organization_id, seq
			 LIMIT 200`, after, nilUUID(orgID), nilUUID(conversationID))
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var ev realtime.Event
			if err := rows.Scan(&ev.Seq, &ev.Type, &ev.OrganizationID, &ev.ProjectID, &ev.ConversationID,
				&ev.ResourceType, &ev.ResourceID, &ev.Audience, &ev.AudienceUserID); err != nil {
				return err
			}
			if !realtime.Visible(ev, sess.UserID, sess.Kind == "staff" || studio) {
				continue
			}
			writeEvent(w, ev)
		}
		return rows.Err()
	}

	if studio {
		_ = s.db.Staff(r.Context(), actorFor(sess), scan)
		return
	}
	_ = s.db.Tenant(r.Context(), orgID, actorFor(sess), scan)
}

func nilUUID(id uuid.UUID) any {
	if id == uuid.Nil {
		return nil
	}
	return id
}

func (s *Server) handleClientUpload(isVersion bool) func(http.ResponseWriter, *http.Request, identity.Session) {
	return func(w http.ResponseWriter, r *http.Request, sess identity.Session) {
		orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
		if err != nil || orgID == uuid.Nil {
			platform.WriteProblem(w, platform.NotFound("organization not found"))
			return
		}
		if !s.allowShared(w, r, "upload:"+sess.UserID.String(), 0.2, 8) {
			return
		}
		pathID, err := uuid.Parse(r.PathValue("id"))
		if err != nil {
			platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown target"))
			return
		}

		max := s.cfg.DocumentMaxBytes
		if max <= 0 {
			max = documents.DefaultMaxBytes
		}
		r.Body = http.MaxBytesReader(w, r.Body, max+(1<<20))
		reader, err := r.MultipartReader()
		if err != nil {
			platform.WriteProblem(w, platform.BadRequest("invalid_upload", "send the file as multipart/form-data"))
			return
		}

		in := documents.UploadInput{
			OrganizationID: orgID,
			ActorID:        sess.UserID,
			ActorName:      s.displayName(r.Context(), sess.UserID),
			ActorKind:      "client",
			MaxBytes:       max,
			QuotaBytes:     s.cfg.OrgStorageQuota,
			IP:             platform.ClientIP(r),
		}
		if sess.Kind == "staff" {
			in.ActorKind = "staff"
		}
		if isVersion {
			in.DocumentID = pathID
		} else {
			in.ProjectID = pathID
		}

		var doc documents.Document
		uploaded := false
		for {
			part, err := reader.NextPart()
			if err == io.EOF {
				break
			}
			if err != nil {
				platform.WriteProblem(w, platform.BadRequest("invalid_upload", "could not read the upload"))
				return
			}
			switch part.FormName() {
			case "title":
				in.Title = formValue(part)
			case "category":
				in.Category = formValue(part)
			case "conversation":
				if id, parseErr := uuid.Parse(formValue(part)); parseErr == nil {
					in.ConversationID = id
				}
			case "file":
				in.Filename = part.FileName()
				in.ContentType = part.Header.Get("Content-Type")
				in.Body = part
				doc, err = s.documents.Upload(r.Context(), actorFor(sess), in)
				if err != nil {
					platform.WriteErr(w, err)
					return
				}
				uploaded = true
			}
			_ = part.Close()
			if uploaded {
				break
			}
		}
		if !uploaded {
			platform.WriteProblem(w, platform.BadRequest("missing_file", "attach the file as the 'file' field"))
			return
		}
		platform.WriteJSON(w, http.StatusCreated, map[string]any{"document": doc})
	}
}

func (s *Server) handlePreferencesGet(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	prefs := []map[string]any{}
	if orgID != uuid.Nil {
		_ = s.db.Actor(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
			rows, err := tx.Query(ctx, `
				SELECT event_type, email, in_app FROM notification_preferences
				 WHERE user_id = $1 AND organization_id = $2`, sess.UserID, orgID)
			if err != nil {
				return err
			}
			defer rows.Close()
			for rows.Next() {
				var eventType string
				var email, inApp bool
				if err := rows.Scan(&eventType, &email, &inApp); err != nil {
					return err
				}
				prefs = append(prefs, map[string]any{"event_type": eventType, "email": email, "in_app": inApp})
			}
			return rows.Err()
		})
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"preferences": prefs,
		"essential":   []string{"auth.sign_in", "auth.invitation", "auth.session"},
		"optional": []string{
			"message.created", "deliverable.submitted", "deliverable.reviewed",
			"document.published", "update.published", "milestone.updated", "handover.confirmed",
		},
	})
}

func (s *Server) handlePreferencesPut(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	var in struct {
		Preferences []struct {
			EventType string `json:"event_type"`
			Email     bool   `json:"email"`
			InApp     bool   `json:"in_app"`
		} `json:"preferences"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	err = s.db.Actor(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		for _, pref := range in.Preferences {
			if strings.HasPrefix(pref.EventType, "auth.") {
				continue
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO notification_preferences (user_id, organization_id, event_type, email, in_app, updated_at)
				VALUES ($1, $2, $3, $4, $5, now())
				ON CONFLICT (user_id, organization_id, event_type)
				DO UPDATE SET email = EXCLUDED.email, in_app = EXCLUDED.in_app, updated_at = now()`,
				sess.UserID, orgID, pref.EventType, pref.Email, pref.InApp); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	s.handlePreferencesGet(w, r, sess)
}

func (s *Server) handleDevMail(w http.ResponseWriter, r *http.Request) {
	if s.cfg.Environment == "production" || !s.cfg.DevInsecureMagicLink {
		platform.WriteProblem(w, platform.NotFound("not found"))
		return
	}
	email := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("email")))
	if email == "" {
		platform.WriteProblem(w, platform.BadRequest("invalid_email", "name the address"))
		return
	}
	dir := s.cfg.MailCatcherDir
	entries, err := os.ReadDir(dir)
	if err != nil {
		platform.WriteJSON(w, http.StatusOK, map[string]any{"messages": []any{}})
		return
	}
	messages := []map[string]any{}
	for i := len(entries) - 1; i >= 0 && len(messages) < 20; i-- {
		if entries[i].IsDir() {
			continue
		}
		raw, err := os.ReadFile(filepath.Join(dir, entries[i].Name()))
		if err != nil {
			continue
		}
		var mail platform.Mail
		if json.Unmarshal(raw, &mail) != nil {
			continue
		}
		if strings.ToLower(mail.To) != email {
			continue
		}
		messages = append(messages, map[string]any{
			"to": mail.To, "subject": mail.Subject, "text": mail.Text, "template": mail.Template,
		})
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"messages": messages})
}

func (s *Server) handleAdminRevokeMember(w http.ResponseWriter, r *http.Request, sess identity.Session) {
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
	userID, err := uuid.Parse(r.PathValue("userId"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown member"))
		return
	}
	if err := s.projects.RevokeMember(r.Context(), actorFor(sess), orgID, projectID, userID, sess.UserID, platform.ClientIP(r)); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if s.hub != nil {
		s.hub.DisconnectUser(orgID, userID)
	}
	platform.WriteJSON(w, http.StatusOK, map[string]string{"status": "revoked"})
}

func (s *Server) liveScope(ctx context.Context, sess identity.Session, orgID uuid.UUID) ([]uuid.UUID, []uuid.UUID, error) {
	var projects, conversations []uuid.UUID
	err := s.db.Tenant(ctx, orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT project_id FROM project_participants
			 WHERE user_id = $1 AND revoked_at IS NULL AND visibility = 'published'`, sess.UserID)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var id uuid.UUID
			if err := rows.Scan(&id); err != nil {
				return err
			}
			projects = append(projects, id)
		}
		if err := rows.Err(); err != nil {
			return err
		}
		convRows, err := tx.Query(ctx, `
			SELECT conversation_id FROM conversation_participants
			 WHERE user_id = $1 AND left_at IS NULL`, sess.UserID)
		if err != nil {
			return err
		}
		defer convRows.Close()
		for convRows.Next() {
			var id uuid.UUID
			if err := convRows.Scan(&id); err != nil {
				return err
			}
			conversations = append(conversations, id)
		}
		return convRows.Err()
	})
	return projects, conversations, err
}

func (s *Server) allowShared(w http.ResponseWriter, r *http.Request, key string, rate, burst float64) bool {
	if s.cfg.Environment == "test" {
		return true
	}
	var ok bool
	if err := s.db.Pool().QueryRow(r.Context(), `SELECT public.bp_rate_limit_allow($1, $2, $3)`, key, rate, burst).Scan(&ok); err != nil {
		platform.WriteProblem(w, platform.Internal("rate limit unavailable"))
		return false
	}
	if !ok {
		platform.WriteProblem(w, platform.TooManyRequests("too many requests"))
		return false
	}
	return true
}

func (s *Server) handleOpsHealth(w http.ResponseWriter, r *http.Request) {
	if s.cfg.Environment == "production" {
		cookie, err := r.Cookie(s.cfg.SessionCookie)
		if err != nil || cookie.Value == "" {
			platform.WriteProblem(w, platform.Unauthorized("sign in required"))
			return
		}
		sess, err := s.identity.Authenticate(r.Context(), cookie.Value)
		if err != nil || sess.Kind != "staff" {
			platform.WriteProblem(w, platform.Forbidden("staff access is required"))
			return
		}
	}
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()

	dbOK := s.db.Ping(ctx) == nil
	var workerSeen *time.Time
	var queueReady, queueDead, outboxPending int
	_ = s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		_ = tx.QueryRow(ctx, `SELECT max(seen_at) FROM worker_heartbeats`).Scan(&workerSeen)
		_ = tx.QueryRow(ctx, `SELECT count(*) FILTER (WHERE state IN ('ready','retry_wait')), count(*) FILTER (WHERE state = 'dead') FROM platform_jobs`).Scan(&queueReady, &queueDead)
		_ = tx.QueryRow(ctx, `SELECT count(*) FROM outbox_events WHERE relayed_at IS NULL`).Scan(&outboxPending)
		return nil
	})

	status := http.StatusOK
	state := "ok"
	if !dbOK {
		status = http.StatusServiceUnavailable
		state = "unavailable"
	}
	connections := 0
	if s.hub != nil {
		connections = s.hub.ConnectionCount()
	}
	pool := s.db.PoolStat()
	keptState := "disabled"
	if s.cfg.KeptEnabled() {
		keptState = "configured"
	}
	relayState := "disabled"
	if s.cfg.RelayEnabled() {
		relayState = "configured"
	}
	platform.WriteJSON(w, status, map[string]any{
		"status":             state,
		"database":           dbOK,
		"worker_seen_at":     workerSeen,
		"queue_ready":        queueReady,
		"queue_dead":         queueDead,
		"outbox_pending":     outboxPending,
		"sse_connections":    connections,
		"pool_acquired":      pool.AcquiredConns,
		"pool_idle":          pool.IdleConns,
		"pool_total":         pool.TotalConns,
		"pool_max":           pool.MaxConns,
		"pool_empty_acquire": pool.EmptyAcquire,
		"pool_acquire_count": pool.AcquireCount,
		"pool_acquire_ms":    pool.AcquireDuration.Milliseconds(),
		"kept":               keptState,
		"relay":              relayState,
	})
}
