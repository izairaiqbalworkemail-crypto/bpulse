package api

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/handover"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/knowledge"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// ── Documents ─────────────────────────────────────────────────────────

// handleListDocuments returns a project's documents. Row-level security
// hides private documents and unscanned versions from clients.
func (s *Server) handleListDocuments(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if noOrg(w, orgID, map[string]any{"documents": []any{}}) {
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}
	list, err := s.documents.List(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"documents": list})
}

// handleAdminUploadDocument accepts one multipart file: a new document when
// the path names a project, a new version when it names a document.
func (s *Server) handleAdminUploadDocument(isVersion bool) func(http.ResponseWriter, *http.Request, identity.Session) {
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

		// Bound the whole request before parsing anything.
		r.Body = http.MaxBytesReader(w, r.Body, documents.DefaultMaxBytes+(1<<20))
		reader, err := r.MultipartReader()
		if err != nil {
			platform.WriteProblem(w, platform.BadRequest("invalid_upload", "send the file as multipart/form-data"))
			return
		}

		in := documents.UploadInput{
			OrganizationID: orgID,
			ActorID:        sess.UserID,
			ActorName:      s.displayName(r.Context(), sess.UserID),
			IP:             platform.ClientIP(r),
		}
		if isVersion {
			in.DocumentID = pathID
		} else {
			in.ProjectID = pathID
		}

		// Fields may precede the file part; the file is processed streaming.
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

func formValue(part interface{ Read([]byte) (int, error) }) string {
	raw, _ := io.ReadAll(io.LimitReader(part, 4096))
	return string(raw)
}

// handleAdminPublishDocument publishes or withdraws a document.
func (s *Server) handleAdminPublishDocument(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	documentID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown document"))
		return
	}
	var in struct {
		Publish bool `json:"publish"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	doc, err := s.documents.SetPublication(r.Context(), actorFor(sess), orgID, documentID,
		in.Publish, sess.UserID, s.displayName(r.Context(), sess.UserID), platform.ClientIP(r))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"document": doc})
}

// handleAdminRescanVersion re-queues a non-clean version for scanning.
func (s *Server) handleAdminRescanVersion(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	versionID, err := uuid.Parse(r.PathValue("versionId"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown version"))
		return
	}
	if err := s.documents.Rescan(r.Context(), actorFor(sess), orgID, versionID, sess.UserID, platform.ClientIP(r)); err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusAccepted, map[string]string{"status": "queued"})
}

// handleDownloadVersion streams one clean, authorized file. Never cached,
// never a public URL.
func (s *Server) handleDownloadVersion(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("document not found"))
		return
	}
	documentID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown document"))
		return
	}
	versionID, err := uuid.Parse(r.PathValue("versionId"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown version"))
		return
	}

	body, v, err := s.documents.Open(r.Context(), actorFor(sess), orgID, documentID, versionID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	defer body.Close()

	w.Header().Set("Content-Type", safeContentType(v.ContentType))
	w.Header().Set("Content-Length", strconv.FormatInt(v.ByteSize, 10))
	mode := r.URL.Query().Get("disposition")
	if safeContentType(v.ContentType) == "application/octet-stream" {
		mode = "attachment"
	}
	w.Header().Set("Content-Disposition", contentDisposition(mode, v.Filename))
	w.Header().Set("Content-Security-Policy", "default-src 'none'; sandbox")
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	_, _ = io.Copy(w, body)
}

// safeContentType allows types that render harmlessly inline and demotes
// everything else to a download-only octet stream.
func safeContentType(ct string) string {
	switch ct {
	case "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml",
		"application/pdf", "text/plain", "text/csv":
		if ct == "image/svg+xml" {
			// SVG can script; it is always an attachment.
			return "application/octet-stream"
		}
		return ct
	default:
		return "application/octet-stream"
	}
}

func contentDisposition(mode, filename string) string {
	kind := "attachment"
	if mode == "inline" {
		kind = "inline"
	}
	return fmt.Sprintf(`%s; filename="%s"`, kind, sanitizeHeaderValue(filename))
}

func sanitizeHeaderValue(s string) string {
	out := make([]rune, 0, len(s))
	for _, r := range s {
		if r == '"' || r == '\\' || r < 0x20 || r > 0x7e {
			continue
		}
		out = append(out, r)
	}
	return string(out)
}

// ── Handover ─────────────────────────────────────────────────────────

func (s *Server) handleGetHandover(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if noOrg(w, orgID, map[string]any{"items": []any{}, "done": 0, "applicable": 0}) {
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}
	state, err := s.handover.Get(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, state)
}

func (s *Server) handleAdminUpsertHandoverItem(w http.ResponseWriter, r *http.Request, sess identity.Session) {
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
		ItemID    *uuid.UUID `json:"item_id"`
		Area      string     `json:"area"`
		Title     string     `json:"title"`
		Detail    string     `json:"detail"`
		Status    string     `json:"status"`
		OwnerName string     `json:"owner_name"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	input := handover.ItemInput{
		OrganizationID: orgID,
		ProjectID:      projectID,
		Area:           in.Area,
		Title:          in.Title,
		Detail:         in.Detail,
		Status:         in.Status,
		OwnerName:      in.OwnerName,
		ActorID:        sess.UserID,
		IP:             platform.ClientIP(r),
	}
	if in.ItemID != nil {
		input.ItemID = *in.ItemID
	}
	item, err := s.handover.UpsertItem(r.Context(), actorFor(sess), input)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"item": item})
}

func (s *Server) handleConfirmHandover(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("project not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}
	var in struct {
		Note string `json:"note"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	confirmation, err := s.handover.Confirm(r.Context(), actorFor(sess), orgID, projectID,
		in.Note, sess.UserID, s.displayName(r.Context(), sess.UserID), platform.ClientIP(r))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"confirmation": confirmation})
}

// ── Knowledge authoring ──────────────────────────────────────────────

func (s *Server) handleAdminAuthorArticle(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	var in struct {
		knowledge.GuideContext
		ArticleID  *uuid.UUID `json:"article_id"`
		CategoryID *uuid.UUID `json:"category_id"`
		ProjectID  *uuid.UUID `json:"project_id"`
		Slug       string     `json:"slug"`
		Title      string     `json:"title"`
		Summary    string     `json:"summary"`
		Body       string     `json:"body"`
		Publish    bool       `json:"publish"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	input := knowledge.AuthorInput{
		GuideContext:   in.GuideContext,
		OrganizationID: orgID,
		ProjectID:      in.ProjectID,
		Slug:           in.Slug,
		Title:          in.Title,
		Summary:        in.Summary,
		Body:           in.Body,
		AuthorName:     s.displayName(r.Context(), sess.UserID),
		Publish:        in.Publish,
		ActorID:        sess.UserID,
		IP:             platform.ClientIP(r),
	}
	if in.ArticleID != nil {
		input.ArticleID = *in.ArticleID
	}
	if in.CategoryID != nil {
		input.CategoryID = *in.CategoryID
	}
	article, err := s.knowledge.Author(r.Context(), actorFor(sess), input)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"article": article})
}

func (s *Server) handleAdminArticleStatus(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	articleID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown article"))
		return
	}
	var in struct {
		Publish bool `json:"publish"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	article, err := s.knowledge.SetStatus(r.Context(), actorFor(sess), orgID, articleID, in.Publish, sess.UserID, platform.ClientIP(r))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"article": article})
}

func (s *Server) handleAdminCreateCategory(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	var in struct {
		Slug        string `json:"slug"`
		Title       string `json:"title"`
		Description string `json:"description"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	category, err := s.knowledge.CreateCategory(r.Context(), actorFor(sess), orgID,
		in.Slug, in.Title, in.Description, sess.UserID, platform.ClientIP(r))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, map[string]any{"category": category})
}

// ── Studio review queue ──────────────────────────────────────────────

// ReviewRow is one deliverable version in the cross-project queue.
type ReviewRow struct {
	DeliverableID    uuid.UUID `json:"deliverable_id"`
	VersionID        uuid.UUID `json:"version_id"`
	ProjectID        uuid.UUID `json:"project_id"`
	ProjectName      string    `json:"project_name"`
	ProjectReference string    `json:"project_reference"`
	Title            string    `json:"title"`
	Number           int       `json:"number"`
	Status           string    `json:"status"`
	SubmittedAt      time.Time `json:"submitted_at"`
	SubmittedByName  string    `json:"submitted_by_name"`
	LastReviewNote   string    `json:"last_review_note"`
	LastReviewActor  string    `json:"last_review_actor"`
}

// handleAdminReviewQueue returns the current version of every deliverable
// in the organization, so the studio sees everything awaiting someone.
func (s *Server) handleAdminReviewQueue(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}

	rows := []ReviewRow{}
	err = s.db.Tenant(r.Context(), orgID, actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		res, err := tx.Query(ctx, `
			SELECT d.id, v.id, p.id, p.name, p.reference, d.title, v.number, v.status,
			       v.submitted_at, v.submitted_by_name,
			       coalesce(r.note, ''), coalesce(r.actor_name, '')
			  FROM deliverables d
			  JOIN LATERAL (
			        SELECT * FROM deliverable_versions v
			         WHERE v.deliverable_id = d.id
			         ORDER BY v.number DESC LIMIT 1) v ON true
			  JOIN projects p ON p.id = d.project_id
			  LEFT JOIN LATERAL (
			        SELECT note, actor_name FROM deliverable_reviews r
			         WHERE r.version_id = v.id
			         ORDER BY r.created_at DESC LIMIT 1) r ON true
			 WHERE d.organization_id = $1
			 ORDER BY v.submitted_at DESC`, orgID)
		if err != nil {
			return err
		}
		defer res.Close()
		for res.Next() {
			var row ReviewRow
			if err := res.Scan(&row.DeliverableID, &row.VersionID, &row.ProjectID,
				&row.ProjectName, &row.ProjectReference, &row.Title, &row.Number,
				&row.Status, &row.SubmittedAt, &row.SubmittedByName,
				&row.LastReviewNote, &row.LastReviewActor); err != nil {
				return err
			}
			rows = append(rows, row)
		}
		return res.Err()
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"reviews": rows})
}
