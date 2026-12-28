package identity

import (
	"strings"
	"testing"
	"time"
)

func TestSessionRoundTrip(t *testing.T) {
	secret := []byte("a-secret-that-is-at-least-32-bytes-long")
	claims := SessionClaims{
		SessionID: "01a2bf00-0000-7000-8000-000000000001",
		UserID:    "01a2bf00-0000-7000-8000-000000000002",
		Kind:      "client",
		ExpiresAt: time.Now().Add(time.Hour).Unix(),
	}

	token, err := SignSession(secret, claims)
	if err != nil {
		t.Fatalf("sign: %v", err)
	}

	got, err := ParseSession(secret, token)
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	if got.SessionID != claims.SessionID || got.UserID != claims.UserID || got.Kind != claims.Kind {
		t.Fatalf("claims did not round trip: %+v", got)
	}
}

func TestSessionRejectsTampering(t *testing.T) {
	secret := []byte("a-secret-that-is-at-least-32-bytes-long")
	token, err := SignSession(secret, SessionClaims{
		SessionID: "01a2bf00-0000-7000-8000-000000000001",
		UserID:    "01a2bf00-0000-7000-8000-000000000002",
		Kind:      "client",
		ExpiresAt: time.Now().Add(time.Hour).Unix(),
	})
	if err != nil {
		t.Fatal(err)
	}

	// Change the payload while keeping the signature.
	parts := strings.Split(token, ".")
	if len(parts) != 2 {
		t.Fatalf("unexpected token shape: %q", token)
	}
	tampered := parts[0] + "A" + "." + parts[1]
	if _, err := ParseSession(secret, tampered); err == nil {
		t.Fatal("a modified payload was accepted")
	}

	// Change the signature.
	flipped := parts[0] + "." + flipLast(parts[1])
	if _, err := ParseSession(secret, flipped); err == nil {
		t.Fatal("a modified signature was accepted")
	}
}

func TestSessionRejectsWrongSecret(t *testing.T) {
	token, err := SignSession([]byte("a-secret-that-is-at-least-32-bytes-long"), SessionClaims{
		SessionID: "01a2bf00-0000-7000-8000-000000000001",
		UserID:    "01a2bf00-0000-7000-8000-000000000002",
		Kind:      "client",
		ExpiresAt: time.Now().Add(time.Hour).Unix(),
	})
	if err != nil {
		t.Fatal(err)
	}

	if _, err := ParseSession([]byte("a-different-secret-of-32-bytes!!"), token); err == nil {
		t.Fatal("a token signed with another secret was accepted")
	}
}

func TestSessionRejectsExpired(t *testing.T) {
	secret := []byte("a-secret-that-is-at-least-32-bytes-long")
	token, err := SignSession(secret, SessionClaims{
		SessionID: "01a2bf00-0000-7000-8000-000000000001",
		UserID:    "01a2bf00-0000-7000-8000-000000000002",
		Kind:      "client",
		ExpiresAt: time.Now().Add(-time.Minute).Unix(),
	})
	if err != nil {
		t.Fatal(err)
	}

	if _, err := ParseSession(secret, token); err == nil {
		t.Fatal("an expired token was accepted")
	}
}

func TestDigestIsStableAndNotReversible(t *testing.T) {
	a := DigestToken("same-token")
	b := DigestToken("same-token")
	if a != b {
		t.Fatal("digest is not deterministic")
	}
	if a == "same-token" {
		t.Fatal("digest returned the input")
	}
	if DigestToken("other-token") == a {
		t.Fatal("different tokens produced the same digest")
	}
	if len(a) != 64 {
		t.Fatalf("digest length = %d, want 64 hex characters", len(a))
	}
}

func TestRandomTokenIsUniqueAndLongEnough(t *testing.T) {
	seen := map[string]bool{}
	for i := 0; i < 200; i++ {
		tok, err := RandomToken()
		if err != nil {
			t.Fatalf("token: %v", err)
		}
		if len(tok) < 40 {
			t.Fatalf("token too short: %d", len(tok))
		}
		if seen[tok] {
			t.Fatal("duplicate token generated")
		}
		seen[tok] = true
	}
}

func TestNormalizeEmail(t *testing.T) {
	cases := map[string]string{
		"  Ana@Example.COM ": "ana@example.com",
		"ana@example.com":    "ana@example.com",
	}
	for input, want := range cases {
		got, err := NormalizeEmail(input)
		if err != nil {
			t.Fatalf("normalize %q: %v", input, err)
		}
		if got != want {
			t.Fatalf("normalize %q = %q, want %q", input, got, want)
		}
	}

	for _, bad := range []string{"", "not-an-email", "a@b", strings.Repeat("a", 300) + "@example.com"} {
		if _, err := NormalizeEmail(bad); err == nil {
			t.Fatalf("normalize accepted %q", bad)
		}
	}
}

func flipLast(s string) string {
	if s == "" {
		return "A"
	}
	last := s[len(s)-1]
	if last == 'A' {
		last = 'B'
	} else {
		last = 'A'
	}
	return s[:len(s)-1] + string(last)
}
