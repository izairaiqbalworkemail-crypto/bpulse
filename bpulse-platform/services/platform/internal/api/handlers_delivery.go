package api

import (
	"context"
	"net/http"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/delivery"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// displayName resolves the caller's recorded name for attribution fields.
func (s *Server) displayName(ctx context.Context, userID uuid.UUID) string {
	name := ""
	_ = s.db.Auth(ctx, platform.Actor{UserID: userID}, func(ctx context.Context, tx pgx.Tx) error {
		_ = tx.QueryRow(ctx, `SELECT display_name FROM users WHERE id = $1`, userID).Scan(&name)
		return nil
	})
	return name
}

// handleListDeliverables returns a project's deliverables with full version
// and review history. Row-level security hides what the caller may not see.
func (s *Server) handleListDeliverables(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if noOrg(w, orgID, map[string]any{"deliverables": []any{}}) {
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	list, err := s.delivery.List(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"deliverables": list})
}

// handleReviewVersion records a client's verdict on one exact version.
func (s *Server) handleReviewVersion(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("deliverable not found"))
		return
	}
	deliverableID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown deliverable"))
		return
	}
	versionID, err := uuid.Parse(r.PathValue("versionId"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown version"))
		return
	}

	var in struct {
		Action   string `json:"action"`
		Note     string `json:"note"`
		Location string `json:"location"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	out, err := s.delivery.Review(r.Context(), actorFor(sess), delivery.ReviewInput{
		OrganizationID: orgID,
		DeliverableID:  deliverableID,
		VersionID:      versionID,
		Action:         in.Action,
		Note:           in.Note, Location: in.Location,
		ActorID:   sess.UserID,
		ActorName: s.displayName(r.Context(), sess.UserID),
		IP:        platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"deliverable": out})
}

// handleAdminCreateDeliverable starts a deliverable with version 1.
func (s *Server) handleAdminCreateDeliverable(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	var in struct {
		MilestoneID  *uuid.UUID `json:"milestone_id"`
		Title        string     `json:"title"`
		Summary      string     `json:"summary"`
		WhatChanged  string     `json:"what_changed"`
		DemoURL      string     `json:"demo_url"`
		EvidenceID   *uuid.UUID `json:"evidence_version_id"`
		TestingNotes string     `json:"testing_notes"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	out, err := s.delivery.Create(r.Context(), actorFor(sess), delivery.CreateInput{
		OrganizationID: orgID,
		ProjectID:      projectID,
		MilestoneID:    in.MilestoneID,
		Title:          in.Title,
		Summary:        in.Summary,
		WhatChanged:    in.WhatChanged,
		DemoURL:        in.DemoURL,
		TestingNotes:   in.TestingNotes, EvidenceID: in.EvidenceID,
		ActorID:   sess.UserID,
		ActorName: s.displayName(r.Context(), sess.UserID),
		IP:        platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, map[string]any{"deliverable": out})
}

// handleAdminSubmitVersion submits the next version for review.
func (s *Server) handleAdminSubmitVersion(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	deliverableID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown deliverable"))
		return
	}

	var in struct {
		WhatChanged  string     `json:"what_changed"`
		DemoURL      string     `json:"demo_url"`
		EvidenceID   *uuid.UUID `json:"evidence_version_id"`
		TestingNotes string     `json:"testing_notes"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	out, err := s.delivery.Submit(r.Context(), actorFor(sess), delivery.SubmitInput{
		OrganizationID: orgID,
		DeliverableID:  deliverableID,
		WhatChanged:    in.WhatChanged,
		DemoURL:        in.DemoURL,
		TestingNotes:   in.TestingNotes, EvidenceID: in.EvidenceID,
		ActorID:   sess.UserID,
		ActorName: s.displayName(r.Context(), sess.UserID),
		IP:        platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, map[string]any{"version": out})
}

// handleListDecisions returns the permanent project record.
func (s *Server) handleListDecisions(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if noOrg(w, orgID, map[string]any{"decisions": []any{}}) {
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	list, err := s.delivery.ListDecisions(r.Context(), actorFor(sess), orgID, projectID)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"decisions": list})
}

// handleAdminRecordDecision writes one decision into the project record.
func (s *Server) handleAdminRecordDecision(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	projectID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown project"))
		return
	}

	var in struct {
		delivery.DecisionDetails
		Title         string `json:"title"`
		Decision      string `json:"decision"`
		Reason        string `json:"reason"`
		Alternatives  string `json:"alternatives"`
		Implications  string `json:"implications"`
		DecidedByName string `json:"decided_by_name"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}

	decidedBy := in.DecidedByName
	if decidedBy == "" {
		decidedBy = s.displayName(r.Context(), sess.UserID)
	}

	out, err := s.delivery.RecordDecision(r.Context(), actorFor(sess), delivery.DecisionInput{
		DecisionDetails: in.DecisionDetails,
		OrganizationID:  orgID,
		ProjectID:       projectID,
		Title:           in.Title,
		Decision:        in.Decision,
		Reason:          in.Reason,
		Alternatives:    in.Alternatives,
		Implications:    in.Implications,
		DecidedByName:   decidedBy,
		ActorID:         sess.UserID,
		IP:              platform.ClientIP(r),
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, map[string]any{"decision": out})
}

func (s *Server) handleTransition(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	org, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil || org == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("organization not found"))
		return
	}
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.BadRequest("invalid_id", "unknown decision"))
		return
	}
	var in struct {
		State string `json:"state"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	if err := s.delivery.Transition(r.Context(), actorFor(sess), org, id, in.State); err != nil {
		platform.WriteErr(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
