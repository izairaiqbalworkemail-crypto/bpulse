// Package consent stores evidence, not flags. Every row names the purpose,
// the exact terms version and the source form, and withdrawal is a new row
// rather than an edit to the old one.
package consent

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// Purposes that may be recorded. Marketing is deliberately separate from
// workspace access: one can be granted while the other is refused.
const (
	PurposeWorkspaceAccess = "workspace_access"
	PurposeAccountSecurity = "account_security"
	PurposeMarketing       = "marketing"
	PurposeResearch        = "research"
)

type Record struct {
	ID              uuid.UUID
	SubjectType     string
	SubjectID       uuid.UUID
	Purpose         string
	Granted         bool
	DocumentSlug    string
	DocumentVersion string
	SourceForm      string
	IP              string
	UserAgent       string
	Note            string
	RecordedBy      *uuid.UUID
	RecordedAt      time.Time
}

// Input is what a caller must supply. There are no defaults for the terms
// version: an unversioned consent record cannot be defended later.
type Input struct {
	SubjectType     string
	SubjectID       uuid.UUID
	Purpose         string
	Granted         bool
	DocumentSlug    string
	DocumentVersion string
	SourceForm      string
	IP              string
	UserAgent       string
	Note            string
	RecordedBy      *uuid.UUID
}

func validPurpose(p string) bool {
	switch p {
	case PurposeWorkspaceAccess, PurposeAccountSecurity, PurposeMarketing, PurposeResearch:
		return true
	}
	return false
}

// Append writes one consent event inside the caller's transaction.
func Append(ctx context.Context, tx pgx.Tx, in Input) (Record, error) {
	var out Record

	if in.SubjectID == uuid.Nil {
		return out, errors.New("consent requires a subject id")
	}
	if !validPurpose(in.Purpose) {
		return out, errors.New("unknown consent purpose")
	}
	if in.DocumentSlug == "" || in.DocumentVersion == "" {
		return out, errors.New("consent requires a terms slug and version")
	}
	if in.SourceForm == "" {
		return out, errors.New("consent requires a source form")
	}

	row := tx.QueryRow(ctx, `
		INSERT INTO consent_records
			(subject_type, subject_id, purpose, granted, document_slug,
			 document_version, source_form, ip, user_agent, note, recorded_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, '')::inet, NULLIF($9, ''), NULLIF($10, ''), $11)
		RETURNING id, subject_type, subject_id, purpose, granted, document_slug,
		          document_version, source_form, coalesce(host(ip), ''), coalesce(user_agent, ''),
		          coalesce(note, ''), recorded_by, recorded_at`,
		in.SubjectType, in.SubjectID, in.Purpose, in.Granted, in.DocumentSlug,
		in.DocumentVersion, in.SourceForm, in.IP, in.UserAgent, in.Note, in.RecordedBy)

	if err := row.Scan(&out.ID, &out.SubjectType, &out.SubjectID, &out.Purpose, &out.Granted,
		&out.DocumentSlug, &out.DocumentVersion, &out.SourceForm, &out.IP, &out.UserAgent,
		&out.Note, &out.RecordedBy, &out.RecordedAt); err != nil {
		return out, err
	}

	return out, nil
}

// Latest returns the most recent decision for a subject and purpose. A
// missing row is a real answer: no consent has ever been recorded.
func Latest(ctx context.Context, tx pgx.Tx, subjectType string, subjectID uuid.UUID, purpose string) (Record, bool, error) {
	var out Record

	row := tx.QueryRow(ctx, `
		SELECT id, subject_type, subject_id, purpose, granted, document_slug,
		       document_version, source_form, coalesce(host(ip), ''), coalesce(user_agent, ''),
		       coalesce(note, ''), recorded_by, recorded_at
		  FROM consent_records
		 WHERE subject_type = $1 AND subject_id = $2 AND purpose = $3
		 ORDER BY recorded_at DESC
		 LIMIT 1`, subjectType, subjectID, purpose)

	err := row.Scan(&out.ID, &out.SubjectType, &out.SubjectID, &out.Purpose, &out.Granted,
		&out.DocumentSlug, &out.DocumentVersion, &out.SourceForm, &out.IP, &out.UserAgent,
		&out.Note, &out.RecordedBy, &out.RecordedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return out, false, nil
	}
	if err != nil {
		return out, false, err
	}

	return out, true, nil
}

// Granted reports whether the latest decision for a purpose is a grant.
func Granted(ctx context.Context, tx pgx.Tx, subjectType string, subjectID uuid.UUID, purpose string) (bool, error) {
	rec, found, err := Latest(ctx, tx, subjectType, subjectID, purpose)
	if err != nil {
		return false, err
	}
	return found && rec.Granted, nil
}
