package integration

import (
	"bufio"
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/google/uuid"
)

func TestProductRoomBoundaries(t *testing.T) {
	org := seedOrg(t, "Private projects")
	other := seedOrg(t, "Unassigned customer")
	project := seedProject(t, org, "Private")
	second := seedProject(t, org, "Second")
	outside := seedProject(t, other, "Outside")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	query := "?org=" + org.String()
	check := func(a *testAPI, method, path string, body any, status int) string {
		t.Helper()
		resp, data := a.do(t, method, "/api/v1/"+path, body)
		if resp.StatusCode != status {
			t.Fatalf("%s %s: got %d, expected %d: %s", method, path, resp.StatusCode, status, data)
		}
		return string(data)
	}
	check(newTestAPI(t), "GET", "knowledge"+query, nil, 401)
	if strings.Contains(check(staff, "GET", "admin/organizations", nil, 200), other.String()) {
		t.Fatal("unassigned organization listed")
	}
	check(staff, "GET", "projects?org="+other.String(), nil, 404)
	check(staff, "POST", "admin/projects", map[string]any{"organization_id": other, "name": "Denied"}, 404)
	check(staff, "POST", "conversations"+query, map[string]any{"project_id": outside}, 404)
	createClient := func(id uuid.UUID) (*testAPI, uuid.UUID) {
		email := uuid.NewString() + "@example.com"
		person := seedUser(t, email)
		addMembership(t, org, person, "client")
		addParticipant(t, id, org, person, "stakeholder", "published")
		client := newTestAPIWithHub(t)
		signIn(t, client, email)
		return client, person
	}
	first, person := createClient(project)
	peer, peerID := createClient(second)
	thread := seedConversation(t, org, &project, person, peerID)
	check(first, "GET", "conversations/"+thread.String()+"/messages", nil, 200)
	resp, _ := peer.do(t, "GET", "/api/v1/conversations/"+thread.String()+"/messages", nil)
	if resp.StatusCode != 403 && resp.StatusCode != 404 {
		t.Fatalf("private conversation returned %d", resp.StatusCode)
	}
	check(peer, "GET", "projects/"+project.String(), nil, 404)
	check(peer, "GET", "projects/"+project.String()+"/members", nil, 404)
	var category uuid.UUID
	if err := admin.QueryRow(t.Context(), `INSERT INTO knowledge_categories(organization_id,slug,title) VALUES ($1,'guide','Guide') RETURNING id`, org).Scan(&category); err != nil {
		t.Fatal(err)
	}
	article := map[string]any{"category_id": category, "project_id": project, "title": "Release manual", "body": "Confidential steps for the build process.", "publish": true}
	check(staff, "POST", "admin/knowledge/articles"+query, article, 200)
	article["project_id"] = outside
	check(staff, "POST", "admin/knowledge/articles"+query, article, 404)
	check(first, "GET", "knowledge/release-manual", nil, 200)
	check(peer, "GET", "knowledge/release-manual", nil, 404)
	if strings.Contains(check(peer, "GET", "knowledge?q=confidential", nil, 200), "Release manual") {
		t.Fatal("search disclosed article")
	}
	check(staff, "POST", "admin/projects/"+project.String()+"/deliverables"+query, map[string]any{"title": "Private delivery", "what_changed": "Review the preview"}, 201)
	var notice uuid.UUID
	if err := admin.QueryRow(t.Context(), `SELECT id FROM notifications WHERE user_id=$1 AND project_id=$2`, person, project).Scan(&notice); err != nil {
		t.Fatal(err)
	}
	var cursor int64
	if err := admin.QueryRow(t.Context(), `SELECT max(seq) FROM workspace_events WHERE organization_id=$1`, org).Scan(&cursor); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	req, _ := http.NewRequestWithContext(ctx, "GET", first.server.URL+"/api/v1/events", nil)
	req.Header.Set("Last-Event-ID", strconv.FormatInt(cursor, 10))
	stream, err := first.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer stream.Body.Close()
	reader := bufio.NewReader(stream.Body)
	if line, err := reader.ReadString('\n'); err != nil || !strings.Contains(line, "connected") {
		t.Fatalf("stream: %s %v", line, err)
	}
	if _, err := admin.Exec(ctx, `UPDATE project_participants SET revoked_at=now() WHERE user_id=$1`, person); err != nil {
		t.Fatal(err)
	}
	for _, event := range []string{"hidden", "visible"} {
		var scope any
		if event == "hidden" {
			scope = project
		}
		if _, err := admin.Exec(ctx, `SELECT public.bp_emit_workspace_event($1,$2,$3,NULL,'project',NULL,'org',NULL)`, org, event, scope); err != nil {
			t.Fatal(err)
		}
	}
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			t.Fatal(err)
		}
		if strings.Contains(line, "hidden") {
			t.Fatal("post-revocation event delivered")
		}
		if strings.Contains(line, "visible") {
			break
		}
	}
	stream.Body.Close()
	check(first, "GET", "knowledge/release-manual", nil, 404)
	payload, _ := json.Marshal(notifications.EventNotification{OrganizationID: org, RecipientID: person, NotificationID: notice, EventType: "deliverable.submitted"})
	if err := notifications.NewEmailer(db, staff.mailer, cfg).HandleEventNotification(ctx, payload); err != nil {
		t.Fatal(err)
	}
	var status string
	if err := admin.QueryRow(ctx, `SELECT status FROM email_deliveries WHERE notification_id=$1`, notice).Scan(&status); err != nil || status != "suppressed" {
		t.Fatalf("delivery %s: %v", status, err)
	}
	if _, err := admin.Exec(ctx, `UPDATE studio_grants SET revoked_at=now() WHERE organization_id=$1`, org); err != nil {
		t.Fatal(err)
	}
	check(staff, "GET", "projects"+query, nil, 404)
}
