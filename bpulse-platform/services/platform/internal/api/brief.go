package api

import (
	"context"
	"encoding/json"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"net/http"
	"strings"
)

func (s *Server) handleBrief(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil || sess.Kind != "client" {
		platform.WriteProblem(w, platform.NotFound("enquiry not found"))
		return
	}
	var in struct {
		Answers  map[string]string `json:"answers"`
		Revision int               `json:"revision"`
		Submit   bool              `json:"submit"`
	}
	if err := platform.DecodeJSON(r, &in); err != nil {
		platform.WriteErr(w, err)
		return
	}
	for field, value := range in.Answers {
		switch field {
		case "vision", "objectives", "audience", "technology", "requirements", "documentation", "stakeholders", "expectations":
		default:
			platform.WriteProblem(w, platform.BadRequest("unknown_field", "unknown brief field"))
			return
		}
		if len([]rune(value)) > 2500 {
			platform.WriteProblem(w, platform.BadRequest("too_long", "use up to 2500 characters per answer"))
			return
		}
	}
	if in.Answers == nil || in.Revision < 0 || (in.Submit && strings.TrimSpace(in.Answers["vision"]) == "") {
		platform.WriteProblem(w, platform.BadRequest("invalid_brief", "add a product vision before sharing"))
		return
	}
	answers, err := json.Marshal(in.Answers)
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	var revision int
	err = s.db.Actor(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		var ok bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT FROM enquiries e JOIN identities i ON i.email_normalized=e.email_normalized
 WHERE e.id=$1 AND e.workspace_consent AND e.status IN ('received','triaged','assessing','proposal')
 AND i.user_id=$2 AND i.verified_at IS NOT NULL)`, id, sess.UserID).Scan(&ok); err != nil {
			return err
		}
		if !ok {
			return platform.NotFound("enquiry not found")
		}
		var err error
		if in.Revision == 0 {
			err = tx.QueryRow(ctx, `INSERT INTO project_briefs(enquiry_id,user_id,answers,submitted_at)
 VALUES($1,$2,$3,CASE WHEN $4 THEN now() END) ON CONFLICT DO NOTHING RETURNING revision`,
				id, sess.UserID, string(answers), in.Submit).Scan(&revision)
		} else {
			err = tx.QueryRow(ctx, `UPDATE project_briefs SET answers=$3,revision=revision+1,updated_at=now(),submitted_at=CASE WHEN $4 THEN now() END
 WHERE enquiry_id=$1 AND user_id=$2 AND revision=$5 AND submitted_at IS NULL RETURNING revision`,
				id, sess.UserID, string(answers), in.Submit, in.Revision).Scan(&revision)
		}
		if err == pgx.ErrNoRows {
			return platform.Conflict("stale_brief", "the brief changed or was already shared. Reload before editing")
		}
		return err
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, 200, map[string]any{"revision": revision, "submitted": in.Submit})
}

func (s *Server) handleAssess(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	id, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		platform.WriteProblem(w, platform.NotFound("enquiry not found"))
		return
	}
	err = s.db.Staff(r.Context(), actorFor(sess), func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `UPDATE enquiries SET status='assessing',updated_at=now() WHERE id=$1 AND status IN ('received','triaged')`, id)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return platform.Conflict("assessment_unavailable", "reload to see the current stage")
		}
		return nil
	})
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	platform.WriteJSON(w, 200, map[string]string{"status": "assessing"})
}
