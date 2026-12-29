package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// resendEvent is the normalized form of one provider event.
type resendEvent struct {
	ID         string
	Type       string
	ProviderID string
	Status     string
}

const maxWebhookBytes = 512 << 10

// verifyResend validates a Svix-signed Resend webhook.
//
// The signature covers `{svix-id}.{svix-timestamp}.{body}`, so a replayed
// body must reuse the original id and timestamp. The timestamp is checked
// against a five-minute window, which bounds replay to that window even if
// the secret leaks.
func (s *Server) verifyResend(r *http.Request) (resendEvent, error) {
	var out resendEvent

	secret := s.cfg.ResendWebhookSecret
	if secret == "" {
		// Not configured is not "accept everything".
		return out, errors.New("webhook secret is not configured")
	}

	msgID := r.Header.Get("svix-id")
	timestamp := r.Header.Get("svix-timestamp")
	signature := r.Header.Get("svix-signature")
	if msgID == "" || timestamp == "" || signature == "" {
		return out, errors.New("missing signature headers")
	}

	ts, err := strconv.ParseInt(timestamp, 10, 64)
	if err != nil {
		return out, errors.New("invalid timestamp")
	}
	if d := time.Since(time.Unix(ts, 0)); d > 5*time.Minute || d < -5*time.Minute {
		return out, errors.New("stale timestamp")
	}

	body, err := io.ReadAll(io.LimitReader(r.Body, maxWebhookBytes+1))
	if err != nil || len(body) > maxWebhookBytes {
		return out, errors.New("could not read body")
	}

	mac := hmac.New(sha256.New, webhookKey(secret))
	mac.Write([]byte(msgID + "." + timestamp + "." + string(body)))
	expected := base64.StdEncoding.EncodeToString(mac.Sum(nil))

	// The header may carry several signatures; any valid one is enough.
	valid := false
	for _, part := range strings.Fields(signature) {
		version, sig, ok := strings.Cut(part, ",")
		if !ok || version != "v1" {
			continue
		}
		if hmac.Equal([]byte(sig), []byte(expected)) {
			valid = true
			break
		}
	}
	if !valid {
		return out, errors.New("signature mismatch")
	}

	// Shape of a Resend event:
	//   {"type":"email.delivered","data":{"email_id":"...","to":[...]}}
	var parsed struct {
		Type string `json:"type"`
		Data struct {
			EmailID string `json:"email_id"`
		} `json:"data"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return out, errors.New("invalid event body")
	}

	out = resendEvent{
		ID:         msgID,
		Type:       parsed.Type,
		ProviderID: parsed.Data.EmailID,
		Status:     statusForEvent(parsed.Type),
	}
	return out, nil
}

// webhookKey accepts either a bare base64 secret or Svix's `whsec_` form.
func webhookKey(secret string) []byte {
	secret = strings.TrimPrefix(secret, "whsec_")
	if decoded, err := base64.StdEncoding.DecodeString(secret); err == nil {
		return decoded
	}
	return []byte(secret)
}

// statusForEvent maps provider vocabulary onto our delivery states.
// Anything unmapped is ignored rather than guessed.
func statusForEvent(eventType string) string {
	switch eventType {
	case "email.sent":
		return "accepted"
	case "email.delivered":
		return "delivered"
	case "email.delayed", "email.delivery_delayed":
		return "delayed"
	case "email.bounced":
		return "bounced"
	case "email.complained":
		return "complained"
	case "email.failed":
		return "failed"
	case "email.suppressed":
		return "suppressed"
	}
	return ""
}
