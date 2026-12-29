package api

import (
	"net/http"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// handleKnowledgeIndex returns the customer's knowledge, grouped by category.
// The query string filters on title, summary and body.
func (s *Server) handleKnowledgeIndex(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	if noOrg(w, orgID, map[string]any{"categories": []any{}}) {
		return
	}

	categories, err := s.knowledge.List(r.Context(), actorFor(sess), orgID, r.URL.Query().Get("q"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"categories": categories})
}

// handleKnowledgeArticle returns one article by slug.
func (s *Server) handleKnowledgeArticle(w http.ResponseWriter, r *http.Request, sess identity.Session) {
	orgID, err := s.resolveOrg(r.Context(), sess, r.URL.Query().Get("org"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}
	if orgID == uuid.Nil {
		platform.WriteProblem(w, platform.NotFound("article not found"))
		return
	}

	article, err := s.knowledge.Get(r.Context(), actorFor(sess), orgID, r.PathValue("slug"))
	if err != nil {
		platform.WriteErr(w, err)
		return
	}

	platform.WriteJSON(w, http.StatusOK, map[string]any{"article": article})
}
