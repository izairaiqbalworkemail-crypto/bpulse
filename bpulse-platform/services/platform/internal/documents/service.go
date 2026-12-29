// Package documents owns private project files: versioned uploads, the
// malware-scan gate, explicit publication, and authorized download.
//
// The gate, stated once: bytes leave storage only through Download, and
// Download refuses any version whose scan verdict is not 'clean' — whoever
// asks. A pending, failed or infected scan keeps the file quarantined.
package documents

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notify"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

var ErrNotFound = platform.NotFound("document not found")

// Version is one uploaded file.
type Version struct {
	ID             uuid.UUID  `json:"id"`
	Number         int        `json:"number"`
	Filename       string     `json:"filename"`
	ContentType    string     `json:"content_type"`
	ByteSize       int64      `json:"byte_size"`
	ScanStatus     string     `json:"scan_status"`
	ScanDetail     string     `json:"scan_detail"`
	ScannedAt      *time.Time `json:"scanned_at"`
	UploadedByName string     `json:"uploaded_by_name"`
	UploadedAt     time.Time  `json:"uploaded_at"`
}

// Document is a titled, categorised file with version history.
type Document struct {
	ID        uuid.UUID `json:"id"`
	ProjectID uuid.UUID `json:"project_id"`
	Title     string    `json:"title"`
	Category  string    `json:"category"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	Versions  []Version `json:"versions"`
}

type Service struct {
	db    *platform.DB
	store storage.Store
	now   func() time.Time
}

func NewService(db *platform.DB, store storage.Store) *Service {
	return &Service{db: db, store: store, now: time.Now}
}

// UploadInput is one incoming file.
type UploadInput struct {
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID // create: required
	DocumentID     uuid.UUID // new version of an existing document
	Title          string
	Category       string
	Filename       string
	ContentType    string
	Body           io.Reader
	MaxBytes       int64
	ActorID        uuid.UUID
	ActorName      string
	ActorKind      string
	ConversationID uuid.UUID
	QuotaBytes     int64
	IP             string
}

const DefaultMaxBytes = 50 << 20 // 50 MiB

// Upload stores the bytes, writes the document (or its next version) and
// enqueues the scan, all such that a failed transaction leaves no orphaned
// reachable object: the row commit and the scan job are atomic, and the
// stored object is deleted if the transaction fails.
func (s *Service) Upload(ctx context.Context, actor platform.Actor, in UploadInput) (Document, error) {
	var out Document

	filename := sanitizeFilename(in.Filename)
	if filename == "" {
		return out, platform.BadRequest("invalid_filename", "the file needs a name")
	}
	category := in.Category
	if category == "" {
		category = "other"
	}
	switch category {
	case "contract", "design", "report", "evidence", "handover", "other":
	default:
		return out, platform.BadRequest("invalid_category", "unknown document category")
	}
	max := in.MaxBytes
	if max <= 0 {
		max = DefaultMaxBytes
	}

	key, err := storage.NewKey(in.OrganizationID.String())
	if err != nil {
		return out, err
	}

	// Store first. The object is unreachable until a row names it, and the
	// row only commits with the scan job beside it.
	limited := &limitedReader{r: in.Body, n: max}
	size, checksum, err := s.store.Put(ctx, key, limited)
	if err != nil {
		return out, err
	}
	if limited.exceeded {
		_ = s.store.Delete(ctx, key)
		return out, platform.BadRequest("too_large", fmt.Sprintf("keep files under %d MiB", max>>20))
	}
	if size == 0 {
		_ = s.store.Delete(ctx, key)
		return out, platform.BadRequest("empty_file", "the file is empty")
	}
	if !allowedUploadType(in.ContentType, filename) {
		_ = s.store.Delete(ctx, key)
		return out, platform.BadRequest("invalid_type", "that file type is not accepted")
	}
	_, _ = s.db.Pool().Exec(ctx, `
		INSERT INTO storage_upload_intents (storage_key, organization_id)
		VALUES ($1, $2) ON CONFLICT DO NOTHING`, key, in.OrganizationID)

	uploadKind := "client"
	auditKind := "user"
	if actor.Staff || in.ActorKind == "staff" {
		uploadKind = "staff"
		auditKind = "staff"
	}

	err = s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if in.QuotaBytes > 0 {
			var used int64
			if err := tx.QueryRow(ctx, `SELECT public.bp_org_storage_used($1)`, in.OrganizationID).Scan(&used); err != nil {
				return err
			}
			if used+size > in.QuotaBytes {
				return platform.Conflict("quota_exceeded", "this organization has reached its storage quota")
			}
		}
		docID := in.DocumentID
		if docID == uuid.Nil {
			title := strings.TrimSpace(in.Title)
			if title == "" {
				title = filename
			}
			var exists bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2)`,
				in.ProjectID, in.OrganizationID).Scan(&exists); err != nil {
				return err
			}
			if !exists {
				return platform.NotFound("project not found")
			}
			if err := tx.QueryRow(ctx, `
				INSERT INTO documents (project_id, organization_id, title, category, created_by, uploaded_by_kind, conversation_id)
				VALUES ($1, $2, $3, $4, $5, $6, $7)
				RETURNING id, project_id, title, category, status, created_at`,
				in.ProjectID, in.OrganizationID, title, category, in.ActorID, uploadKind, nilUUID(in.ConversationID)).
				Scan(&out.ID, &out.ProjectID, &out.Title, &out.Category, &out.Status, &out.CreatedAt); err != nil {
				return err
			}
			docID = out.ID
		} else {
			// Lock the document so two uploads cannot race the version number.
			if err := tx.QueryRow(ctx, `
				SELECT id, project_id, title, category, status, created_at
				  FROM documents WHERE id = $1 AND organization_id = $2 FOR UPDATE`,
				docID, in.OrganizationID).
				Scan(&out.ID, &out.ProjectID, &out.Title, &out.Category, &out.Status, &out.CreatedAt); err != nil {
				if err == pgx.ErrNoRows {
					return ErrNotFound
				}
				return err
			}
		}

		var number int
		if err := tx.QueryRow(ctx, `
			SELECT coalesce(max(number), 0) + 1 FROM document_versions WHERE document_id = $1`,
			docID).Scan(&number); err != nil {
			return err
		}

		var v Version
		if err := tx.QueryRow(ctx, `
			INSERT INTO document_versions
				(document_id, organization_id, number, filename, content_type, byte_size,
				 storage_key, checksum_sha256, uploaded_by, uploaded_by_name)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
			RETURNING id, number, filename, content_type, byte_size, scan_status,
			          scan_detail, scanned_at, uploaded_by_name, uploaded_at`,
			docID, in.OrganizationID, number, filename, in.ContentType, size,
			key, checksum, in.ActorID, in.ActorName).
			Scan(&v.ID, &v.Number, &v.Filename, &v.ContentType, &v.ByteSize,
				&v.ScanStatus, &v.ScanDetail, &v.ScannedAt, &v.UploadedByName, &v.UploadedAt); err != nil {
			return err
		}
		out.Versions = []Version{v}

		// The scan job commits with the version: no window where a file
		// exists that nothing will ever scan.
		if _, err := tx.Exec(ctx, `SELECT public.bp_enqueue_scan($1)`, v.ID); err != nil {
			return err
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "document.uploaded", OrganizationID: in.OrganizationID,
			ProjectID: out.ProjectID, ConversationID: in.ConversationID,
			ResourceType: "document", ResourceID: docID,
			Audience: "staff",
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      auditKind,
			Action:         "document.version_uploaded",
			ResourceType:   "document",
			ResourceID:     &docID,
			Metadata:       map[string]any{"version": number, "filename": filename, "bytes": size},
			IP:             in.IP,
		})
	})
	if err != nil {
		_ = s.store.Delete(ctx, key)
		_, _ = s.db.Pool().Exec(ctx, `DELETE FROM storage_upload_intents WHERE storage_key = $1`, key)
		return out, err
	}
	_, _ = s.db.Pool().Exec(ctx, `DELETE FROM storage_upload_intents WHERE storage_key = $1`, key)
	return out, nil
}

// List returns a project's documents with versions. Row-level security
// hides private documents and unclean versions from clients.
func (s *Service) List(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) ([]Document, error) {
	out := []Document{}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, project_id, title, category, status, created_at
			  FROM documents
			 WHERE project_id = $1
			 ORDER BY created_at DESC`, projectID)
		if err != nil {
			return err
		}
		defer rows.Close()

		index := map[uuid.UUID]int{}
		for rows.Next() {
			var d Document
			if err := rows.Scan(&d.ID, &d.ProjectID, &d.Title, &d.Category, &d.Status, &d.CreatedAt); err != nil {
				return err
			}
			d.Versions = []Version{}
			index[d.ID] = len(out)
			out = append(out, d)
		}
		if err := rows.Err(); err != nil {
			return err
		}
		if len(out) == 0 {
			return nil
		}

		versions, err := tx.Query(ctx, `
			SELECT v.document_id, v.id, v.number, v.filename, v.content_type, v.byte_size,
			       v.scan_status, v.scan_detail, v.scanned_at, v.uploaded_by_name, v.uploaded_at
			  FROM document_versions v
			  JOIN documents d ON d.id = v.document_id
			 WHERE d.project_id = $1
			 ORDER BY v.number DESC`, projectID)
		if err != nil {
			return err
		}
		defer versions.Close()

		for versions.Next() {
			var owner uuid.UUID
			var v Version
			if err := versions.Scan(&owner, &v.ID, &v.Number, &v.Filename, &v.ContentType,
				&v.ByteSize, &v.ScanStatus, &v.ScanDetail, &v.ScannedAt,
				&v.UploadedByName, &v.UploadedAt); err != nil {
				return err
			}
			if i, ok := index[owner]; ok {
				out[i].Versions = append(out[i].Versions, v)
			}
		}
		return versions.Err()
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}

// SetPublication publishes or withdraws a document. Publication notifies
// client participants through the outbox; withdrawal is silent and
// immediate — access ends at the next request.
func (s *Service) SetPublication(ctx context.Context, actor platform.Actor, orgID, documentID uuid.UUID, publish bool, actorID uuid.UUID, actorName, ip string) (Document, error) {
	status := "private"
	action := "document.withdrawn"
	if publish {
		status = "published"
		action = "document.published"
	}

	var projectID uuid.UUID
	var title string

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		err := tx.QueryRow(ctx, `
			UPDATE documents SET status = $2, updated_at = now()
			 WHERE id = $1 AND organization_id = $3
			RETURNING project_id, title`, documentID, status, orgID).Scan(&projectID, &title)
		if err != nil {
			if err == pgx.ErrNoRows {
				return ErrNotFound
			}
			return err
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: action, OrganizationID: orgID,
			ProjectID: projectID, ResourceType: "document", ResourceID: documentID,
		}); err != nil {
			return err
		}

		if publish {
			// A publication with no clean version is a mistake worth refusing:
			// the client would see a title with nothing to open.
			var clean bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM document_versions
				                WHERE document_id = $1 AND scan_status = 'clean')`,
				documentID).Scan(&clean); err != nil {
				return err
			}
			if !clean {
				return platform.Conflict("not_scanned", "no version has passed scanning yet")
			}

			if err := notify.Participants(ctx, tx, notify.Event{
				OrganizationID: orgID,
				ProjectID:      projectID,
				ActorID:        actorID,
				Kind:           "system",
				Title:          "A document was published: " + title,
				Body:           actorName + " published a document to your workspace.",
				Href:           "/projects/" + projectID.String() + "?document=" + documentID.String(),
				ResourceType:   "document",
				ResourceID:     documentID,
				EventType:      "document.published",
			}); err != nil {
				return err
			}
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         action,
			ResourceType:   "document",
			ResourceID:     &documentID,
			IP:             ip,
		})
	})
	if err != nil {
		return Document{}, err
	}

	list, err := s.List(ctx, actor, orgID, projectID)
	if err != nil {
		return Document{}, err
	}
	for _, d := range list {
		if d.ID == documentID {
			return d, nil
		}
	}
	return Document{}, ErrNotFound
}

// Open authorizes a download and returns the bytes with their metadata.
// The verdict gate lives here: no clean scan, no bytes, for anyone.
func (s *Service) Open(ctx context.Context, actor platform.Actor, orgID, documentID, versionID uuid.UUID) (io.ReadCloser, Version, error) {
	var v Version
	var key, checksum string

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		// Row-level security applies the participant and publication rules;
		// scanning this row out at all proves the caller may see it.
		err := tx.QueryRow(ctx, `
			SELECT v.id, v.number, v.filename, v.content_type, v.byte_size,
			       v.scan_status, v.scan_detail, v.scanned_at, v.uploaded_by_name,
			       v.uploaded_at, v.storage_key, v.checksum_sha256
			  FROM document_versions v
			 WHERE v.id = $1 AND v.document_id = $2`, versionID, documentID).
			Scan(&v.ID, &v.Number, &v.Filename, &v.ContentType, &v.ByteSize,
				&v.ScanStatus, &v.ScanDetail, &v.ScannedAt, &v.UploadedByName,
				&v.UploadedAt, &key, &checksum)
		if err != nil {
			if err == pgx.ErrNoRows {
				return ErrNotFound
			}
			return err
		}
		return nil
	})
	if err != nil {
		return nil, v, err
	}

	if v.ScanStatus != "clean" {
		return nil, v, platform.Conflict("not_clean", "this file has not passed scanning")
	}

	r, err := s.store.Open(ctx, key)
	if err != nil {
		return nil, v, fmt.Errorf("open stored object: %w", err)
	}
	if v.ByteSize < 0 || v.ByteSize > DefaultMaxBytes {
		_ = r.Close()
		return nil, v, platform.Conflict("invalid_size", "file exceeds the allowed size")
	}
	raw, err := io.ReadAll(io.LimitReader(r, v.ByteSize+1))
	_ = r.Close()
	if err != nil {
		return nil, v, fmt.Errorf("read stored object: %w", err)
	}
	sum := sha256.Sum256(raw)
	if int64(len(raw)) != v.ByteSize || checksum == "" || hex.EncodeToString(sum[:]) != checksum {
		return nil, v, platform.Conflict("digest_mismatch", "the stored file no longer matches its recorded digest")
	}
	return io.NopCloser(bytes.NewReader(raw)), v, nil
}

// Rescan re-queues scanning for a version whose verdict is not clean. A
// clean verdict is final; everything else may be retried after a signature
// update or an outage.
func (s *Service) Rescan(ctx context.Context, actor platform.Actor, orgID, versionID uuid.UUID, actorID uuid.UUID, ip string) error {
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var status string
		var docID uuid.UUID
		err := tx.QueryRow(ctx, `
			SELECT scan_status, document_id FROM document_versions
			 WHERE id = $1 AND organization_id = $2 FOR UPDATE`, versionID, orgID).
			Scan(&status, &docID)
		if err != nil {
			if err == pgx.ErrNoRows {
				return platform.NotFound("version not found")
			}
			return err
		}
		if status == "clean" {
			return nil // nothing to do; idempotent
		}

		if _, err := tx.Exec(ctx, `
			UPDATE document_versions SET scan_status = 'pending', scan_detail = '' WHERE id = $1`,
			versionID); err != nil {
			return err
		}

		payload, err := json.Marshal(map[string]string{"version_id": versionID.String()})
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO platform_jobs (kind, payload) VALUES ('document.scan', $1::jsonb)`, string(payload)); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "document.rescan_requested",
			ResourceType:   "document",
			ResourceID:     &docID,
			Metadata:       map[string]any{"version_id": versionID.String()},
			IP:             ip,
		})
	})
}

// HandleScan is the worker job: fetch, scan, record the verdict.
func (s *Service) HandleScan(scanner storage.Scanner) func(ctx context.Context, payload []byte) error {
	return func(ctx context.Context, payload []byte) error {
		var in struct {
			VersionID string `json:"version_id"`
		}
		if err := json.Unmarshal(payload, &in); err != nil {
			return fmt.Errorf("decode scan payload: %w", err)
		}
		versionID, err := uuid.Parse(in.VersionID)
		if err != nil {
			return fmt.Errorf("scan payload version id: %w", err)
		}

		var key, checksum string
		err = s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
			return tx.QueryRow(ctx, `
				SELECT storage_key, checksum_sha256 FROM document_versions
				 WHERE id = $1 AND scan_status IN ('pending','failed')`,
				versionID).Scan(&key, &checksum)
		})
		if err != nil {
			if err == pgx.ErrNoRows {
				return nil // already decided; a retried job is a no-op
			}
			return err
		}

		r, err := s.store.Open(ctx, key)
		if err != nil {
			_ = s.recordVerdict(ctx, versionID, "failed", "object unavailable")
			return fmt.Errorf("scan object unavailable")
		}
		raw, readErr := io.ReadAll(io.LimitReader(r, DefaultMaxBytes+1))
		_ = r.Close()
		if readErr != nil {
			_ = s.recordVerdict(ctx, versionID, "failed", "object unreadable")
			return fmt.Errorf("scan object unreadable")
		}
		sum := sha256.Sum256(raw)
		if len(raw) > DefaultMaxBytes || checksum == "" || hex.EncodeToString(sum[:]) != checksum {
			return s.recordVerdict(ctx, versionID, "failed", "stored digest does not match the uploaded version")
		}
		verdict, scanErr := scanner.Scan(ctx, bytes.NewReader(raw))
		if scanErr != nil {
			// The scanner itself failed: record and let the job retry.
			_ = s.recordVerdict(ctx, versionID, "failed", "scanner unavailable")
			return fmt.Errorf("scanner unavailable")
		}

		status := "clean"
		if !verdict.Clean {
			status = "infected"
		}
		return s.recordVerdict(ctx, versionID, status, verdict.Detail)
	}
}

func (s *Service) recordVerdict(ctx context.Context, versionID uuid.UUID, status, detail string) error {
	return s.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `UPDATE document_versions SET scan_status=$2,scan_detail=$3,scanned_at=now()
    WHERE id=$1 AND scan_status IN ('pending','failed')`, versionID, status, detail)
		if err != nil || tag.RowsAffected() == 0 {
			return err
		}
		var orgID, docID, projectID uuid.UUID
		var uploadedBy *uuid.UUID
		var conversationID *uuid.UUID
		if err := tx.QueryRow(ctx, `
			SELECT v.organization_id, v.document_id, v.uploaded_by, d.project_id, d.conversation_id
			  FROM document_versions v
			  JOIN documents d ON d.id = v.document_id
			 WHERE v.id = $1`,
			versionID).Scan(&orgID, &docID, &uploadedBy, &projectID, &conversationID); err != nil {
			return err
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "document.scanned", OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "document", ResourceID: docID, Audience: "staff",
		}); err != nil {
			return err
		}
		hint := realtime.Event{
			Type: "document.scanned", OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "document", ResourceID: docID,
		}
		if conversationID != nil && *conversationID != uuid.Nil {
			hint.ConversationID = *conversationID
		} else if uploadedBy != nil {
			hint.Audience = "user"
			hint.AudienceUserID = *uploadedBy
		} else {
			hint.Audience = "staff"
		}
		if err := realtime.Emit(ctx, tx, hint); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorKind:      "system",
			Action:         "document.scan_" + status,
			ResourceType:   "document",
			ResourceID:     &docID,
			Metadata:       map[string]any{"version_id": versionID.String(), "detail": detail},
		})
	})
}

func nilUUID(id uuid.UUID) any {
	if id == uuid.Nil {
		return nil
	}
	return id
}

func allowedUploadType(contentType, filename string) bool {
	ct := strings.ToLower(strings.TrimSpace(strings.Split(contentType, ";")[0]))
	switch ct {
	case "", "application/octet-stream",
		"application/pdf", "text/plain", "text/csv", "text/markdown",
		"image/png", "image/jpeg", "image/gif", "image/webp",
		"application/zip", "application/json",
		"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		"application/msword", "application/vnd.ms-excel":
	default:
		return false
	}
	lower := strings.ToLower(filename)
	for _, bad := range []string{".exe", ".bat", ".cmd", ".com", ".scr", ".js", ".msi", ".dll", ".sh"} {
		if strings.HasSuffix(lower, bad) {
			return false
		}
	}
	return true
}

// limitedReader stops one byte past the limit so the caller can tell
// "exactly at the limit" from "over it".
type limitedReader struct {
	r        io.Reader
	n        int64
	exceeded bool
}

func (l *limitedReader) Read(p []byte) (int, error) {
	if l.n <= 0 {
		l.exceeded = true
		return 0, io.EOF
	}
	if int64(len(p)) > l.n+1 {
		p = p[:l.n+1]
	}
	n, err := l.r.Read(p)
	l.n -= int64(n)
	if l.n < 0 {
		l.exceeded = true
	}
	return n, err
}

func sanitizeFilename(name string) string {
	name = strings.TrimSpace(name)
	name = strings.ReplaceAll(name, "\\", "/")
	if i := strings.LastIndex(name, "/"); i >= 0 {
		name = name[i+1:]
	}
	name = strings.Map(func(r rune) rune {
		if r < 0x20 || r == 0x7f {
			return -1
		}
		return r
	}, name)
	if len(name) > 180 {
		name = name[len(name)-180:]
	}
	return name
}
