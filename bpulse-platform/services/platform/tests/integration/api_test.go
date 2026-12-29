package integration

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/api"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/delivery"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/handover"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/knowledge"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/projects"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

var (
	sharedStoreOnce sync.Once
	sharedStoreVal  *storage.Local
)

// sharedStore is one object store for the whole test process: two API
// instances in one test must see the same bytes, exactly like two API
// replicas sharing a bucket in production.
func sharedStore(t *testing.T) *storage.Local {
	t.Helper()
	sharedStoreOnce.Do(func() {
		dir, err := os.MkdirTemp("", "bpulse-store-*")
		if err != nil {
			t.Fatalf("storage dir: %v", err)
		}
		sharedStoreVal, err = storage.NewLocal(dir)
		if err != nil {
			t.Fatalf("storage: %v", err)
		}
	})
	return sharedStoreVal
}

type testAPI struct {
	server *httptest.Server
	mailer *platform.CaptureMailer
	client *http.Client
	docs   *documents.Service
}

func newTestAPI(t *testing.T) *testAPI {
	t.Helper()

	cfg.SessionCookie = "bpulse_test"
	cfg.BaseURL = "http://example.test"

	mailer := &platform.CaptureMailer{}
	ident := identity.NewService(db, cfg, mailer)
	in := intake.NewService(db, cfg, mailer)
	msg := messaging.NewService(db, nil)
	emailer := notifications.NewEmailer(db, mailer, cfg)
	relay := notifications.NewRelay(db)
	projectService := projects.NewService(db, mailer, cfg.BaseURL)
	knowledgeService := knowledge.NewService(db)
	deliveryService := delivery.NewService(db)
	documentService := documents.NewService(db, sharedStore(t))
	handoverService := handover.NewService(db)

	srv := api.New(cfg, nil, db, ident, in, msg, nil, emailer, relay, projectService, knowledgeService, deliveryService, documentService, handoverService)
	server := httptest.NewServer(srv.Handler())
	t.Cleanup(server.Close)

	jar, err := cookiejar.New(nil)
	if err != nil {
		t.Fatalf("cookie jar: %v", err)
	}

	return &testAPI{
		server: server,
		mailer: mailer,
		client: &http.Client{Jar: jar},
		docs:   documentService,
	}
}

func (a *testAPI) do(t *testing.T, method, path string, body any) (*http.Response, []byte) {
	t.Helper()

	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			t.Fatalf("encode: %v", err)
		}
		reader = bytes.NewReader(raw)
	}

	req, err := http.NewRequest(method, a.server.URL+path, reader)
	if err != nil {
		t.Fatalf("request: %v", err)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}

	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatalf("do: %v", err)
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read: %v", err)
	}
	return resp, raw
}

func TestPublicEnquiryDoesNotAuthenticate(t *testing.T) {
	a := newTestAPI(t)
	email := "http-enquiry-" + uuid.NewString()[:8] + "@example.com"

	resp, body := a.do(t, http.MethodPost, "/api/v1/enquiries", map[string]any{
		"name":    "HTTP Enquiry",
		"email":   email,
		"message": "We need help scoping a client portal for our booking product.",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("status = %d, body = %s", resp.StatusCode, body)
	}

	var out struct {
		Reference string `json:"reference"`
	}
	if err := json.Unmarshal(body, &out); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if out.Reference == "" {
		t.Fatal("no reference in the response")
	}

	// The enquiry response never sets a session cookie.
	resp2, _ := a.do(t, http.MethodGet, "/api/v1/auth/session", nil)
	if resp2.StatusCode != http.StatusUnauthorized {
		t.Fatalf("session after enquiry = %d, want 401", resp2.StatusCode)
	}
}

func TestFullSignInAndWorkspaceFlow(t *testing.T) {
	a := newTestAPI(t)
	email := "http-flow-" + uuid.NewString()[:8] + "@example.com"

	// Enquire with consent, which creates a pending registration and mails a
	// single-use link.
	resp, body := a.do(t, http.MethodPost, "/api/v1/enquiries", map[string]any{
		"name":              "HTTP Flow",
		"email":             email,
		"message":           "Please help us plan a rebuild of our client portal.",
		"workspace_consent": true,
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("enquiry status = %d, body = %s", resp.StatusCode, body)
	}

	token := tokenFromMail(t, a.mailer.LastTo(email))

	// A GET must never redeem the token. The endpoint does not exist, which
	// is the strongest form of that rule.
	resp, _ = a.do(t, http.MethodGet, "/api/v1/auth/verify?token="+url.QueryEscape(token), nil)
	if resp.StatusCode == http.StatusOK {
		t.Fatal("a GET redeemed the sign-in token")
	}

	resp, body = a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{
		"token": token,
		"kind":  "client",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("verify status = %d, body = %s", resp.StatusCode, body)
	}

	// The token is single use.
	resp, _ = a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{
		"token": token,
		"kind":  "client",
	})
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("second verify = %d, want 401", resp.StatusCode)
	}

	resp, body = a.do(t, http.MethodGet, "/api/v1/auth/session", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("session = %d, body = %s", resp.StatusCode, body)
	}

	resp, body = a.do(t, http.MethodGet, "/api/v1/workspace/overview", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("overview = %d, body = %s", resp.StatusCode, body)
	}
}

func TestCrossSiteMutationIsRejected(t *testing.T) {
	a := newTestAPI(t)

	req, err := http.NewRequest(http.MethodPost, a.server.URL+"/api/v1/enquiries",
		strings.NewReader(`{"name":"x","email":"x@example.com","message":"cross site attempt here"}`))
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "https://evil.example")

	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("cross-site POST = %d, want 403", resp.StatusCode)
	}
}

func TestStaffRoutesRequireStaff(t *testing.T) {
	a := newTestAPI(t)

	// Anonymous.
	resp, _ := a.do(t, http.MethodGet, "/api/v1/admin/overview", nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("anonymous admin = %d, want 401", resp.StatusCode)
	}

	// Authenticated as a client, not staff.
	email := "client-admin-" + uuid.NewString()[:8] + "@example.com"
	seedUser(t, email)
	if err := identity.NewService(db, cfg, a.mailer).RequestSignIn(
		t.Context(), email, "client", "10.9.0.1", "test"); err != nil {
		t.Fatalf("request: %v", err)
	}
	token := tokenFromMail(t, a.mailer.LastTo(email))
	if resp, body := a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{"token": token}); resp.StatusCode != http.StatusOK {
		t.Fatalf("verify = %d, body = %s", resp.StatusCode, body)
	}

	resp, _ = a.do(t, http.MethodGet, "/api/v1/admin/overview", nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("client admin = %d, want 403", resp.StatusCode)
	}
}

// TestClientWithMembershipSeesTheirWorkspace is the regression for a real
// production bug: resolving the request's organization reads
// organization_memberships, which is tenant-scoped. With no tenant set yet the
// query returned nothing, so every authenticated client request failed.
func TestClientWithMembershipSeesTheirWorkspace(t *testing.T) {
	orgID := seedOrg(t, "API Member "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "API-"+uuid.NewString()[:6])
	email := "api-member-" + uuid.NewString()[:8] + "@example.com"
	userID := seedUser(t, email)
	addMembership(t, orgID, userID, "client")
	addParticipant(t, projectID, orgID, userID, "stakeholder", "published")

	a := newTestAPI(t)

	if err := identity.NewService(db, cfg, a.mailer).RequestSignIn(
		t.Context(), email, "client", "10.8.0.1", "test"); err != nil {
		t.Fatalf("request sign-in: %v", err)
	}
	token := tokenFromMail(t, a.mailer.LastTo(email))

	if resp, body := a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{"token": token}); resp.StatusCode != http.StatusOK {
		t.Fatalf("verify = %d, body = %s", resp.StatusCode, body)
	}

	// The organization must resolve without a tenant context being set first.
	resp, body := a.do(t, http.MethodGet, "/api/v1/workspace/overview", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("overview = %d, body = %s", resp.StatusCode, body)
	}

	var overview struct {
		Projects int `json:"projects"`
	}
	if err := json.Unmarshal(body, &overview); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if overview.Projects != 1 {
		t.Fatalf("overview reported %d projects, want 1", overview.Projects)
	}
}

func TestHealthEndpointsAreOpen(t *testing.T) {
	a := newTestAPI(t)

	for _, path := range []string{"/healthz", "/readyz"} {
		resp, body := a.do(t, http.MethodGet, path, nil)
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("%s = %d, body = %s", path, resp.StatusCode, body)
		}
	}
}
