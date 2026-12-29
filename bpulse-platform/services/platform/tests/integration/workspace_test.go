package integration

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
)

// signInAs verifies a real sign-in link for one address and returns the
// authenticated test client state.
func signInAs(t *testing.T, a *testAPI, email, kind string) {
	t.Helper()

	if err := identity.NewService(db, cfg, a.mailer).RequestSignIn(
		t.Context(), email, kind, "10.8.0.1", "test"); err != nil {
		t.Fatalf("request sign-in: %v", err)
	}
	token := tokenFromMail(t, a.mailer.LastTo(email))

	resp, body := a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{
		"token": token,
		"kind":  kind,
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("verify = %d, body = %s", resp.StatusCode, body)
	}
}

func seedKnowledge(t *testing.T, orgID uuid.UUID, slug, title, status string) {
	t.Helper()

	var categoryID uuid.UUID
	if err := admin.QueryRow(t.Context(), `
		INSERT INTO knowledge_categories (organization_id, slug, title)
		VALUES ($1, $2, $3) RETURNING id`, orgID, slug, title).Scan(&categoryID); err != nil {
		t.Fatalf("seed category: %v", err)
	}

	if _, err := admin.Exec(t.Context(), `
		INSERT INTO knowledge_articles (category_id, organization_id, slug, title, summary, body, status, published_at)
		VALUES ($1, $2, $3, $4, 'A summary', 'A body', $5, now())`,
		categoryID, orgID, slug+"-article", "Article "+title, status); err != nil {
		t.Fatalf("seed article: %v", err)
	}
}

func TestKnowledgeIsScopedToTheOrganization(t *testing.T) {
	orgID := seedOrg(t, "Knowledge "+uuid.NewString()[:6])
	otherOrg := seedOrg(t, "Knowledge Other "+uuid.NewString()[:6])

	seedKnowledge(t, orgID, "getting-started", "Getting started", "published")
	seedKnowledge(t, orgID, "internal", "Internal draft", "draft")
	seedKnowledge(t, otherOrg, "elsewhere", "Elsewhere", "published")

	email := "knowledge-" + uuid.NewString()[:8] + "@example.com"
	userID := seedUser(t, email)
	addMembership(t, orgID, userID, "client")

	a := newTestAPI(t)
	signInAs(t, a, email, "client")

	resp, body := a.do(t, http.MethodGet, "/api/v1/knowledge", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("knowledge = %d, body = %s", resp.StatusCode, body)
	}

	var page struct {
		Categories []struct {
			Title    string `json:"title"`
			Articles []struct {
				Slug  string `json:"slug"`
				Title string `json:"title"`
			} `json:"articles"`
		} `json:"categories"`
	}
	if err := json.Unmarshal(body, &page); err != nil {
		t.Fatalf("decode: %v", err)
	}

	if len(page.Categories) != 2 {
		t.Fatalf("categories = %d, want 2 (this organization only)", len(page.Categories))
	}

	for _, category := range page.Categories {
		for _, article := range category.Articles {
			if article.Slug == "internal-article" {
				t.Fatal("a draft was returned to a client")
			}
			if article.Slug == "elsewhere-article" {
				t.Fatal("another organization's article was returned")
			}
		}
	}

	// A draft is invisible by slug as well as by list.
	resp, _ = a.do(t, http.MethodGet, "/api/v1/knowledge/internal-article", nil)
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("draft by slug = %d, want 404", resp.StatusCode)
	}
}

func TestOverviewAdvancesTheLastVisit(t *testing.T) {
	orgID := seedOrg(t, "Visit "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "VIS-"+uuid.NewString()[:6])
	email := "visit-" + uuid.NewString()[:8] + "@example.com"
	userID := seedUser(t, email)
	addMembership(t, orgID, userID, "client")
	addParticipant(t, projectID, orgID, userID, "stakeholder", "published")

	a := newTestAPI(t)
	signInAs(t, a, email, "client")

	var first struct {
		PreviousSeenAt *string `json:"previous_seen_at"`
		Projects       int     `json:"projects"`
	}
	resp, body := a.do(t, http.MethodGet, "/api/v1/workspace/overview", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("overview = %d, body = %s", resp.StatusCode, body)
	}
	if err := json.Unmarshal(body, &first); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if first.PreviousSeenAt != nil {
		t.Fatalf("first visit reported a previous visit of %v", *first.PreviousSeenAt)
	}
	if first.Projects != 1 {
		t.Fatalf("projects = %d, want 1", first.Projects)
	}

	// A second read must not advance the visit. Otherwise a reload hides
	// activity that arrived after the person opened the workspace.
	var again struct {
		PreviousSeenAt *string `json:"previous_seen_at"`
	}
	resp, body = a.do(t, http.MethodGet, "/api/v1/workspace/overview", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("second overview = %d, body = %s", resp.StatusCode, body)
	}
	if err := json.Unmarshal(body, &again); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if again.PreviousSeenAt != nil {
		t.Fatal("overview advanced the visit without an explicit visit")
	}

	resp, body = a.do(t, http.MethodPost, "/api/v1/workspace/visit", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("visit = %d, body = %s", resp.StatusCode, body)
	}

	if _, err := admin.Exec(t.Context(), `
		UPDATE users SET visit_started_at = now() - interval '31 minutes',
		                 last_seen_at = now() - interval '31 minutes'
		 WHERE id = $1`, userID); err != nil {
		t.Fatal(err)
	}

	resp, body = a.do(t, http.MethodPost, "/api/v1/workspace/visit", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("second visit = %d, body = %s", resp.StatusCode, body)
	}
	var second struct {
		PreviousSeenAt *string `json:"previous_seen_at"`
	}
	resp, body = a.do(t, http.MethodGet, "/api/v1/workspace/overview", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("overview after visit = %d, body = %s", resp.StatusCode, body)
	}
	if err := json.Unmarshal(body, &second); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if second.PreviousSeenAt == nil {
		t.Fatal("second visit did not report the first one")
	}
}

func TestProjectMembersFailClosed(t *testing.T) {
	orgID := seedOrg(t, "Members "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "MEM-"+uuid.NewString()[:6])

	email := "member-" + uuid.NewString()[:8] + "@example.com"
	userID := seedUser(t, email)
	addMembership(t, orgID, userID, "client")
	addParticipant(t, projectID, orgID, userID, "stakeholder", "published")

	outsiderEmail := "outsider-" + uuid.NewString()[:8] + "@example.com"
	outsiderID := seedUser(t, outsiderEmail)
	addMembership(t, orgID, outsiderID, "client")

	a := newTestAPI(t)
	signInAs(t, a, outsiderEmail, "client")

	// Same organization, no participation on the project.
	resp, body := a.do(t, http.MethodGet, "/api/v1/projects/"+projectID.String()+"/members", nil)
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("outsider members = %d, body = %s, want 404", resp.StatusCode, body)
	}

	// A participant sees the roster, with names resolved.
	signInAs(t, a, email, "client")
	resp, body = a.do(t, http.MethodGet, "/api/v1/projects/"+projectID.String()+"/members", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("participant members = %d, body = %s", resp.StatusCode, body)
	}

	var page struct {
		Members []struct {
			Name  string `json:"name"`
			Email string `json:"email"`
			Role  string `json:"role"`
		} `json:"members"`
	}
	if err := json.Unmarshal(body, &page); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(page.Members) != 1 {
		t.Fatalf("members = %d, want 1", len(page.Members))
	}
	// The name has to resolve. An empty name means the directory silently
	// fell back to something the caller cannot see.
	if page.Members[0].Name == "" || page.Members[0].Email == "" {
		t.Fatalf("member identity did not resolve: %+v", page.Members[0])
	}
}
