package api

import (
	"context"
	"crypto/hmac"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/relay"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

const relayEnquiryPath = "/api/v1/integrations/relay/v1/enquiries"

// handleRelayEnquiry accepts a qualified Relay enquiry when contract v1 is
// enabled. The route is absent from the public surface while the adapter is
// disabled: missing contract or credentials returns 404.
func (s *Server) handleRelayEnquiry(w http.ResponseWriter, r *http.Request) {
	if !s.cfg.RelayEnabled() {
		platform.WriteProblem(w, platform.NotFound("not found"))
		return
	}
	body, err := io.ReadAll(io.LimitReader(r.Body, 32<<10))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_body", "could not read the request"))
		return
	}
	if !verifyRelay(s.cfg.RelaySecret, r.Method, relayEnquiryPath, s.cfg.RelayKey, r.Header.Get("x-timestamp"), r.Header.Get("x-signature"), body, time.Now()) {
		platform.WriteProblem(w, platform.Unauthorized("integration signature rejected"))
		return
	}
	if r.Header.Get("x-integration") != s.cfg.RelayKey {
		platform.WriteProblem(w, platform.Unauthorized("integration signature rejected"))
		return
	}

	var in struct {
		EventID      string `json:"event_id"`
		Name         string `json:"name"`
		Email        string `json:"email"`
		Company      string `json:"company"`
		Message      string `json:"message"`
		Campaign     string `json:"campaign"`
		LandingPath  string `json:"landing_path"`
		ReferrerHost string `json:"referrer_host"`
	}
	if err := json.Unmarshal(body, &in); err != nil || strings.TrimSpace(in.EventID) == "" {
		platform.WriteProblem(w, platform.BadRequest("invalid_event", "event_id is required"))
		return
	}

	var existing string
	err = s.db.StaffSystem(r.Context(), func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `
			SELECT coalesce(payload->>'reference', '')
			  FROM inbound_events
			 WHERE provider = 'relay' AND event_key = $1 AND status = 'processed'`, in.EventID).Scan(&existing)
	})
	if err == nil && existing != "" {
		platform.WriteJSON(w, http.StatusOK, map[string]any{"reference": existing, "duplicate": true})
		return
	}

	enquiry, err := s.intake.CreateEnquiry(r.Context(), intake.EnquiryInput{
		Name: in.Name, Email: in.Email, Company: in.Company, Message: in.Message,
		Source: "relay", Campaign: in.Campaign, LandingPath: in.LandingPath, ReferrerHost: in.ReferrerHost,
		IP: platform.ClientIP(r), UserAgent: r.UserAgent(),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	_ = s.db.StaffSystem(r.Context(), func(ctx context.Context, tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			INSERT INTO inbound_events (provider, event_key, event_type, payload, status, processed_at)
			VALUES ('relay', $1, 'enquiry.qualified', jsonb_build_object('reference', $2::text, 'enquiry_id', $3::text), 'processed', now())
			ON CONFLICT (provider, event_key) DO NOTHING`,
			in.EventID, enquiry.Reference, enquiry.ID.String())
		return err
	})

	platform.WriteJSON(w, http.StatusCreated, map[string]any{
		"reference": enquiry.Reference,
		"status":    enquiry.Status,
	})
}

func (s *Server) handleKeptReconcile(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	if !s.cfg.KeptEnabled() || s.kept == nil {
		platform.WriteProblem(w, platform.Conflict("kept_disabled", "Kept is not configured"))
		return
	}
	updated, err := s.kept.Reconcile(r.Context())
	if err != nil {
		platform.WriteProblem(w, platform.Conflict("kept_unavailable", "Kept did not return a usable projection"))
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"updated": updated})
}

func verifyRelay(secret, method, path, key, timestamp, signature string, body []byte, now time.Time) bool {
	ts, err := strconv.ParseInt(timestamp, 10, 64)
	if err != nil {
		return false
	}
	when := time.Unix(ts, 0)
	if now.Sub(when) > 5*time.Minute || when.Sub(now) > 5*time.Minute {
		return false
	}
	want := relay.Sign(secret, method, path, key, timestamp, body)
	got, err := hex.DecodeString(signature)
	if err != nil {
		return false
	}
	sum, err := hex.DecodeString(want)
	if err != nil {
		return false
	}
	return hmac.Equal(got, sum)
}
