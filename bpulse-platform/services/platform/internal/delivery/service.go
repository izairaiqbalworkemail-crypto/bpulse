// Package delivery owns the Gate 3 lifecycle: a deliverable, its immutable
// submitted versions, and the client's version-specific review.
//
// The rules that matter:
//
//   - A review names an exact version. Approving "the deliverable" is not
//     possible; only the latest submitted version can be acted on, so a
//     client can never approve work they have not seen.
//   - Approval is idempotent. A second approval of the same version returns
//     the current state; a unique partial index backs this at the database.
//   - Nothing is deleted. A new version supersedes the old one; feedback on
//     a superseded version stays readable.
package delivery

import (
	"context"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notify"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

var (
	ErrNotFound     = platform.NotFound("deliverable not found")
	ErrStaleVersion = platform.Conflict("stale_version", "a newer version has been submitted; review that one")
)

// Review is one verdict on one version.
type Review struct {
	Location  string    `json:"location"`
	ID        uuid.UUID `json:"id"`
	VersionID uuid.UUID `json:"version_id"`
	Action    string    `json:"action"`
	Note      string    `json:"note"`
	ActorName string    `json:"actor_name"`
	CreatedAt time.Time `json:"created_at"`
}

// Version is one immutable submission.
type Version struct {
	EvidenceID      *uuid.UUID `json:"evidence_version_id,omitempty"`
	DocumentID      *uuid.UUID `json:"document_id,omitempty"`
	Filename        string     `json:"filename,omitempty"`
	ContentType     string     `json:"content_type,omitempty"`
	ID              uuid.UUID  `json:"id"`
	Number          int        `json:"number"`
	WhatChanged     string     `json:"what_changed"`
	DemoURL         string     `json:"demo_url"`
	TestingNotes    string     `json:"testing_notes"`
	Status          string     `json:"status"`
	SubmittedByName string     `json:"submitted_by_name"`
	SubmittedAt     time.Time  `json:"submitted_at"`
	Reviews         []Review   `json:"reviews"`
}

// Deliverable is a named piece of work and its version history.
type Deliverable struct {
	ID             uuid.UUID  `json:"id"`
	ProjectID      uuid.UUID  `json:"project_id"`
	MilestoneID    *uuid.UUID `json:"milestone_id"`
	MilestoneTitle string     `json:"milestone_title"`
	Title          string     `json:"title"`
	Summary        string     `json:"summary"`
	Status         string     `json:"status"`
	CreatedAt      time.Time  `json:"created_at"`
	Versions       []Version  `json:"versions"`
}

// Decision is one permanent project record entry.
type DecisionChange struct {
	State string    `json:"state"`
	Actor string    `json:"actor"`
	At    time.Time `json:"at"`
}

type DecisionDetails struct {
	MessageID     *uuid.UUID `json:"message_id,omitempty"`
	OwnerID       *uuid.UUID `json:"owner_id"`
	Tradeoffs     string     `json:"tradeoffs"`
	Technical     string     `json:"technical"`
	Evidence      string     `json:"evidence"`
	MilestoneID   *uuid.UUID `json:"milestone_id"`
	DeliverableID *uuid.UUID `json:"deliverable_id"`
	UpdateID      *uuid.UUID `json:"update_id"`
}

type Decision struct {
	Source string `json:"source,omitempty"`
	DecisionDetails
	State         string           `json:"state"`
	History       []DecisionChange `json:"history"`
	Owner         string           `json:"owner"`
	CanAccept     bool             `json:"can_accept"`
	Milestone     string           `json:"milestone"`
	Delivery      string           `json:"delivery"`
	Update        string           `json:"update"`
	ID            uuid.UUID        `json:"id"`
	Title         string           `json:"title"`
	Decision      string           `json:"decision"`
	Reason        string           `json:"reason"`
	Alternatives  string           `json:"alternatives"`
	Implications  string           `json:"implications"`
	DecidedByName string           `json:"decided_by_name"`
	DecidedAt     time.Time        `json:"decided_at"`
}

type Service struct {
	db  *platform.DB
	now func() time.Time
}

func NewService(db *platform.DB) *Service {
	return &Service{db: db, now: time.Now}
}

// CreateInput starts a deliverable with its first version.
type CreateInput struct {
	EvidenceID     *uuid.UUID
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	MilestoneID    *uuid.UUID
	Title          string
	Summary        string
	WhatChanged    string
	DemoURL        string
	TestingNotes   string
	ActorID        uuid.UUID
	ActorName      string
	IP             string
}

// Create writes a deliverable and version 1 in one transaction.
func (s *Service) Create(ctx context.Context, actor platform.Actor, in CreateInput) (Deliverable, error) {
	var out Deliverable

	title := strings.TrimSpace(in.Title)
	if len(title) < 2 || len(title) > 160 {
		return out, platform.BadRequest("invalid_title", "give the deliverable a title")
	}
	changed := strings.TrimSpace(in.WhatChanged)
	if len(changed) < 10 {
		return out, platform.BadRequest("invalid_what_changed", "say what this version contains")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var exists bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2)`,
			in.ProjectID, in.OrganizationID).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return platform.NotFound("project not found")
		}

		if in.MilestoneID != nil {
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM milestones WHERE id = $1 AND project_id = $2)`,
				*in.MilestoneID, in.ProjectID).Scan(&exists); err != nil {
				return err
			}
			if !exists {
				return platform.BadRequest("invalid_milestone", "that milestone is not on this project")
			}
		}

		if err := tx.QueryRow(ctx, `
			INSERT INTO deliverables (project_id, organization_id, milestone_id, title, summary, created_by)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id, project_id, milestone_id, title, summary, status, created_at`,
			in.ProjectID, in.OrganizationID, in.MilestoneID, title,
			strings.TrimSpace(in.Summary), in.ActorID).
			Scan(&out.ID, &out.ProjectID, &out.MilestoneID, &out.Title, &out.Summary,
				&out.Status, &out.CreatedAt); err != nil {
			return err
		}

		v, err := insertVersion(ctx, tx, out.ID, in.OrganizationID, 1, changed, in.EvidenceID,
			strings.TrimSpace(in.DemoURL), strings.TrimSpace(in.TestingNotes), in.ActorID, in.ActorName)
		if err != nil {
			return err
		}
		out.Versions = []Version{v}

		if err := notify.Participants(ctx, tx, notify.Event{
			OrganizationID: in.OrganizationID,
			ProjectID:      in.ProjectID,
			ActorID:        in.ActorID,
			Kind:           "deliverable",
			Title:          "Ready for your review: " + out.Title,
			Body:           "Version 1 has been submitted. Preview it, then approve or request changes.",
			Href:           "/projects/" + in.ProjectID.String() + "?deliverable=" + out.ID.String() + "&version=" + v.ID.String(),
			ResourceType:   "deliverable_version",
			ResourceID:     v.ID,
			EventType:      "deliverable.submitted",
		}); err != nil {
			return err
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "deliverable.created", OrganizationID: in.OrganizationID,
			ProjectID: in.ProjectID, ResourceType: "deliverable", ResourceID: out.ID,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "deliverable.created",
			ResourceType:   "deliverable",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"title": out.Title, "version": 1},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

// SubmitInput adds a new version to an existing deliverable.
type SubmitInput struct {
	EvidenceID     *uuid.UUID
	OrganizationID uuid.UUID
	DeliverableID  uuid.UUID
	WhatChanged    string
	DemoURL        string
	TestingNotes   string
	ActorID        uuid.UUID
	ActorName      string
	IP             string
}

// Submit writes the next version, supersedes the previous one, and puts the
// deliverable back in review. An approved deliverable cannot be resubmitted.
func (s *Service) Submit(ctx context.Context, actor platform.Actor, in SubmitInput) (Version, error) {
	var out Version

	changed := strings.TrimSpace(in.WhatChanged)
	if len(changed) < 10 {
		return out, platform.BadRequest("invalid_what_changed", "say what this version changes")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		// Lock the deliverable row so two submissions cannot race to the
		// same version number.
		var status string
		err := tx.QueryRow(ctx, `
			SELECT status FROM deliverables
			 WHERE id = $1 AND organization_id = $2 FOR UPDATE`,
			in.DeliverableID, in.OrganizationID).Scan(&status)
		if err != nil {
			if err == pgx.ErrNoRows {
				return ErrNotFound
			}
			return err
		}
		var next int
		if err := tx.QueryRow(ctx, `
			SELECT coalesce(max(number), 0) + 1 FROM deliverable_versions
			 WHERE deliverable_id = $1`, in.DeliverableID).Scan(&next); err != nil {
			return err
		}
		if status == "approved" {
			return platform.Conflict("already_approved", "this deliverable is approved; start a new deliverable for further work")
		}

		if _, err := tx.Exec(ctx, `
			UPDATE deliverable_versions SET status = 'superseded'
			 WHERE deliverable_id = $1 AND status IN ('submitted', 'changes_requested')`,
			in.DeliverableID); err != nil {
			return err
		}

		out, err = insertVersion(ctx, tx, in.DeliverableID, in.OrganizationID, next, changed, in.EvidenceID,
			strings.TrimSpace(in.DemoURL), strings.TrimSpace(in.TestingNotes), in.ActorID, in.ActorName)
		if err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE deliverables SET status = 'in_review', updated_at = now() WHERE id = $1`,
			in.DeliverableID); err != nil {
			return err
		}

		var projectID uuid.UUID
		var title string
		if err := tx.QueryRow(ctx, `
			SELECT project_id, title FROM deliverables WHERE id = $1`,
			in.DeliverableID).Scan(&projectID, &title); err != nil {
			return err
		}
		if err := notify.Participants(ctx, tx, notify.Event{
			OrganizationID: in.OrganizationID,
			ProjectID:      projectID,
			ActorID:        in.ActorID,
			Kind:           "deliverable",
			Title:          fmt.Sprintf("Version %d is ready for review: %s", next, title),
			Body:           "A new version answers the earlier feedback. The previous version and its feedback are kept.",
			Href:           "/projects/" + projectID.String() + "?deliverable=" + in.DeliverableID.String() + "&version=" + out.ID.String(),
			ResourceType:   "deliverable_version",
			ResourceID:     out.ID,
			EventType:      "deliverable.submitted",
		}); err != nil {
			return err
		}

		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "deliverable.version_submitted", OrganizationID: in.OrganizationID,
			ProjectID: projectID, ResourceType: "deliverable_version", ResourceID: out.ID,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "deliverable.version_submitted",
			ResourceType:   "deliverable",
			ResourceID:     &in.DeliverableID,
			Metadata:       map[string]any{"version": next},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

func insertVersion(ctx context.Context, tx pgx.Tx, deliverableID, orgID uuid.UUID, number int,
	changed string, evidence *uuid.UUID, demoURL, testing string, actorID uuid.UUID, actorName string) (Version, error) {
	var v Version
	if demoURL != "" {
		parsed, err := url.Parse(demoURL)
		if err != nil || parsed.Scheme != "https" || parsed.Hostname() == "" || parsed.User != nil {
			return v, platform.BadRequest("invalid_demo", "enter an HTTPS demonstration link without credentials")
		}
	}
	if evidence != nil {
		err := tx.QueryRow(ctx, `SELECT v.id, f.id, v.filename, v.content_type
 FROM document_versions v JOIN documents f ON f.id=v.document_id
 JOIN deliverables d ON d.project_id=f.project_id AND d.organization_id=f.organization_id
 WHERE d.id=$1 AND v.id=$2 AND v.organization_id=$3 AND f.status='published'
 AND v.scan_status='clean' AND v.checksum_sha256<>'' FOR SHARE OF f,v`, deliverableID, evidence, orgID).
			Scan(&v.EvidenceID, &v.DocumentID, &v.Filename, &v.ContentType)
		if err == pgx.ErrNoRows {
			return v, platform.BadRequest("invalid_evidence", "select a published, scanned file from this project")
		}
		if err != nil {
			return v, err
		}
	}
	err := tx.QueryRow(ctx, `
  INSERT INTO deliverable_versions
			(deliverable_id, organization_id, number, what_changed, demo_url,
			 testing_notes, submitted_by, submitted_by_name, evidence_version_id)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
		RETURNING id, number, what_changed, demo_url, testing_notes, status,
		          submitted_by_name, submitted_at`,
		deliverableID, orgID, number, changed, demoURL, testing, actorID, actorName, evidence).
		Scan(&v.ID, &v.Number, &v.WhatChanged, &v.DemoURL, &v.TestingNotes,
			&v.Status, &v.SubmittedByName, &v.SubmittedAt)
	v.Reviews = []Review{}
	return v, err
}

// ReviewInput is a client's verdict on one exact version.
type ReviewInput struct {
	Location       string
	OrganizationID uuid.UUID
	DeliverableID  uuid.UUID
	VersionID      uuid.UUID
	// Action is "approved" or "changes_requested".
	Action    string
	Note      string
	ActorID   uuid.UUID
	ActorName string
	IP        string
}

// Review records the verdict. It refuses a stale version, refuses a verdict
// from someone who is not a published client participant (including staff), and is idempotent for repeated approvals.
func (s *Service) Review(ctx context.Context, actor platform.Actor, in ReviewInput) (Deliverable, error) {
	switch in.Action {
	case "approved", "changes_requested":
	default:
		return Deliverable{}, platform.BadRequest("invalid_action", "approve or request changes")
	}
	location := strings.TrimSpace(in.Location)
	if len([]rune(location)) > 240 || (in.Action != "changes_requested" && location != "") {
		return Deliverable{}, platform.BadRequest("invalid_location", "use up to 240 characters to identify the affected area")
	}
	note := strings.TrimSpace(in.Note)
	if in.Action == "changes_requested" && len(note) < 5 {
		return Deliverable{}, platform.BadRequest("invalid_note", "say what should change")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		// Verify the caller may act. A client must be a published,
		// unrevoked participant on this deliverable's project.
		var projectID uuid.UUID
		var allowed bool
		err := tx.QueryRow(ctx, `
			SELECT d.project_id,
			       NOT $3::boolean AND EXISTS (
			         SELECT 1 FROM project_participants pp
			          WHERE pp.project_id = d.project_id AND pp.user_id = $4
			            AND pp.revoked_at IS NULL AND pp.visibility = 'published'
			            AND pp.role IN ('owner', 'stakeholder'))
			  FROM deliverables d
			 WHERE d.id = $1 AND d.organization_id = $2
			   FOR UPDATE OF d`,
			in.DeliverableID, in.OrganizationID, actor.Staff, actor.UserID).
			Scan(&projectID, &allowed)
		if err != nil {
			if err == pgx.ErrNoRows {
				return ErrNotFound
			}
			return err
		}
		if !allowed {
			return platform.Forbidden("only a client stakeholder can review a deliverable")
		}

		// The version must exist, belong to this deliverable, and still be
		// the one awaiting review. Anything else is stale.
		var vStatus string
		var vNumber int
		err = tx.QueryRow(ctx, `
			SELECT status, number FROM deliverable_versions
			 WHERE id = $1 AND deliverable_id = $2 FOR UPDATE`,
			in.VersionID, in.DeliverableID).Scan(&vStatus, &vNumber)
		if err != nil {
			if err == pgx.ErrNoRows {
				return platform.NotFound("version not found")
			}
			return err
		}

		switch vStatus {
		case "submitted":
			// reviewable
		case "approved":
			if in.Action == "approved" {
				return nil // idempotent: already approved, nothing to redo
			}
			return platform.Conflict("already_approved", "this version is already approved")
		case "changes_requested":
			if in.Action == "changes_requested" {
				return nil // idempotent repeat of the same verdict
			}
			return ErrStaleVersion
		default: // superseded
			return ErrStaleVersion
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO deliverable_reviews
				(version_id, deliverable_id, organization_id, action, note, actor_id, actor_name, location)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
			in.VersionID, in.DeliverableID, in.OrganizationID, in.Action, note,
			in.ActorID, in.ActorName, location); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE deliverable_versions SET status = $2 WHERE id = $1`,
			in.VersionID, in.Action); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE deliverables SET status = $2, updated_at = now() WHERE id = $1`,
			in.DeliverableID, in.Action); err != nil {
			return err
		}

		kind := "user"

		var title string
		_ = tx.QueryRow(ctx, `SELECT title FROM deliverables WHERE id = $1`, in.DeliverableID).Scan(&title)
		eventType := "deliverable.reviewed"
		notice := "A delivery was approved: " + title
		if in.Action == "changes_requested" {
			eventType = "deliverable.changes_requested"
			notice = "Changes requested: " + title
		}
		if err := notify.Participants(ctx, tx, notify.Event{
			OrganizationID: in.OrganizationID,
			ProjectID:      projectID,
			ActorID:        in.ActorID,
			Kind:           "deliverable",
			Title:          notice,
			Body:           note,
			Href:           "/projects/" + projectID.String() + "?deliverable=" + in.DeliverableID.String() + "&version=" + in.VersionID.String(),
			ResourceType:   "deliverable_review",
			ResourceID:     in.VersionID,
			EventType:      "deliverable.reviewed",
			StaffToo:       true,
		}); err != nil {
			return err
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: eventType, OrganizationID: in.OrganizationID,
			ProjectID: projectID, ResourceType: "deliverable_version", ResourceID: in.VersionID,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      kind,
			Action:         "deliverable." + in.Action,
			ResourceType:   "deliverable_version",
			ResourceID:     &in.VersionID,
			Metadata:       map[string]any{"version": vNumber},
			IP:             in.IP,
		})
	})
	if err != nil {
		return Deliverable{}, err
	}

	return s.get(ctx, actor, in.OrganizationID, in.DeliverableID)
}

// List returns a project's deliverables with their full version and review
// history. Row-level security removes what the caller may not see.
func (s *Service) List(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) ([]Deliverable, error) {
	out := []Deliverable{}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT d.id, d.project_id, d.milestone_id, coalesce(m.title, ''),
			       d.title, d.summary, d.status, d.created_at
			  FROM deliverables d
			  LEFT JOIN milestones m ON m.id = d.milestone_id
			 WHERE d.project_id = $1
			 ORDER BY d.created_at DESC`, projectID)
		if err != nil {
			return err
		}
		defer rows.Close()

		index := map[uuid.UUID]int{}
		for rows.Next() {
			var d Deliverable
			if err := rows.Scan(&d.ID, &d.ProjectID, &d.MilestoneID, &d.MilestoneTitle,
				&d.Title, &d.Summary, &d.Status, &d.CreatedAt); err != nil {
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

		return loadVersions(ctx, tx, projectID, out, index)
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}

func (s *Service) get(ctx context.Context, actor platform.Actor, orgID, deliverableID uuid.UUID) (Deliverable, error) {
	var projectID uuid.UUID
	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT project_id FROM deliverables WHERE id = $1`,
			deliverableID).Scan(&projectID)
	})
	if err != nil {
		return Deliverable{}, ErrNotFound
	}
	list, err := s.List(ctx, actor, orgID, projectID)
	if err != nil {
		return Deliverable{}, err
	}
	for _, d := range list {
		if d.ID == deliverableID {
			return d, nil
		}
	}
	return Deliverable{}, ErrNotFound
}

func loadVersions(ctx context.Context, tx pgx.Tx, projectID uuid.UUID, out []Deliverable, index map[uuid.UUID]int) error {
	rows, err := tx.Query(ctx, `
		SELECT v.deliverable_id, v.id, v.number, v.what_changed, v.demo_url,
		       v.testing_notes, v.status, v.submitted_by_name, v.submitted_at,
 f.id,f.document_id,coalesce(f.filename,''),coalesce(f.content_type,'')
 FROM deliverable_versions v
 JOIN deliverables d ON d.id=v.deliverable_id
 LEFT JOIN (SELECT dv.id,dv.document_id,dv.filename,dv.content_type,doc.project_id
 FROM document_versions dv JOIN documents doc ON doc.id=dv.document_id
 WHERE dv.scan_status='clean' AND doc.status='published' AND dv.checksum_sha256<>'') f
 ON f.id=v.evidence_version_id AND f.project_id=d.project_id
		 WHERE d.project_id = $1
		 ORDER BY v.number DESC`, projectID)
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var owner uuid.UUID
		var v Version
		if err := rows.Scan(&owner, &v.ID, &v.Number, &v.WhatChanged, &v.DemoURL,
			&v.TestingNotes, &v.Status, &v.SubmittedByName, &v.SubmittedAt, &v.EvidenceID, &v.DocumentID, &v.Filename, &v.ContentType); err != nil {
			return err
		}
		v.Reviews = []Review{}
		i, ok := index[owner]
		if !ok {
			continue
		}
		out[i].Versions = append(out[i].Versions, v)
	}
	if err := rows.Err(); err != nil {
		return err
	}

	// Index the version structs only after every append: growing a slice can
	// move its backing array, which would strand a pointer taken earlier.
	versionIndex := map[uuid.UUID]*Version{}
	for i := range out {
		for j := range out[i].Versions {
			versionIndex[out[i].Versions[j].ID] = &out[i].Versions[j]
		}
	}

	reviews, err := tx.Query(ctx, `
		SELECT r.version_id, r.id, r.action, r.note, r.actor_name, r.created_at,r.location
		  FROM deliverable_reviews r
		  JOIN deliverables d ON d.id = r.deliverable_id
		 WHERE d.project_id = $1
		 ORDER BY r.created_at ASC`, projectID)
	if err != nil {
		return err
	}
	defer reviews.Close()

	for reviews.Next() {
		var versionID uuid.UUID
		var rv Review
		if err := reviews.Scan(&versionID, &rv.ID, &rv.Action, &rv.Note, &rv.ActorName, &rv.CreatedAt, &rv.Location); err != nil {
			return err
		}
		rv.VersionID = versionID
		if v, ok := versionIndex[versionID]; ok {
			v.Reviews = append(v.Reviews, rv)
		}
	}
	return reviews.Err()
}

// ── Decisions ───────────────────────────────────────────────────────

// DecisionInput records one permanent decision.
type DecisionInput struct {
	DecisionDetails
	OrganizationID uuid.UUID
	ProjectID      uuid.UUID
	Title          string
	Decision       string
	Reason         string
	Alternatives   string
	Implications   string
	DecidedByName  string
	ActorID        uuid.UUID
	IP             string
}

// RecordDecision writes one entry into the permanent project record.
func (s *Service) RecordDecision(ctx context.Context, actor platform.Actor, in DecisionInput) (Decision, error) {
	var out Decision

	title := strings.TrimSpace(in.Title)
	if len(title) < 2 || len(title) > 160 {
		return out, platform.BadRequest("invalid_title", "give the decision a title")
	}
	if len(strings.TrimSpace(in.Decision)) < 5 || len(strings.TrimSpace(in.Reason)) < 5 {
		return out, platform.BadRequest("invalid_decision", "record both the decision and its reason")
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var exists bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2)`,
			in.ProjectID, in.OrganizationID).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return platform.NotFound("project not found")
		}

		var valid bool
		if err := tx.QueryRow(ctx, `SELECT
            ($2::uuid IS NULL OR EXISTS(SELECT FROM project_participants pp WHERE pp.project_id=$1 AND pp.user_id=$2
              AND pp.role IN ('owner','stakeholder') AND public.bp_project_reader(pp.organization_id,$1,$2)))
            AND ($3::uuid IS NULL OR EXISTS(SELECT FROM milestones WHERE project_id=$1 AND id=$3))
            AND ($4::uuid IS NULL OR EXISTS(SELECT FROM deliverables WHERE project_id=$1 AND id=$4))
            AND ($5::uuid IS NULL OR EXISTS(SELECT FROM project_updates WHERE project_id=$1 AND id=$5 AND client_visible AND published_at IS NOT NULL))
 AND ($6::uuid IS NULL OR ($2 IS NOT NULL AND EXISTS(
 SELECT FROM messages m JOIN conversations c ON c.id=m.conversation_id
 JOIN conversation_participants cp ON cp.conversation_id=c.id
 WHERE c.project_id=$1 AND m.id=$6 AND m.status='published' AND cp.user_id=public.bp_actor_id() AND cp.left_at IS NULL)))`,
			in.ProjectID, in.OwnerID, in.MilestoneID, in.DeliverableID, in.UpdateID, in.MessageID).Scan(&valid); err != nil {
			return err
		}
		if !valid {
			return platform.BadRequest("invalid_context", "choose a current stakeholder and published records from this project")
		}
		out.DecisionDetails = in.DecisionDetails
		out.State = "recorded"
		if in.OwnerID != nil {
			out.State = "proposed"
			in.DecidedByName = ""
		}
		if err := tx.QueryRow(ctx, `
			INSERT INTO decisions
				(project_id, organization_id, title, decision, reason,
				 alternatives, implications, decided_by_name, recorded_by,state,owner_id,tradeoffs,technical,evidence,milestone_id,deliverable_id,update_id,message_id)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
			RETURNING id, title, decision, reason, alternatives, implications,
			          decided_by_name, decided_at`,
			in.ProjectID, in.OrganizationID, title,
			strings.TrimSpace(in.Decision), strings.TrimSpace(in.Reason),
			strings.TrimSpace(in.Alternatives), strings.TrimSpace(in.Implications),
			strings.TrimSpace(in.DecidedByName), in.ActorID, out.State, in.OwnerID, in.Tradeoffs, in.Technical, in.Evidence, in.MilestoneID, in.DeliverableID, in.UpdateID, in.MessageID).
			Scan(&out.ID, &out.Title, &out.Decision, &out.Reason, &out.Alternatives,
				&out.Implications, &out.DecidedByName, &out.DecidedAt); err != nil {
			return err
		}

		if err := recordChange(ctx, tx, in.OrganizationID, in.ProjectID, out.ID, in.ActorID, out.State); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "decision.recorded",
			ResourceType:   "decision",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"title": out.Title},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

// ListDecisions returns the project record, newest first.
func (s *Service) ListDecisions(ctx context.Context, actor platform.Actor, orgID, projectID uuid.UUID) ([]Decision, error) {
	out := []Decision{}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
            SELECT d.id,d.title,d.decision,d.reason,d.alternatives,d.implications,d.decided_by_name,d.decided_at,
                   d.state,d.owner_id,d.tradeoffs,d.technical,d.evidence,d.milestone_id,d.deliverable_id,d.update_id,
                   coalesce(owner.name,''),coalesce(m.title,''),coalesce(v.title,''),coalesce(u.title,''),
                   coalesce(owner.user_id=public.bp_actor_id() AND owner.role IN ('owner','stakeholder') AND NOT public.bp_is_staff(),false),
                   coalesce((SELECT jsonb_agg(jsonb_build_object('state',h.state,'actor',h.actor_name,'at',h.occurred_at) ORDER BY h.occurred_at)
                        FROM decision_history h WHERE h.decision_id=d.id),'[]'),
 source.id,coalesce(source.author_name||' · '||source.body,'')
              FROM decisions d LEFT JOIN bp_project_members($1) owner ON owner.user_id=d.owner_id
              LEFT JOIN LATERAL (
 SELECT msg.id,msg.body,msg.author_name FROM messages msg JOIN conversations c ON c.id=msg.conversation_id
 JOIN conversation_participants cp ON cp.conversation_id=c.id
 WHERE msg.id=d.message_id AND msg.status='published' AND c.project_id=d.project_id
 AND cp.user_id=public.bp_actor_id() AND cp.left_at IS NULL) source ON true
 LEFT JOIN milestones m ON m.id=d.milestone_id
              LEFT JOIN deliverables v ON v.id=d.deliverable_id
              LEFT JOIN project_updates u ON u.id=d.update_id AND u.client_visible
             WHERE d.project_id=$1 ORDER BY d.decided_at DESC`, projectID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var d Decision
			if err := rows.Scan(&d.ID, &d.Title, &d.Decision, &d.Reason,
				&d.Alternatives, &d.Implications, &d.DecidedByName, &d.DecidedAt, &d.State, &d.OwnerID, &d.Tradeoffs, &d.Technical, &d.Evidence,
				&d.MilestoneID, &d.DeliverableID, &d.UpdateID, &d.Owner, &d.Milestone, &d.Delivery, &d.Update, &d.CanAccept, &d.History, &d.MessageID, &d.Source); err != nil {
				return err
			}
			out = append(out, d)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}

func recordChange(ctx context.Context, tx pgx.Tx, org, project, id, actor uuid.UUID, state string) error {
	if _, err := tx.Exec(ctx, `INSERT INTO decision_history(decision_id,state,actor_id,actor_name)
         SELECT $1,$2,id,coalesce(display_name,'') FROM users WHERE id=$3`, id, state, actor); err != nil {
		return err
	}
	return realtime.Emit(ctx, tx, realtime.Event{Type: "decision." + state, OrganizationID: org, ProjectID: project, ResourceType: "decision", ResourceID: id})
}

func (s *Service) Transition(ctx context.Context, actor platform.Actor, org, id uuid.UUID, requested string) error {
	next := map[string]string{"proposed": "discussing", "discussing": "accepted", "accepted": "implemented", "implemented": "verified", "verified": "superseded"}
	if requested == "" || actor.Staff == (requested == "accepted") {
		return platform.Forbidden("only the named client can accept. Studio manages the other stages")
	}
	return s.db.Tenant(ctx, org, actor, func(ctx context.Context, tx pgx.Tx) error {
		var project uuid.UUID
		var state string
		var canAccept bool
		if err := tx.QueryRow(ctx, `SELECT d.project_id,d.state, EXISTS(SELECT FROM project_participants pp
           WHERE pp.project_id=d.project_id AND pp.user_id=d.owner_id AND pp.user_id=$3
             AND pp.role IN ('owner','stakeholder') AND public.bp_project_reader($2,d.project_id,$3))
           FROM decisions d WHERE d.id=$1 AND d.organization_id=$2 FOR UPDATE`, id, org, actor.UserID).Scan(&project, &state, &canAccept); err != nil {
			if err == pgx.ErrNoRows {
				return platform.NotFound("decision not found")
			}
			return err
		}
		if !actor.Staff && !canAccept {
			return platform.Forbidden("only the named stakeholder can accept")
		}
		if requested != next[state] {
			return platform.Conflict("invalid_transition", "refresh to see the current stage")
		}
		if _, err := tx.Exec(ctx, `UPDATE decisions SET state=$2 WHERE id=$1`, id, requested); err != nil {
			return err
		}
		return recordChange(ctx, tx, org, project, id, actor.UserID, requested)
	})
}
