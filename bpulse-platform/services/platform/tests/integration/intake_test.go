package integration

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/consent"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

func newIntake(t *testing.T) (*intake.Service, *platform.CaptureMailer) {
	t.Helper()
	mailer := &platform.CaptureMailer{}
	return intake.NewService(db, cfg, mailer), mailer
}

// TestEnquiryWithoutConsentCreatesNoAccount is the rule the whole intake
// design rests on: an enquiry is not an account.
func TestEnquiryWithoutConsentCreatesNoAccount(t *testing.T) {
	svc, mailer := newIntake(t)
	email := "plain-" + uuid.NewString()[:8] + "@example.com"

	out, err := svc.CreateEnquiry(context.Background(), intake.EnquiryInput{
		Name:    "No Consent",
		Email:   email,
		Message: "We would like to talk about rebuilding our booking flow.",
		Source:  "website",
		IP:      "10.1.0.1",
	})
	if err != nil {
		t.Fatalf("create enquiry: %v", err)
	}
	if out.Reference == "" {
		t.Fatal("no reference returned")
	}
	if out.WorkspaceConsent {
		t.Fatal("workspace consent was recorded without being given")
	}

	var identities, pending, mailCount int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM identities WHERE email_normalized = $1`, email).Scan(&identities); err != nil {
		t.Fatal(err)
	}
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM pending_registrations WHERE email_normalized = $1`, email).Scan(&pending); err != nil {
		t.Fatal(err)
	}
	for _, m := range mailer.Sent {
		if m.To == email {
			mailCount++
		}
	}

	if identities != 0 {
		t.Fatalf("an identity was created without consent (%d)", identities)
	}
	if pending != 0 {
		t.Fatalf("a pending registration was created without consent (%d)", pending)
	}
	if mailCount != 0 {
		t.Fatalf("%d sign-in emails were sent without consent", mailCount)
	}

	// The refusal is still evidence.
	var granted bool
	if err := admin.QueryRow(context.Background(), `
		SELECT granted FROM consent_records
		 WHERE subject_type = 'enquiry' AND subject_id = $1 AND purpose = 'workspace_access'
		 ORDER BY recorded_at DESC LIMIT 1`, out.ID).Scan(&granted); err != nil {
		t.Fatalf("consent record missing: %v", err)
	}
	if granted {
		t.Fatal("the refusal was recorded as a grant")
	}
}

// TestEnquiryWithConsentCreatesPendingRegistration proves the atomic path:
// enquiry, consent evidence, unverified identity and pending registration all
// land together, and the account is not active until verification.
func TestEnquiryWithConsentCreatesPendingRegistration(t *testing.T) {
	svc, mailer := newIntake(t)
	email := "consent-" + uuid.NewString()[:8] + "@example.com"

	out, err := svc.CreateEnquiry(context.Background(), intake.EnquiryInput{
		Name:             "With Consent",
		Email:            email,
		Message:          "Please help us scope a new client portal for our booking product.",
		WorkspaceConsent: true,
		IP:               "10.1.0.2",
	})
	if err != nil {
		t.Fatalf("create enquiry: %v", err)
	}
	if !out.WorkspaceConsent {
		t.Fatal("consent was not recorded on the enquiry")
	}

	var (
		userID     uuid.UUID
		verifiedAt *time.Time
		userStatus string
	)
	if err := admin.QueryRow(context.Background(), `
		SELECT i.user_id, i.verified_at, u.status
		  FROM identities i JOIN users u ON u.id = i.user_id
		 WHERE i.email_normalized = $1`, email).Scan(&userID, &verifiedAt, &userStatus); err != nil {
		t.Fatalf("identity missing: %v", err)
	}
	if verifiedAt != nil {
		t.Fatal("identity was verified before the address was proven")
	}
	if userStatus != "pending" {
		t.Fatalf("user status = %q, want pending", userStatus)
	}

	var pendingStatus string
	if err := admin.QueryRow(context.Background(), `
		SELECT status FROM pending_registrations WHERE email_normalized = $1`, email).Scan(&pendingStatus); err != nil {
		t.Fatalf("pending registration missing: %v", err)
	}
	if pendingStatus != "awaiting_verification" {
		t.Fatalf("pending status = %q", pendingStatus)
	}

	var credentials int
	if err := admin.QueryRow(context.Background(), `
		SELECT count(*) FROM credentials c
		 WHERE c.identity_id = (SELECT id FROM identities WHERE email_normalized = $1)`, email).Scan(&credentials); err != nil {
		t.Fatal(err)
	}
	if credentials != 1 {
		t.Fatalf("credentials = %d, want 1", credentials)
	}

	if mailer.LastTo(email) == nil {
		t.Fatal("no verification link was sent")
	}

	// Consent evidence names the exact terms version.
	var version string
	if err := admin.QueryRow(context.Background(), `
		SELECT document_version FROM consent_records
		 WHERE subject_type = 'enquiry' AND subject_id = $1 AND purpose = 'workspace_access'
		 ORDER BY recorded_at DESC LIMIT 1`, out.ID).Scan(&version); err != nil {
		t.Fatal(err)
	}
	if version != intake.TermsVersion {
		t.Fatalf("consent recorded against terms %q, want %q", version, intake.TermsVersion)
	}
}

// TestMarketingConsentIsSeparate proves the optional marketing box does not
// imply workspace access and vice versa.
func TestMarketingConsentIsSeparate(t *testing.T) {
	svc, _ := newIntake(t)
	email := "marketing-" + uuid.NewString()[:8] + "@example.com"

	out, err := svc.CreateEnquiry(context.Background(), intake.EnquiryInput{
		Name:             "Marketing Only",
		Email:            email,
		Message:          "Send me the occasional product note, please.",
		WorkspaceConsent: false,
		MarketingConsent: true,
		IP:               "10.1.0.3",
	})
	if err != nil {
		t.Fatalf("create enquiry: %v", err)
	}

	var identities int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM identities WHERE email_normalized = $1`, email).Scan(&identities); err != nil {
		t.Fatal(err)
	}
	if identities != 0 {
		t.Fatal("marketing consent created an account")
	}

	ctx := context.Background()
	if err := db.Auth(ctx, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		workspace, err := consent.Granted(ctx, tx, "enquiry", out.ID, consent.PurposeWorkspaceAccess)
		if err != nil {
			return err
		}
		marketing, err := consent.Granted(ctx, tx, "enquiry", out.ID, consent.PurposeMarketing)
		if err != nil {
			return err
		}
		if workspace {
			t.Error("workspace access was granted when only marketing consent was given")
		}
		if !marketing {
			t.Error("marketing consent was not recorded")
		}
		return nil
	}); err != nil {
		t.Fatalf("read consent: %v", err)
	}
}
