package integration

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// tokenFromMail pulls the single-use token out of a captured message. It is
// deliberately strict: if the link changes shape, the test fails rather than
// silently skipping the assertion.
func tokenFromMail(t *testing.T, m *platform.Mail) string {
	t.Helper()
	if m == nil {
		t.Fatal("no mail was captured")
	}
	const marker = "token="
	idx := strings.Index(m.Text, marker)
	if idx < 0 {
		t.Fatalf("mail body has no token: %q", m.Text)
	}
	rest := m.Text[idx+len(marker):]
	end := strings.IndexAny(rest, "& \n\r\t)")
	if end < 0 {
		end = len(rest)
	}
	token := rest[:end]
	if len(token) < 20 {
		t.Fatalf("token looks too short: %q", token)
	}
	return token
}

func TestIdentitySignInIsSingleUse(t *testing.T) {
	mailer := &platform.CaptureMailer{}
	svc := identity.NewService(db, cfg, mailer)

	email := "signin-" + uuid.NewString()[:8] + "@example.com"
	seedUser(t, email)

	ctx := context.Background()
	if err := svc.RequestSignIn(ctx, email, "client", "10.0.0.1", "test"); err != nil {
		t.Fatalf("request sign-in: %v", err)
	}

	token := tokenFromMail(t, mailer.LastTo(email))

	sessionToken, expires, err := svc.Verify(ctx, token, "client", "10.0.0.1", "test")
	if err != nil {
		t.Fatalf("verify: %v", err)
	}
	if !expires.After(time.Now()) {
		t.Fatal("session expiry is not in the future")
	}

	// The same credential must not work twice.
	if _, _, err := svc.Verify(ctx, token, "client", "10.0.0.1", "test"); err == nil {
		t.Fatal("credential was redeemed twice")
	}

	// The session it produced is valid.
	sess, err := svc.Authenticate(ctx, sessionToken)
	if err != nil {
		t.Fatalf("authenticate: %v", err)
	}
	if sess.Kind != "client" {
		t.Fatalf("session kind = %q, want client", sess.Kind)
	}

	// Revocation ends it.
	if err := svc.Revoke(ctx, sess.UserID, sess.ID); err != nil {
		t.Fatalf("revoke: %v", err)
	}
	if _, err := svc.Authenticate(ctx, sessionToken); err == nil {
		t.Fatal("revoked session still authenticated")
	}
}

func TestIdentityDoesNotRevealAccountExistence(t *testing.T) {
	mailer := &platform.CaptureMailer{}
	svc := identity.NewService(db, cfg, mailer)

	ctx := context.Background()
	unknown := "nobody-" + uuid.NewString()[:8] + "@example.com"

	// The call must succeed and must not send anything.
	if err := svc.RequestSignIn(ctx, unknown, "client", "10.0.0.2", "test"); err != nil {
		t.Fatalf("unknown address returned an error: %v", err)
	}
	if mailer.LastTo(unknown) != nil {
		t.Fatal("a sign-in link was sent to an address with no account")
	}
}

func TestIdentityRejectsTamperedSession(t *testing.T) {
	mailer := &platform.CaptureMailer{}
	svc := identity.NewService(db, cfg, mailer)

	email := "tamper-" + uuid.NewString()[:8] + "@example.com"
	seedUser(t, email)

	ctx := context.Background()
	if err := svc.RequestSignIn(ctx, email, "client", "10.0.0.3", "test"); err != nil {
		t.Fatalf("request: %v", err)
	}
	token := tokenFromMail(t, mailer.LastTo(email))
	sessionToken, _, err := svc.Verify(ctx, token, "client", "10.0.0.3", "test")
	if err != nil {
		t.Fatalf("verify: %v", err)
	}

	// Flip the last character of the signature.
	tampered := sessionToken[:len(sessionToken)-1] + string(flip(sessionToken[len(sessionToken)-1]))
	if _, err := svc.Authenticate(ctx, tampered); err == nil {
		t.Fatal("a tampered session authenticated")
	}
}

func TestIdentityRejectsUnknownToken(t *testing.T) {
	svc := identity.NewService(db, cfg, &platform.CaptureMailer{})
	if _, _, err := svc.Verify(context.Background(), "not-a-real-token", "client", "10.0.0.4", "test"); err == nil {
		t.Fatal("an unknown token was accepted")
	}
}

func TestStaffRequireAllowlist(t *testing.T) {
	mailer := &platform.CaptureMailer{}
	svc := identity.NewService(db, cfg, mailer)

	// Not on the allowlist: no mail, no error.
	other := "other-staff-" + uuid.NewString()[:8] + "@example.com"
	seedUser(t, other)
	if err := svc.RequestSignIn(context.Background(), other, "staff", "10.0.0.5", "test"); err != nil {
		t.Fatalf("request: %v", err)
	}
	if mailer.LastTo(other) != nil {
		t.Fatal("a staff link was sent to an address outside the allowlist")
	}

	// On the allowlist: mail is sent.
	allowed := "staff@example.com"
	ensureStaffUser(t, seedOrg(t, "Staff sign-in"))
	if err := svc.RequestSignIn(context.Background(), allowed, "staff", "10.0.0.6", "test"); err != nil {
		t.Fatalf("request: %v", err)
	}
	if mailer.LastTo(allowed) == nil {
		t.Fatal("no staff link was sent to an allowlisted address")
	}
}

func flip(b byte) byte {
	if b == 'A' {
		return 'B'
	}
	return 'A'
}
