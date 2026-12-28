package api

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"strconv"
	"testing"
	"time"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

func signedRequest(t *testing.T, secret, body, msgID string, ts time.Time) *http.Request {
	t.Helper()

	req, err := http.NewRequest(http.MethodPost, "/api/v1/webhooks/resend", bytes.NewReader([]byte(body)))
	if err != nil {
		t.Fatal(err)
	}

	mac := hmac.New(sha256.New, webhookKey(secret))
	mac.Write([]byte(msgID + "." + strconv.FormatInt(ts.Unix(), 10) + "." + body))
	sig := base64.StdEncoding.EncodeToString(mac.Sum(nil))

	req.Header.Set("svix-id", msgID)
	req.Header.Set("svix-timestamp", strconv.FormatInt(ts.Unix(), 10))
	req.Header.Set("svix-signature", "v1,"+sig)
	return req
}

func TestWebhookAcceptsValidSignature(t *testing.T) {
	secret := "whsec-" + base64.StdEncoding.EncodeToString([]byte("0123456789abcdef0123456789abcdef"))
	srv := &Server{cfg: platform.Config{ResendWebhookSecret: secret}}

	body := `{"type":"email.delivered","data":{"email_id":"msg_123"}}`
	req := signedRequest(t, secret, body, "msg_1", time.Now())

	event, err := srv.verifyResend(req)
	if err != nil {
		t.Fatalf("verify: %v", err)
	}
	if event.ProviderID != "msg_123" {
		t.Fatalf("provider id = %q", event.ProviderID)
	}
	if event.Status != "delivered" {
		t.Fatalf("status = %q, want delivered", event.Status)
	}
}

func TestWebhookRejectsTamperedBody(t *testing.T) {
	secret := "whsec-" + base64.StdEncoding.EncodeToString([]byte("0123456789abcdef0123456789abcdef"))
	srv := &Server{cfg: platform.Config{ResendWebhookSecret: secret}}

	req := signedRequest(t, secret, `{"type":"email.delivered","data":{"email_id":"msg_123"}}`, "msg_1", time.Now())
	// Re-sign nothing: swap the body after signing.
	req.Body = http.NoBody
	req.ContentLength = 0

	if _, err := srv.verifyResend(req); err == nil {
		t.Fatal("a tampered body was accepted")
	}
}

func TestWebhookRejectsStaleTimestamp(t *testing.T) {
	secret := "whsec-" + base64.StdEncoding.EncodeToString([]byte("0123456789abcdef0123456789abcdef"))
	srv := &Server{cfg: platform.Config{ResendWebhookSecret: secret}}

	body := `{"type":"email.delivered","data":{"email_id":"msg_123"}}`
	req := signedRequest(t, secret, body, "msg_1", time.Now().Add(-10*time.Minute))

	if _, err := srv.verifyResend(req); err == nil {
		t.Fatal("a stale timestamp was accepted")
	}
}

func TestWebhookFailsClosedWithoutSecret(t *testing.T) {
	srv := &Server{cfg: platform.Config{}}

	body := `{"type":"email.delivered","data":{"email_id":"msg_123"}}`
	req := signedRequest(t, "anything", body, "msg_1", time.Now())

	if _, err := srv.verifyResend(req); err == nil {
		t.Fatal("the webhook accepted an event with no secret configured")
	}
}

func TestStatusForEvent(t *testing.T) {
	cases := map[string]string{
		"email.sent":       "accepted",
		"email.delivered":  "delivered",
		"email.delayed":    "delayed",
		"email.bounced":    "bounced",
		"email.complained": "complained",
		"email.failed":     "failed",
		"email.suppressed": "suppressed",
		"email.unknown":    "",
	}
	for event, want := range cases {
		if got := statusForEvent(event); got != want {
			t.Fatalf("statusForEvent(%q) = %q, want %q", event, got, want)
		}
	}
}

func TestWebhookKeyHandlesBothForms(t *testing.T) {
	raw := []byte("0123456789abcdef0123456789abcdef")
	encoded := base64.StdEncoding.EncodeToString(raw)

	if got := string(webhookKey(encoded)); got != string(raw) {
		t.Fatal("a bare base64 secret was not decoded")
	}
	if got := string(webhookKey("whsec_" + encoded)); got != string(raw) {
		t.Fatal("a whsec_ secret was not decoded")
	}
}
