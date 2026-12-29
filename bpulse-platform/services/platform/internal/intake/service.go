// Package intake is the front door: an enquiry, the consent decision that
// may accompany it, and the staff invitation.
//
// The central rule is that submitting an enquiry never creates an active
// account. Consent creates a *pending* registration; only a successful
// verification makes the account real.
package intake

import (
	"context"
	"crypto/rand"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/consent"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// TermsVersion is the version of the terms a new consent record points at.
// It is a constant because the published document is the source of truth;
// raising it is a deliberate release decision.
const (
	TermsSlug      = "terms"
	TermsVersion   = "2026-12-01"
	PrivacySlug    = "privacy"
	PrivacyVersion = "2026-12-01"
)

// EnquiryInput is what the public form may send. Note what is absent: no
// account status, no organization, no role. Those are staff decisions.
type EnquiryInput struct {
	Name             string `json:"name"`
	Email            string `json:"email"`
	Company          string `json:"company"`
	Role             string `json:"role"`
	Message          string `json:"message"`
	Source           string `json:"source"`
	LandingPath      string `json:"landing_path"`
	ReferrerHost     string `json:"referrer_host"`
	Campaign         string `json:"campaign"`
	WorkspaceConsent bool   `json:"workspace_consent"`
	MarketingConsent bool   `json:"marketing_consent"`
	IP               string `json:"-"`
	UserAgent        string `json:"-"`
}

type Enquiry struct {
	ID        uuid.UUID `json:"id"`
	Reference string    `json:"reference"`
	Name      string    `json:"name"`
	Company   string    `json:"company"`
	Status    string    `json:"status"`
	// WorkspaceConsent records what the person chose. It is not proof that
	// an account exists.
	WorkspaceConsent bool      `json:"workspace_consent"`
	CreatedAt        time.Time `json:"created_at"`
}

type Service struct {
	db     *platform.DB
	cfg    platform.Config
	mailer platform.Mailer
	now    func() time.Time
}

func NewService(db *platform.DB, cfg platform.Config, mailer platform.Mailer) *Service {
	return &Service{db: db, cfg: cfg, mailer: mailer, now: time.Now}
}

// CreateEnquiry persists the enquiry. Everything that follows consent is
// written in the same transaction, so a crash cannot leave a consent record
// pointing at an enquiry that does not exist.
//
// The sign-in email is sent after commit. It is the one side effect that
// cannot be transactional, and a failure there is recoverable: the person
// can request another link.
func (s *Service) CreateEnquiry(ctx context.Context, in EnquiryInput) (Enquiry, error) {
	var out Enquiry

	name := strings.TrimSpace(in.Name)
	if len(name) < 2 || len(name) > 120 {
		return out, platform.BadRequest("invalid_name", "enter your name")
	}
	email, err := identity.NormalizeEmail(in.Email)
	if err != nil {
		return out, platform.BadRequest("invalid_email", "enter a valid email address")
	}
	message := strings.TrimSpace(in.Message)
	if len(message) < 10 {
		return out, platform.BadRequest("invalid_message", "tell us a little more about what you need")
	}
	if len(message) > 8000 {
		return out, platform.BadRequest("invalid_message", "keep the message under 8000 characters")
	}

	reference, err := newReference()
	if err != nil {
		return out, platform.Internal("could not create a reference")
	}

	var (
		enquiryID   uuid.UUID
		needsSignIn bool
		signInEmail string
		signInToken string
	)

	if in.WorkspaceConsent {
		token, err := identity.RandomToken()
		if err != nil {
			return out, platform.Internal("could not create a sign-in link")
		}
		signInToken = token
	}

	// Auth mode is the only context that may create an identity, a pending
	// registration and a credential. It cannot read tenant data.
	err = s.db.Auth(ctx, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		// The insert goes through a SECURITY DEFINER function because
		// RETURNING is subject to SELECT policies and this role must not be
		// able to read other people's enquiries.
		if err := tx.QueryRow(ctx, `
			SELECT public.bp_insert_enquiry($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
			reference, name, email, in.Company, in.Role, message, in.Source,
			in.LandingPath, in.ReferrerHost, in.Campaign, in.WorkspaceConsent).
			Scan(&enquiryID); err != nil {
			return err
		}

		out.Status = "received"
		out.CreatedAt = s.now()

		out.ID = enquiryID
		out.Reference = reference
		out.Name = name
		out.Company = in.Company
		out.WorkspaceConsent = in.WorkspaceConsent

		// Record the consent decision itself, whether granted or refused.
		// A refusal is evidence too: it proves the choice was offered.
		consentSubject := consent.Input{
			SubjectType:     "enquiry",
			SubjectID:       enquiryID,
			Purpose:         consent.PurposeWorkspaceAccess,
			Granted:         in.WorkspaceConsent,
			DocumentSlug:    TermsSlug,
			DocumentVersion: TermsVersion,
			SourceForm:      "enquiry",
			IP:              in.IP,
			UserAgent:       in.UserAgent,
		}
		if _, err := consent.Append(ctx, tx, consentSubject); err != nil {
			return fmt.Errorf("record workspace consent: %w", err)
		}

		if in.MarketingConsent {
			if _, err := consent.Append(ctx, tx, consent.Input{
				SubjectType:     "enquiry",
				SubjectID:       enquiryID,
				Purpose:         consent.PurposeMarketing,
				Granted:         true,
				DocumentSlug:    PrivacySlug,
				DocumentVersion: PrivacyVersion,
				SourceForm:      "enquiry",
				IP:              in.IP,
				UserAgent:       in.UserAgent,
			}); err != nil {
				return fmt.Errorf("record marketing consent: %w", err)
			}
		}

		if !in.WorkspaceConsent {
			return nil
		}

		// Consent given: create the pending registration atomically with the
		// enquiry. The identity starts unverified, so it can receive mail but
		// cannot sign in.
		identityID, err := ensureIdentity(ctx, tx, email)
		if err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO pending_registrations
				(identity_id, email_normalized, enquiry_id, status, expires_at)
			VALUES ($1, $2, $3, 'awaiting_verification', $4)
			ON CONFLICT (email_normalized) WHERE status = 'awaiting_verification'
			DO UPDATE SET enquiry_id = EXCLUDED.enquiry_id, expires_at = EXCLUDED.expires_at`,
			identityID, email, enquiryID, s.now().Add(30*24*time.Hour)); err != nil {
			return fmt.Errorf("create pending registration: %w", err)
		}

		needsSignIn = true
		signInEmail = email

		// The credential is written here but the link is only sent after the
		// commit, so a rolled-back enquiry cannot leave a working link behind.
		if _, err := tx.Exec(ctx, `
			INSERT INTO credentials (identity_id, purpose, token_digest, expires_at)
			VALUES ($1, $2, $3, $4)`,
			identityID, identity.PurposeSignIn, identity.DigestToken(signInToken),
			s.now().Add(s.cfg.CredentialTTL)); err != nil {
			return fmt.Errorf("create sign-in credential: %w", err)
		}

		return nil
	})
	if err != nil {
		return out, err
	}

	if needsSignIn {
		// The enquiry and registration are already committed. A mail failure
		// cannot undo them and must not be reported as one.
		link := fmt.Sprintf("%s/verify?token=%s&kind=client", s.cfg.BaseURL, signInToken)
		_, err := s.mailer.Send(ctx, platform.Mail{
			To:       signInEmail,
			Subject:  "Open your Breakthrough Pulse workspace",
			Template: "sign_in",
			Tags:     map[string]string{"kind": "client"},
			Text: fmt.Sprintf(`Thanks for your enquiry. Your workspace is ready to open.

This link works once and expires in %s.

%s

If you did not ask for this, you can ignore this message.`,
				humanDuration(s.cfg.CredentialTTL), link),
			HTML: fmt.Sprintf(`<p>Thanks for your enquiry. Your workspace is ready to open.</p>
<p>This link works once and expires in %s.</p>
<p><a href="%s">Verify and open workspace</a></p>
<p>If you did not ask for this, you can ignore this message.</p>`,
				humanDuration(s.cfg.CredentialTTL), link),
		})
		if err != nil {
			platform.Logger(ctx).Error("enquiry sign-in email failed", "error", err, "reference", reference)
		}
	}

	return out, nil
}

// ensureIdentity delegates to identity.Ensure. There is exactly one place a
// person comes into existence, so an enquiry and a staff invitation cannot
// produce two different shapes of account.
func ensureIdentity(ctx context.Context, tx pgx.Tx, email string) (uuid.UUID, error) {
	identityID, _, err := identity.Ensure(ctx, tx, email, "", "")
	return identityID, err
}

// InvitationInput is what an authorized staff member supplies.
type InvitationInput struct {
	OrganizationID uuid.UUID
	Email          string
	Role           string
	InvitedBy      uuid.UUID
	IP             string
}

// CreateInvitation writes an invitation and its single-use credential in one
// transaction. The invitation is not access; accepting it and verifying the
// address is.
func (s *Service) CreateInvitation(ctx context.Context, in InvitationInput) (uuid.UUID, error) {
	var invitationID uuid.UUID

	email, err := identity.NormalizeEmail(in.Email)
	if err != nil {
		return uuid.Nil, platform.BadRequest("invalid_email", "enter a valid email address")
	}
	switch in.Role {
	case "owner", "admin", "project_lead", "engineer", "support", "client":
	default:
		return uuid.Nil, platform.BadRequest("invalid_role", "choose a valid role")
	}

	token, err := identity.RandomToken()
	if err != nil {
		return uuid.Nil, platform.Internal("could not create an invitation")
	}

	err = s.db.Tenant(ctx, in.OrganizationID, platform.Actor{UserID: in.InvitedBy, Staff: true}, func(ctx context.Context, tx pgx.Tx) error {
		identityID, err := ensureIdentity(ctx, tx, email)
		if err != nil {
			return err
		}

		var credentialID uuid.UUID
		if err := tx.QueryRow(ctx, `
			INSERT INTO credentials (identity_id, purpose, token_digest, expires_at)
			VALUES ($1, $2, $3, $4)
			RETURNING id`,
			identityID, identity.PurposeInvitation, identity.DigestToken(token),
			s.now().Add(7*24*time.Hour)).Scan(&credentialID); err != nil {
			return err
		}

		if err := tx.QueryRow(ctx, `
			INSERT INTO invitations
				(organization_id, email_normalized, role, invited_by, credential_id, expires_at)
			VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT(organization_id,email_normalized) WHERE status='pending'
              DO UPDATE SET credential_id=excluded.credential_id,expires_at=excluded.expires_at,role=excluded.role,invited_by=excluded.invited_by
			RETURNING id`,
			in.OrganizationID, email, in.Role, in.InvitedBy, credentialID,
			s.now().Add(7*24*time.Hour)).Scan(&invitationID); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.InvitedBy,
			ActorKind:      "staff",
			Action:         "invitation.created",
			ResourceType:   "invitation",
			ResourceID:     &invitationID,
			Metadata:       map[string]any{"role": in.Role},
			IP:             in.IP,
		})
	})
	if err != nil {
		return uuid.Nil, err
	}

	link := fmt.Sprintf("%s/accept?token=%s", s.cfg.BaseURL, token)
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
		return invitationID, platform.Internal("invitation saved but delivery failed. Retry to issue a fresh link")
	}

	return invitationID, nil
}

func humanDuration(d time.Duration) string {
	if d%time.Hour == 0 {
		h := int(d.Hours())
		if h == 1 {
			return "1 hour"
		}
		return fmt.Sprintf("%d hours", h)
	}
	if d%time.Minute == 0 {
		return fmt.Sprintf("%d minutes", int(d.Minutes()))
	}
	return d.String()
}

func newReference() (string, error) {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	buf := make([]byte, 6)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	out := make([]byte, 6)
	for i, b := range buf {
		out[i] = alphabet[int(b)%len(alphabet)]
	}
	return "BP-" + string(out), nil
}

// EnquiryHistory is one enquiry as the person who sent it sees it, including
// the project it became if there is one.
type EnquiryHistory struct {
	Answers   map[string]string `json:"answers,omitempty"`
	Revision  int               `json:"revision"`
	Submitted bool              `json:"submitted"`
	ID        uuid.UUID         `json:"id"`
	Reference string            `json:"reference"`
	Company   string            `json:"company"`
	Status    string            `json:"status"`
	Message   string            `json:"message"`
	Consented bool              `json:"workspace_consent"`
	ProjectID *uuid.UUID        `json:"project_id"`
	Project   string            `json:"project_name"`
	CreatedAt time.Time         `json:"created_at"`
}

// ListOwnEnquiries returns the enquiries belonging to the signed-in person.
//
// Ownership is the verified email, not a guess: an address the person has not
// proven is not theirs to read. Row-level security applies the same rule.
func (s *Service) ListOwnEnquiries(ctx context.Context, actor platform.Actor) ([]EnquiryHistory, error) {
	var out []EnquiryHistory

	err := s.db.Actor(ctx, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT e.id, e.reference, coalesce(e.company, ''), e.status, e.message,
			       e.workspace_consent, p.id, coalesce(p.name, ''), e.created_at,
 b.answers,coalesce(b.revision,0),b.submitted_at IS NOT NULL
 FROM enquiries e LEFT JOIN project_briefs b ON b.enquiry_id=e.id AND b.user_id=$1
			  LEFT JOIN projects p ON p.enquiry_id = e.id
			 WHERE e.email_normalized IN (
			     SELECT i.email_normalized FROM identities i
			      WHERE i.user_id = $1 AND i.verified_at IS NOT NULL)
			 ORDER BY e.created_at DESC
			 LIMIT 50`, actor.UserID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var h EnquiryHistory
			if err := rows.Scan(&h.ID, &h.Reference, &h.Company, &h.Status, &h.Message,
				&h.Consented, &h.ProjectID, &h.Project, &h.CreatedAt, &h.Answers, &h.Revision, &h.Submitted); err != nil {
				return err
			}
			out = append(out, h)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}
