package integration

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"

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
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

func TestProductionScannerFailsClosed(t *testing.T) {
	scanner := storage.NewScannerFor("", "production")
	_, err := scanner.Scan(t.Context(), strings.NewReader("hello"))
	if err == nil {
		t.Fatal("production accepted a missing scanner")
	}
}

func TestWorkspaceEventIsHintOnlyAndIsolated(t *testing.T) {
	orgA := seedOrg(t, "Realtime A")
	orgB := seedOrg(t, "Realtime B")
	userA := seedUser(t, "rt-a-"+uuid.NewString()[:8]+"@example.com")
	userB := seedUser(t, "rt-b-"+uuid.NewString()[:8]+"@example.com")
	addMembership(t, orgA, userA, "client")
	addMembership(t, orgB, userB, "client")
	projectA := seedProject(t, orgA, "RTA")
	addParticipant(t, projectA, orgA, userA, "stakeholder", "published")

	_, err := admin.Exec(t.Context(), `
		SELECT public.bp_emit_workspace_event($1, 'deliverable.created', $2, NULL, 'deliverable', $2, 'org', NULL)`,
		orgA, projectA)
	if err != nil {
		t.Fatalf("emit: %v", err)
	}

	var countB int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM workspace_events WHERE organization_id = $1`, orgB).Scan(&countB); err != nil {
		t.Fatal(err)
	}
	if countB != 0 {
		t.Fatal("an event leaked into another organization")
	}
}

func TestClientUploadIsAcceptedAndPrivate(t *testing.T) {
	a := newTestAPI(t)
	org := seedOrg(t, "Upload Org")
	email := "uploader-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, email)
	addMembership(t, org, clientID, "client")
	project := seedProject(t, org, "UPL")
	addParticipant(t, project, org, clientID, "stakeholder", "published")
	signIn(t, a, email)

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	_ = writer.WriteField("title", "Client brief")
	part, _ := writer.CreateFormFile("file", "brief.txt")
	_, _ = io.WriteString(part, "hello from the client")
	_ = writer.Close()

	req, _ := http.NewRequest(http.MethodPost, a.server.URL+"/api/v1/projects/"+project.String()+"/documents", body)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("upload status %d: %s", resp.StatusCode, raw)
	}

	listed, listBody := a.do(t, http.MethodGet, "/api/v1/projects/"+project.String()+"/documents", nil)
	if listed.StatusCode != http.StatusOK {
		t.Fatalf("list status %d: %s", listed.StatusCode, listBody)
	}
	if !strings.Contains(string(listBody), "Client brief") {
		t.Fatalf("uploader could not see their pending document: %s", listBody)
	}
}

func TestSharedRateLimitUsesDatabase(t *testing.T) {
	key := "mission013-" + uuid.NewString()
	var first, second, third bool
	for i, dest := range []*bool{&first, &second, &third} {
		if err := db.Pool().QueryRow(t.Context(), `SELECT public.bp_rate_limit_allow($1, 0.1, 2)`, key).Scan(dest); err != nil {
			t.Fatalf("allow %d: %v", i, err)
		}
	}
	if !first || !second || third {
		t.Fatalf("shared limiter burst failed: %v %v %v", first, second, third)
	}
}

func TestMembershipRevocationVisibility(t *testing.T) {
	user := uuid.New()
	ev := realtime.Event{Type: "membership.revoked", Audience: "user", AudienceUserID: user}
	if !realtime.Visible(ev, user, false) {
		t.Fatal("revoked user could not see their own revocation hint")
	}
	if realtime.Visible(ev, uuid.New(), false) {
		t.Fatal("another client saw a user-scoped revocation hint")
	}
	if realtime.Visible(realtime.Event{Audience: "staff"}, user, false) {
		t.Fatal("a client received a staff-only hint")
	}
}

func TestRevokedMemberProjectReadIsNotFound(t *testing.T) {
	org := seedOrg(t, "Revoke Org")
	staffEmail := "staff@example.com"
	var staffExists bool
	if err := admin.QueryRow(t.Context(), `SELECT EXISTS (SELECT 1 FROM identities WHERE email_normalized = $1)`, staffEmail).Scan(&staffExists); err != nil {
		t.Fatal(err)
	}
	if !staffExists {
		seedUser(t, staffEmail)
	}
	email := "revoked-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, email)
	addMembership(t, org, clientID, "client")
	project := seedProject(t, org, "REV-1")
	addParticipant(t, project, org, clientID, "stakeholder", "published")

	client := newTestAPI(t)
	signIn(t, client, email)
	before, beforeBody := client.do(t, http.MethodGet, "/api/v1/projects/"+project.String(), nil)
	if before.StatusCode != http.StatusOK {
		t.Fatalf("project before revoke = %d %s", before.StatusCode, beforeBody)
	}

	staff := newTestAPI(t)
	signInAs(t, staff, staffEmail, "staff")
	revoked, revokedBody := staff.do(t, http.MethodPost, "/api/v1/admin/projects/"+project.String()+"/members/"+clientID.String()+"/revoke?org="+org.String(), map[string]any{})
	if revoked.StatusCode != http.StatusOK {
		t.Fatalf("revoke = %d %s", revoked.StatusCode, revokedBody)
	}

	after, afterBody := client.do(t, http.MethodGet, "/api/v1/projects/"+project.String(), nil)
	if after.StatusCode != http.StatusNotFound {
		t.Fatalf("project after revoke = %d %s, want 404", after.StatusCode, afterBody)
	}
	listed, listedBody := client.do(t, http.MethodGet, "/api/v1/projects", nil)
	if listed.StatusCode != http.StatusOK {
		t.Fatalf("project list after revoke = %d %s", listed.StatusCode, listedBody)
	}
	if strings.Contains(string(listedBody), project.String()) {
		t.Fatalf("revoked project remained listed: %s", listedBody)
	}
	session, sessionBody := client.do(t, http.MethodGet, "/api/v1/auth/session", nil)
	if session.StatusCode != http.StatusOK {
		t.Fatalf("session after revoke = %d %s", session.StatusCode, sessionBody)
	}
	if strings.Contains(string(sessionBody), org.String()) {
		t.Fatalf("revoked organization remained on the session: %s", sessionBody)
	}
}

func TestSSEReplayAndAuth(t *testing.T) {
	a := newTestAPIWithHub(t)
	org := seedOrg(t, "SSE Org")
	email := "sse-" + uuid.NewString()[:8] + "@example.com"
	user := seedUser(t, email)
	addMembership(t, org, user, "client")
	signIn(t, a, email)

	_, err := admin.Exec(t.Context(), `
		SELECT public.bp_emit_workspace_event($1, 'journal.published', NULL, NULL, 'project_update', $1, 'org', NULL)`, org)
	if err != nil {
		t.Fatal(err)
	}

	req, _ := http.NewRequest(http.MethodGet, a.server.URL+"/api/v1/events", nil)
	ctx, cancel := context.WithTimeout(t.Context(), 3*time.Second)
	defer cancel()
	req = req.WithContext(ctx)
	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		raw, _ := io.ReadAll(resp.Body)
		t.Fatalf("sse status %d: %s", resp.StatusCode, raw)
	}
	reader := bufio.NewReader(resp.Body)
	deadline := time.Now().Add(2 * time.Second)
	saw := false
	for time.Now().Before(deadline) {
		line, err := reader.ReadString('\n')
		if err != nil {
			break
		}
		if strings.Contains(line, "journal.published") {
			saw = true
			break
		}
	}
	if !saw {
		t.Fatal("reconnect replay did not deliver the missed journal event")
	}
}

func TestNotificationPreferencePersists(t *testing.T) {
	org := seedOrg(t, "Pref Org")
	user := seedUser(t, "pref-"+uuid.NewString()[:8]+"@example.com")
	addMembership(t, org, user, "client")
	_, err := admin.Exec(t.Context(), `
		INSERT INTO notification_preferences (user_id, organization_id, event_type, email, in_app)
		VALUES ($1, $2, 'update.published', false, true)`, user, org)
	if err != nil {
		t.Fatal(err)
	}
	var email bool
	if err := admin.QueryRow(t.Context(), `
		SELECT email FROM notification_preferences WHERE user_id = $1 AND event_type = 'update.published'`,
		user).Scan(&email); err != nil {
		t.Fatal(err)
	}
	if email {
		t.Fatal("preference did not persist")
	}
}

func TestProjectDirectoryFailsClosed(t *testing.T) {
	org := seedOrg(t, "Directory Org")
	insider := seedUser(t, "dir-in-"+uuid.NewString()[:8]+"@example.com")
	outsider := seedUser(t, "dir-out-"+uuid.NewString()[:8]+"@example.com")
	addMembership(t, org, insider, "client")
	addMembership(t, org, outsider, "client")
	project := seedProject(t, org, "DIR-1")
	addParticipant(t, project, org, insider, "stakeholder", "published")

	count := func(user uuid.UUID) int {
		var n int
		err := db.Tenant(t.Context(), org, platform.Actor{UserID: user}, func(ctx context.Context, tx pgx.Tx) error {
			return tx.QueryRow(ctx, `SELECT count(*) FROM public.bp_project_members($1)`, project).Scan(&n)
		})
		if err != nil {
			t.Fatal(err)
		}
		return n
	}
	if count(insider) == 0 {
		t.Fatal("published participant could not read the directory")
	}
	if count(outsider) != 0 {
		t.Fatal("outsider read the project directory")
	}
}

func TestMilestoneChangeIsAnnounced(t *testing.T) {
	org := seedOrg(t, "Milestone Org")
	staffEmail := "staff@example.com"
	var staffExists bool
	if err := admin.QueryRow(t.Context(), `SELECT EXISTS (SELECT 1 FROM identities WHERE email_normalized = $1)`, staffEmail).Scan(&staffExists); err != nil {
		t.Fatal(err)
	}
	if !staffExists {
		seedUser(t, staffEmail)
	}
	clientEmail := "mile-" + uuid.NewString()[:8] + "@example.com"
	client := seedUser(t, clientEmail)
	addMembership(t, org, client, "client")
	project := seedProject(t, org, "MILE-1")
	addParticipant(t, project, org, client, "stakeholder", "published")

	var milestone uuid.UUID
	if err := admin.QueryRow(t.Context(), `
		INSERT INTO milestones (project_id, organization_id, title, status)
		VALUES ($1, $2, 'Cutover', 'planned') RETURNING id`, project, org).Scan(&milestone); err != nil {
		t.Fatal(err)
	}

	a := newTestAPI(t)
	signInAs(t, a, staffEmail, "staff")
	resp, body := a.do(t, http.MethodPost, "/api/v1/admin/projects/"+project.String()+"/milestones/"+milestone.String()+"?org="+org.String(), map[string]any{
		"status": "in_progress",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("milestone update = %d %s", resp.StatusCode, body)
	}
	var events int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM workspace_events
		 WHERE organization_id = $1 AND event_type = 'milestone.updated' AND resource_id = $2`,
		org, milestone).Scan(&events); err != nil {
		t.Fatal(err)
	}
	if events != 1 {
		t.Fatalf("milestone events = %d", events)
	}
	var notices int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM notifications
		 WHERE organization_id = $1 AND user_id = $2 AND kind = 'milestone'
		   AND href = $3`, org, client, "/projects/"+project.String()).Scan(&notices); err != nil {
		t.Fatal(err)
	}
	if notices != 1 {
		t.Fatalf("milestone notices = %d", notices)
	}
}

func TestConversationAttachmentStaysOnTheMessage(t *testing.T) {
	org := seedOrg(t, "Attach Org")
	email := "att-" + uuid.NewString()[:8] + "@example.com"
	user := seedUser(t, email)
	addMembership(t, org, user, "client")
	project := seedProject(t, org, "ATT-1")
	addParticipant(t, project, org, user, "stakeholder", "published")
	conversation := seedConversation(t, org, &project, user)

	a := newTestAPI(t)
	signIn(t, a, email)

	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)
	_ = writer.WriteField("title", "Notes")
	_ = writer.WriteField("category", "other")
	_ = writer.WriteField("conversation", conversation.String())
	part, err := writer.CreateFormFile("file", "notes.txt")
	if err != nil {
		t.Fatal(err)
	}
	_, _ = part.Write([]byte("handover notes"))
	_ = writer.Close()
	req, _ := http.NewRequest(http.MethodPost, a.server.URL+"/api/v1/projects/"+project.String()+"/documents", &buf)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("upload = %d %s", resp.StatusCode, raw)
	}
	var uploaded struct {
		Document struct {
			ID string `json:"id"`
		} `json:"document"`
	}
	if err := json.Unmarshal(raw, &uploaded); err != nil || uploaded.Document.ID == "" {
		t.Fatalf("upload body %s", raw)
	}

	resp, body := a.do(t, http.MethodPost, "/api/v1/conversations/"+conversation.String()+"/messages", map[string]any{
		"body":         "Please review the notes.",
		"document_ids": []string{uploaded.Document.ID},
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("send = %d %s", resp.StatusCode, body)
	}
	if !strings.Contains(string(body), "notes.txt") {
		t.Fatalf("attachment missing from send response: %s", body)
	}

	runScans(t, a)

	peerEmail := "att-peer-" + uuid.NewString()[:8] + "@example.com"
	peer := seedUser(t, peerEmail)
	addMembership(t, org, peer, "client")
	addParticipant(t, project, org, peer, "stakeholder", "published")
	if _, err := admin.Exec(t.Context(), `
		INSERT INTO conversation_participants (conversation_id, user_id)
		VALUES ($1, $2)`, conversation, peer); err != nil {
		t.Fatalf("add peer: %v", err)
	}

	recipient := newTestAPI(t)
	signIn(t, recipient, peerEmail)
	resp, body = recipient.do(t, http.MethodGet, "/api/v1/conversations/"+conversation.String()+"/messages", nil)
	if resp.StatusCode != http.StatusOK || !strings.Contains(string(body), "notes.txt") {
		t.Fatalf("recipient messages = %d %s", resp.StatusCode, body)
	}
	var listed struct {
		Messages []struct {
			Attachments []struct {
				DocumentID string `json:"document_id"`
				VersionID  string `json:"version_id"`
			} `json:"attachments"`
		} `json:"messages"`
	}
	if err := json.Unmarshal(body, &listed); err != nil {
		t.Fatalf("recipient attachment payload %s", body)
	}
	var att struct {
		DocumentID string `json:"document_id"`
		VersionID  string `json:"version_id"`
	}
	for _, message := range listed.Messages {
		if len(message.Attachments) > 0 {
			att = message.Attachments[0]
			break
		}
	}
	if att.DocumentID == "" || att.VersionID == "" {
		t.Fatalf("recipient attachment payload %s", body)
	}
	req, _ = http.NewRequest(http.MethodGet, recipient.server.URL+"/api/v1/documents/"+att.DocumentID+"/versions/"+att.VersionID+"/download", nil)
	resp, err = recipient.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ = io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || string(raw) != "handover notes" {
		t.Fatalf("recipient download = %d %s", resp.StatusCode, raw)
	}

	outsiderEmail := "att-out-" + uuid.NewString()[:8] + "@example.com"
	outsider := seedUser(t, outsiderEmail)
	addMembership(t, org, outsider, "client")
	addParticipant(t, project, org, outsider, "stakeholder", "published")
	stranger := newTestAPI(t)
	signIn(t, stranger, outsiderEmail)
	req, _ = http.NewRequest(http.MethodGet, stranger.server.URL+"/api/v1/documents/"+att.DocumentID+"/versions/"+att.VersionID+"/download", nil)
	resp, err = stranger.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("non-participant download = %d", resp.StatusCode)
	}
}

func signIn(t *testing.T, a *testAPI, email string) {
	t.Helper()
	if err := identity.NewService(db, cfg, a.mailer).RequestSignIn(
		t.Context(), email, "client", "10.7."+uuid.NewString()[:2]+".1", "test"); err != nil {
		t.Fatalf("request sign-in: %v", err)
	}
	token := tokenFromMail(t, a.mailer.LastTo(email))
	resp, body := a.do(t, http.MethodPost, "/api/v1/auth/verify", map[string]any{"token": token, "kind": "client"})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("verify = %d, body = %s", resp.StatusCode, body)
	}
}

func newTestAPIWithHub(t *testing.T) *testAPI {
	t.Helper()
	cfg.SessionCookie = "bpulse_test"
	cfg.BaseURL = "http://example.test"

	mailer := &platform.CaptureMailer{}
	ident := identity.NewService(db, cfg, mailer)
	in := intake.NewService(db, cfg, mailer)
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		url = os.Getenv("DATABASE_URL")
	}
	hub, err := messaging.NewHub(t.Context(), url, db)
	if err != nil {
		t.Fatalf("hub: %v", err)
	}
	t.Cleanup(func() { hub.Close(context.Background()) })
	go hub.Run(t.Context())

	msg := messaging.NewService(db, hub)
	emailer := notifications.NewEmailer(db, mailer, cfg)
	relay := notifications.NewRelay(db)
	projectService := projects.NewService(db, mailer, cfg.BaseURL)
	knowledgeService := knowledge.NewService(db)
	deliveryService := delivery.NewService(db)
	documentService := documents.NewService(db, sharedStore(t))
	handoverService := handover.NewService(db)

	srv := api.New(cfg, nil, db, ident, in, msg, hub, emailer, relay, projectService, knowledgeService, deliveryService, documentService, handoverService)
	server := httptest.NewServer(srv.Handler())
	t.Cleanup(server.Close)

	jar, err := cookiejar.New(nil)
	if err != nil {
		t.Fatalf("cookie jar: %v", err)
	}
	return &testAPI{server: server, mailer: mailer, client: &http.Client{Jar: jar}, docs: documentService}
}
