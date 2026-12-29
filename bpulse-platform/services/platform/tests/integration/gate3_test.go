package integration

import (
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"strings"
	"testing"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/jobs"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

// upload sends one multipart file.
func (a *testAPI) upload(t *testing.T, path, title, category, filename, content string) (*http.Response, []byte) {
	t.Helper()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	_ = mw.WriteField("title", title)
	_ = mw.WriteField("category", category)
	fw, err := mw.CreateFormFile("file", filename)
	if err != nil {
		t.Fatal(err)
	}
	_, _ = fw.Write([]byte(content))
	_ = mw.Close()

	req, err := http.NewRequest(http.MethodPost, a.server.URL+path, &buf)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Content-Type", mw.FormDataContentType())
	resp, err := a.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	raw := new(bytes.Buffer)
	_, _ = raw.ReadFrom(resp.Body)
	return resp, raw.Bytes()
}

// runScans processes every queued document.scan job with the built-in scanner.
func runScans(t *testing.T, a *testAPI) {
	t.Helper()
	reg := jobs.NewRegistry()
	reg.Register("document.scan", a.docs.HandleScan(storage.Builtin{}))
	w := jobs.NewWorker(db, reg, "test-scan", nil)
	for i := 0; i < 10; i++ {
		ok, err := w.RunOnce(context.Background())
		if err != nil {
			t.Fatalf("scan job: %v", err)
		}
		if !ok {
			return
		}
	}
}

type docPayload struct {
	Document struct {
		ID       uuid.UUID `json:"id"`
		Status   string    `json:"status"`
		Versions []struct {
			ID         uuid.UUID `json:"id"`
			ScanStatus string    `json:"scan_status"`
		} `json:"versions"`
	} `json:"document"`
}

// TestDocumentLifecycle: upload → scan → private → publish → client
// download → withdraw → access gone.
func TestDocumentLifecycle(t *testing.T) {
	orgID := seedOrg(t, "Docs Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "DOC-"+uuid.NewString()[:6])
	clientEmail := "doc-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")
	addParticipant(t, projectID, orgID, clientID, "stakeholder", "published")

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	client := newTestAPI(t)
	signInAs(t, client, clientEmail, "client")
	org := "?org=" + orgID.String()

	// Upload.
	resp, body := staff.upload(t, "/api/v1/admin/projects/"+projectID.String()+"/documents"+org,
		"Signed proposal", "contract", "proposal.txt", "The agreed scope, signed by both parties.")
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("upload = %d, body = %s", resp.StatusCode, body)
	}
	var created docPayload
	if err := json.Unmarshal(body, &created); err != nil {
		t.Fatal(err)
	}
	docID := created.Document.ID
	versionID := created.Document.Versions[0].ID
	if created.Document.Versions[0].ScanStatus != "pending" {
		t.Fatalf("fresh upload scan status = %q, want pending", created.Document.Versions[0].ScanStatus)
	}

	submit := func(p uuid.UUID, status int) []byte {
		t.Helper()
		resp, body := staff.do(t, "POST", "/api/v1/admin/projects/"+p.String()+"/deliverables"+org, map[string]any{
			"title": "Review scope", "what_changed": "Please verify the agreed scope", "evidence_version_id": versionID,
		})
		if resp.StatusCode != status {
			t.Fatalf("evidence submission %d want %d %s", resp.StatusCode, status, body)
		}
		return body
	}
	submit(projectID, 400)
	// Publishing before a clean scan is refused.
	resp, _ = staff.do(t, http.MethodPost, "/api/v1/admin/documents/"+docID.String()+"/publication"+org,
		map[string]any{"publish": true})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("publish before scan = %d, want 409", resp.StatusCode)
	}

	// A download before the verdict is refused even for staff.
	resp, _ = staff.do(t, http.MethodGet,
		"/api/v1/documents/"+docID.String()+"/versions/"+versionID.String()+"/download"+org, nil)
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("staff download before scan = %d, want 409", resp.StatusCode)
	}

	runScans(t, staff)

	// Still private: the client sees nothing.
	resp, body = client.do(t, http.MethodGet, "/api/v1/projects/"+projectID.String()+"/documents", nil)
	var list struct {
		Documents []json.RawMessage `json:"documents"`
	}
	_ = json.Unmarshal(body, &list)
	if resp.StatusCode != http.StatusOK || len(list.Documents) != 0 {
		t.Fatalf("client sees %d private documents, want 0", len(list.Documents))
	}

	submit(projectID, 400)
	// Publish, then the client sees and downloads it.
	resp, _ = staff.do(t, http.MethodPost, "/api/v1/admin/documents/"+docID.String()+"/publication"+org,
		map[string]any{"publish": true})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("publish = %d", resp.StatusCode)
	}

	resp, body = client.do(t, http.MethodGet, "/api/v1/projects/"+projectID.String()+"/documents", nil)
	_ = json.Unmarshal(body, &list)
	if len(list.Documents) != 1 {
		t.Fatalf("client sees %d published documents, want 1 (%s)", len(list.Documents), body)
	}

	resp, body = client.do(t, http.MethodGet,
		"/api/v1/documents/"+docID.String()+"/versions/"+versionID.String()+"/download", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("client download = %d", resp.StatusCode)
	}
	if string(body) != "The agreed scope, signed by both parties." {
		t.Fatalf("download content mismatch: %q", body)
	}

	submit(seedProject(t, orgID, "Other project"), 400)
	var work deliverablePayload
	if err := json.Unmarshal(submit(projectID, 201), &work); err != nil {
		t.Fatal(err)
	}
	id := work.Deliverable.Versions[0].ID
	if _, err := admin.Exec(t.Context(), "UPDATE deliverable_versions SET what_changed='rewritten' WHERE id=$1", id); err == nil {
		t.Fatal("release notes changed")
	}
	checkEvidence := func(visible bool) {
		t.Helper()
		res, list := client.do(t, "GET", "/api/v1/projects/"+projectID.String()+"/deliverables", nil)
		if res.StatusCode != 200 || strings.Contains(string(list), versionID.String()) != visible || strings.Contains(string(list), "proposal.txt") != visible {
			t.Fatalf("evidence visibility %t: %s", visible, list)
		}
	}
	checkEvidence(true)
	res, review := client.do(t, "POST", "/api/v1/deliverables/"+work.Deliverable.ID.String()+"/versions/"+id.String()+"/review", map[string]string{"action": "changes_requested", "location": "Paragraph 3", "note": "Clarify the due date."})
	if res.StatusCode != 200 || !strings.Contains(string(review), "Paragraph 3") {
		t.Fatalf("location %d %s", res.StatusCode, review)
	}
	// Withdraw: access ends at the next request.
	resp, _ = staff.do(t, http.MethodPost, "/api/v1/admin/documents/"+docID.String()+"/publication"+org,
		map[string]any{"publish": false})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("withdraw = %d", resp.StatusCode)
	}
	resp, _ = client.do(t, http.MethodGet,
		"/api/v1/documents/"+docID.String()+"/versions/"+versionID.String()+"/download", nil)
	if resp.StatusCode == http.StatusOK {
		t.Fatal("a withdrawn document still downloads")
	}
	checkEvidence(false)
}

// TestDocumentQuarantine proves an infected file never becomes reachable.
func TestDocumentQuarantine(t *testing.T) {
	orgID := seedOrg(t, "Quarantine Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "QRT-"+uuid.NewString()[:6])
	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	org := "?org=" + orgID.String()

	eicar := `X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`
	resp, body := staff.upload(t, "/api/v1/admin/projects/"+projectID.String()+"/documents"+org,
		"Suspicious attachment", "other", "invoice.txt", eicar)
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("upload = %d, body = %s", resp.StatusCode, body)
	}
	var created docPayload
	_ = json.Unmarshal(body, &created)
	docID := created.Document.ID
	versionID := created.Document.Versions[0].ID

	runScans(t, staff)

	var status string
	if err := admin.QueryRow(t.Context(), `
		SELECT scan_status FROM document_versions WHERE id = $1`, versionID).Scan(&status); err != nil {
		t.Fatal(err)
	}
	if status != "infected" {
		t.Fatalf("scan status = %q, want infected", status)
	}

	// Quarantined: no publish, no download, for anyone.
	resp, _ = staff.do(t, http.MethodPost, "/api/v1/admin/documents/"+docID.String()+"/publication"+org,
		map[string]any{"publish": true})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("publish infected = %d, want 409", resp.StatusCode)
	}
	resp, _ = staff.do(t, http.MethodGet,
		"/api/v1/documents/"+docID.String()+"/versions/"+versionID.String()+"/download"+org, nil)
	if resp.StatusCode == http.StatusOK {
		t.Fatal("an infected file downloaded")
	}

	// Retry is allowed; the verdict stays infected under the same scanner.
	resp, _ = staff.do(t, http.MethodPost,
		"/api/v1/admin/documents/"+docID.String()+"/versions/"+versionID.String()+"/rescan"+org, nil)
	if resp.StatusCode != http.StatusAccepted {
		t.Fatalf("rescan = %d, want 202", resp.StatusCode)
	}
	runScans(t, staff)
	if err := admin.QueryRow(t.Context(), `
		SELECT scan_status FROM document_versions WHERE id = $1`, versionID).Scan(&status); err != nil {
		t.Fatal(err)
	}
	if status != "infected" {
		t.Fatalf("rescan verdict = %q, want infected", status)
	}
}

// TestHandoverLifecycle: items → premature confirm refused → complete →
// client confirms → record closes.
func TestHandoverLifecycle(t *testing.T) {
	orgID := seedOrg(t, "Handover Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "HND-"+uuid.NewString()[:6])
	clientEmail := "hnd-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")
	addParticipant(t, projectID, orgID, clientID, "stakeholder", "published")

	ensureStaffUser(t, orgID)
	var staffID uuid.UUID
	if err := admin.QueryRow(t.Context(), `
		SELECT user_id FROM identities WHERE email_normalized = 'staff@example.com'`).Scan(&staffID); err != nil {
		t.Fatal(err)
	}
	if _, err := admin.Exec(t.Context(), `
		INSERT INTO staff_assignments (project_id, organization_id, user_id, responsibility)
		VALUES ($1, $2, $3, 'lead') ON CONFLICT DO NOTHING`, projectID, orgID, staffID); err != nil {
		t.Fatal(err)
	}
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	client := newTestAPI(t)
	signInAs(t, client, clientEmail, "client")
	org := "?org=" + orgID.String()

	// A credential-looking detail is refused outright.
	resp, _ := staff.do(t, http.MethodPut,
		"/api/v1/admin/projects/"+projectID.String()+"/handover/items"+org, map[string]any{
			"area": "hosting", "title": "Server access",
			"detail": "password: hunter2-prod-main",
		})
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("secret-looking item = %d, want 400", resp.StatusCode)
	}

	items := []map[string]any{
		{"area": "source_code", "title": "Repository transferred", "detail": "GitHub org transfer completed; the client org is now owner.", "status": "done"},
		{"area": "hosting", "title": "Hosting account ownership", "detail": "The project moved to the client's own hosting team.", "status": "pending"},
		{"area": "domains", "title": "Domain registrar", "detail": "Registrar account already belongs to the client.", "status": "not_applicable"},
	}
	var pendingItem uuid.UUID
	for _, item := range items {
		resp, body := staff.do(t, http.MethodPut,
			"/api/v1/admin/projects/"+projectID.String()+"/handover/items"+org, item)
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("upsert item = %d, body = %s", resp.StatusCode, body)
		}
		if item["status"] == "pending" {
			var out struct {
				Item struct {
					ID uuid.UUID `json:"id"`
				} `json:"item"`
			}
			_ = json.Unmarshal(body, &out)
			pendingItem = out.Item.ID
		}
	}

	// Confirming with an open item is refused.
	resp, _ = client.do(t, http.MethodPost,
		"/api/v1/projects/"+projectID.String()+"/handover/confirm", map[string]any{"note": "Looks complete."})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("premature confirm = %d, want 409", resp.StatusCode)
	}

	// Finish the open item, then confirm.
	resp, _ = staff.do(t, http.MethodPut,
		"/api/v1/admin/projects/"+projectID.String()+"/handover/items"+org, map[string]any{
			"item_id": pendingItem, "area": "hosting", "title": "Hosting account ownership",
			"detail": "The project moved to the client's own hosting team.", "status": "done",
		})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("finish item = %d", resp.StatusCode)
	}

	resp, body := client.do(t, http.MethodPost,
		"/api/v1/projects/"+projectID.String()+"/handover/confirm", map[string]any{"note": "Received, thank you."})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("confirm = %d, body = %s", resp.StatusCode, body)
	}

	// Idempotent repeat.
	resp, _ = client.do(t, http.MethodPost,
		"/api/v1/projects/"+projectID.String()+"/handover/confirm", map[string]any{"note": "Again."})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("repeat confirm = %d", resp.StatusCode)
	}
	var confirmations int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM handover_confirmations WHERE project_id = $1`, projectID).Scan(&confirmations); err != nil {
		t.Fatal(err)
	}
	if confirmations != 1 {
		t.Fatalf("confirmations = %d, want 1", confirmations)
	}

	// The record is closed: staff edits are refused.
	resp, _ = staff.do(t, http.MethodPut,
		"/api/v1/admin/projects/"+projectID.String()+"/handover/items"+org, map[string]any{
			"area": "services", "title": "Late addition", "detail": "Too late.",
		})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("edit after confirm = %d, want 409", resp.StatusCode)
	}

	// The staff member was notified of the confirmation.
	var staffNotified int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM notifications WHERE resource_type = 'handover' AND resource_id = $1`,
		projectID).Scan(&staffNotified); err != nil {
		t.Fatal(err)
	}
	if staffNotified == 0 {
		t.Fatal("no handover notification was written")
	}
}

// TestDeliveryNotificationPipeline: a submitted deliverable notifies the
// client in-app, the relay routes the event, and the worker emails it.
func TestDeliveryNotificationPipeline(t *testing.T) {
	orgID := seedOrg(t, "Notify Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "NTF-"+uuid.NewString()[:6])
	clientEmail := "ntf-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")
	addParticipant(t, projectID, orgID, clientID, "stakeholder", "published")

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	org := "?org=" + orgID.String()

	resp, body := staff.do(t, http.MethodPost,
		"/api/v1/admin/projects/"+projectID.String()+"/deliverables"+org, map[string]any{
			"title":        "Reporting module",
			"what_changed": "The monthly reporting module is ready for review.",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create = %d, body = %s", resp.StatusCode, body)
	}

	// In-app notification exists.
	var notified int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM notifications
		 WHERE user_id = $1 AND kind = 'deliverable'`, clientID).Scan(&notified); err != nil {
		t.Fatal(err)
	}
	if notified != 1 {
		t.Fatalf("client notifications = %d, want 1", notified)
	}

	// Relay the outbox, then run the email job.
	relay := notifications.NewRelay(db)
	moved, err := relay.Run(t.Context(), 100)
	if err != nil || moved == 0 {
		t.Fatalf("relay moved %d (err %v)", moved, err)
	}

	reg := jobs.NewRegistry()
	emailer := notifications.NewEmailer(db, staff.mailer, cfg)
	reg.Register("email.event_notification", emailer.HandleEventNotification)
	w := jobs.NewWorker(db, reg, "test-events", nil)
	for i := 0; i < 10; i++ {
		ok, err := w.RunOnce(t.Context())
		if err != nil {
			t.Fatalf("event job: %v", err)
		}
		if !ok {
			break
		}
	}

	mail := staff.mailer.LastTo(clientEmail)
	if mail == nil {
		t.Fatal("no delivery email was sent")
	}
	if !strings.Contains(mail.Subject, "Reporting module") {
		t.Fatalf("email subject = %q", mail.Subject)
	}
}

// TestKnowledgeAuthoring: draft → invisible → publish → visible →
// withdraw → gone, with revisions recorded.
func TestKnowledgeAuthoring(t *testing.T) {
	orgID := seedOrg(t, "Knowledge Org "+uuid.NewString()[:6])
	clientEmail := "kna-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	client := newTestAPI(t)
	signInAs(t, client, clientEmail, "client")
	org := "?org=" + orgID.String()

	resp, body := staff.do(t, http.MethodPost, "/api/v1/admin/knowledge/categories"+org, map[string]any{
		"title": "Your product explained",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("category = %d, body = %s", resp.StatusCode, body)
	}
	var cat struct {
		Category struct {
			ID uuid.UUID `json:"id"`
		} `json:"category"`
	}
	_ = json.Unmarshal(body, &cat)

	resp, body = staff.do(t, http.MethodPost, "/api/v1/admin/knowledge/articles"+org, map[string]any{
		"category_id": cat.Category.ID,
		"technical":   "Staging runs in its own network.", "review_on": "2027-04-10",
		"title":   "What a staging environment is",
		"summary": "Where we test before you see it.",
		"body":    "A staging environment is a private copy of your product where changes are proven before release.",
		"publish": false,
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("author draft = %d, body = %s", resp.StatusCode, body)
	}
	var art struct {
		Article struct {
			ID   uuid.UUID `json:"id"`
			Slug string    `json:"slug"`
		} `json:"article"`
	}
	_ = json.Unmarshal(body, &art)

	resp, body = staff.do(t, "GET", "/api/v1/knowledge/"+art.Article.Slug+org, nil)
	if resp.StatusCode != 200 || !strings.Contains(string(body), "2027-04-10") || !strings.Contains(string(body), `"history"`) {
		t.Fatalf("revision metadata %s", body)
	}
	// A draft is invisible to the client.
	resp, _ = client.do(t, http.MethodGet, "/api/v1/knowledge/"+art.Article.Slug, nil)
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("client reads draft = %d, want 404", resp.StatusCode)
	}

	// Publish, revise, read.
	resp, _ = staff.do(t, http.MethodPost,
		"/api/v1/admin/knowledge/articles/"+art.Article.ID.String()+"/status"+org, map[string]any{"publish": true})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("publish = %d", resp.StatusCode)
	}
	resp, body = client.do(t, http.MethodGet, "/api/v1/knowledge/"+art.Article.Slug, nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("client reads published = %d, body = %s", resp.StatusCode, body)
	}
	if strings.Contains(string(body), `"history"`) || !strings.Contains(string(body), "own network") {
		t.Fatalf("client article %s", body)
	}

	resp, _ = staff.do(t, http.MethodPost, "/api/v1/admin/knowledge/articles"+org, map[string]any{
		"article_id": art.Article.ID,
		"title":      "What a staging environment is",
		"summary":    "Where we test before you see it.",
		"body":       "A staging environment is a private, production-like copy of your product where every change is proven before release.",
		"publish":    true,
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("revise = %d", resp.StatusCode)
	}
	var revisions int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM knowledge_revisions WHERE article_id = $1`, art.Article.ID).Scan(&revisions); err != nil {
		t.Fatal(err)
	}
	if revisions < 2 {
		t.Fatalf("revisions = %d, want >= 2", revisions)
	}

	// Withdraw: the client loses it.
	resp, _ = staff.do(t, http.MethodPost,
		"/api/v1/admin/knowledge/articles/"+art.Article.ID.String()+"/status"+org, map[string]any{"publish": false})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("withdraw = %d", resp.StatusCode)
	}
	resp, _ = client.do(t, http.MethodGet, "/api/v1/knowledge/"+art.Article.Slug, nil)
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("client reads withdrawn = %d, want 404", resp.StatusCode)
	}
}

// TestJournalFieldsRoundTrip guards the read path: structured entry fields
// were once stored but silently dropped by the list query.
func TestJournalFieldsRoundTrip(t *testing.T) {
	orgID := seedOrg(t, "Journal Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "JRN-"+uuid.NewString()[:6])
	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")

	resp, body := staff.do(t, http.MethodPost,
		"/api/v1/admin/projects/"+projectID.String()+"/updates?org="+orgID.String(), map[string]any{
			"title":          "Structured entry",
			"body":           "The body of the structured journal entry.",
			"client_visible": true,
			"why":            "Because the reason matters.",
			"can_test":       "Open the staging checkout.",
			"limitations":    "Saved cards still use the legacy kit.",
			"next_action":    "Account surface is next.",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("publish = %d, body = %s", resp.StatusCode, body)
	}

	resp, body = staff.do(t, http.MethodGet,
		"/api/v1/projects/"+projectID.String()+"/updates?org="+orgID.String(), nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("list = %d", resp.StatusCode)
	}
	var out struct {
		Updates []struct {
			Why        string `json:"why"`
			CanTest    string `json:"can_test"`
			NextAction string `json:"next_action"`
		} `json:"updates"`
	}
	if err := json.Unmarshal(body, &out); err != nil || len(out.Updates) == 0 {
		t.Fatalf("decode updates: %v (%s)", err, body)
	}
	u := out.Updates[0]
	if u.Why == "" || u.CanTest == "" || u.NextAction == "" {
		t.Fatalf("structured fields lost on read: %+v", u)
	}
}

func TestScannerRetryAfterOutage(t *testing.T) {
	org := seedOrg(t, "Scanner recovery")
	project := seedProject(t, org, "Recovery")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	resp, body := staff.upload(t, "/api/v1/admin/projects/"+project.String()+"/documents?org="+org.String(), "Recovery", "other", "review.txt", "Clean fixture")
	if resp.StatusCode != 201 {
		t.Fatalf("upload %d", resp.StatusCode)
	}
	var created docPayload
	if err := json.Unmarshal(body, &created); err != nil {
		t.Fatal(err)
	}
	id := created.Document.Versions[0].ID
	payload, _ := json.Marshal(map[string]string{"version_id": id.String()})
	if err := staff.docs.HandleScan(storage.FailClosed{})(t.Context(), payload); err == nil {
		t.Fatal("scanner outage did not request retry")
	}
	resp, _ = staff.do(t, "POST", "/api/v1/admin/documents/"+created.Document.ID.String()+"/publication?org="+org.String(), map[string]bool{"publish": true})
	if resp.StatusCode != 409 {
		t.Fatalf("publish during outage %d", resp.StatusCode)
	}
	runScans(t, staff)
	var status string
	if err := admin.QueryRow(t.Context(), "SELECT scan_status FROM document_versions WHERE id=$1", id).Scan(&status); err != nil || status != "clean" {
		t.Fatalf("retry verdict %q %v", status, err)
	}
}
