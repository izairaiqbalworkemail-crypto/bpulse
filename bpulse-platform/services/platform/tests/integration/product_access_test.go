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

func TestInvitationBeforeProjectAccess(t *testing.T) {
	org := seedOrg(t, "Invitation boundary")
	project := seedProject(t, org, "Invite")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	email := uuid.NewString() + "@example.com"
	path := "/api/v1/admin/projects/" + project.String() + "/members?org=" + org.String()
	resp, body := staff.do(t, "POST", path, map[string]any{"email": email, "role": "stakeholder", "invite": true})
	if resp.StatusCode != 201 {
		t.Fatalf("invite: %d %s", resp.StatusCode, body)
	}
	token := tokenFromMail(t, staff.mailer.LastTo(email))
	client := newTestAPI(t)
	client.do(t, "POST", "/api/v1/auth/request-link", map[string]any{"email": email, "kind": "client"})
	if client.mailer.LastTo(email) != nil {
		t.Fatal("pending invite received a sign-in link")
	}
	resp, _ = client.do(t, "POST", "/api/v1/auth/verify", map[string]any{"token": token})
	if resp.StatusCode == 200 {
		t.Fatal("sign-in spent an invitation")
	}
	var status string
	var members, participants int
	if err := admin.QueryRow(t.Context(), `SELECT u.status,(SELECT count(*) FROM organization_memberships WHERE user_id=u.id),
   (SELECT count(*) FROM project_participants WHERE user_id=u.id)
   FROM users u JOIN identities i ON i.user_id=u.id WHERE i.email_normalized=$1`, email).Scan(&status, &members, &participants); err != nil {
		t.Fatal(err)
	}
	if status != "pending" || members != 0 || participants != 0 {
		t.Fatalf("before acceptance %s %d %d", status, members, participants)
	}
	resp, body = client.do(t, "POST", "/api/v1/invitations/accept", map[string]any{"token": token})
	if resp.StatusCode != 200 {
		t.Fatalf("accept: %d %s", resp.StatusCode, body)
	}
	resp, body = client.do(t, "GET", "/api/v1/projects/"+project.String(), nil)
	if resp.StatusCode != 200 {
		t.Fatalf("project: %d %s", resp.StatusCode, body)
	}
	resp, _ = client.do(t, "POST", "/api/v1/invitations/accept", map[string]any{"token": token})
	if resp.StatusCode == 200 {
		t.Fatal("reused invitation")
	}
}

func TestMilestonePublishing(t *testing.T) {
	org := seedOrg(t, "Milestone publishing")
	project := seedProject(t, org, "Plan")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	plan := map[string]any{"title": "Phone layout", "objective": "Read on mobile", "criteria": "Fits the screen", "target_at": "2027-01-05T00:00:00Z", "is_estimate": true}
	publish := func(suffix string, want int) {
		t.Helper()
		resp, body := staff.do(t, "POST", "/api/v1/admin/projects/"+project.String()+"/milestones"+suffix+"?org="+org.String(), plan)
		if resp.StatusCode != want {
			t.Fatalf("got %d expected %d: %s", resp.StatusCode, want, body)
		}
	}
	publish("", 200)
	var id uuid.UUID
	if err := admin.QueryRow(t.Context(), "SELECT id FROM milestones WHERE project_id=$1", project).Scan(&id); err != nil {
		t.Fatal(err)
	}
	suffix := "/" + id.String()
	plan["revision"] = 1
	plan["dependency_id"] = id
	publish(suffix, 400)
	delete(plan, "dependency_id")
	plan["target_at"] = "2027-01-08T00:00:00Z"
	publish(suffix, 400)
	plan["reason"] = "Translation review"
	plan["recovery"] = "Schedule review on Wednesday"
	plan["is_estimate"] = false
	publish(suffix, 200)
	publish(suffix, 409)
	var versions int
	if err := admin.QueryRow(t.Context(), "SELECT count(*) FROM milestone_history WHERE milestone_id=$1", id).Scan(&versions); err != nil || versions != 2 {
		t.Fatalf("versions: %d %v", versions, err)
	}
}

func TestNamedDecisionOwner(t *testing.T) {
	org := seedOrg(t, "Decision Authority")
	project := seedProject(t, org, "Review")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	person := func() (*testAPI, uuid.UUID) {
		email := uuid.NewString() + "@example.com"
		user := seedUser(t, email)
		addMembership(t, org, user, "client")
		addParticipant(t, project, org, user, "stakeholder", "published")
		client := newTestAPI(t)
		signIn(t, client, email)
		return client, user
	}
	owner, id := person()
	peer, _ := person()
	var staffID uuid.UUID
	if err := admin.QueryRow(t.Context(), "SELECT user_id FROM identities WHERE email_normalized='staff@example.com'").Scan(&staffID); err != nil {
		t.Fatal(err)
	}
	thread := seedConversation(t, org, &project, id, staffID)
	query := "?org=" + org.String()
	res, raw := owner.do(t, "POST", "/api/v1/conversations/"+thread.String()+"/messages"+query, map[string]string{"body": "Private rationale"})
	var message struct {
		ID uuid.UUID `json:"id"`
	}
	if res.StatusCode != 201 || json.Unmarshal(raw, &message) != nil {
		t.Fatalf("message %d %s", res.StatusCode, raw)
	}
	resp, data := staff.do(t, "POST", "/api/v1/admin/projects/"+project.String()+"/decisions"+query, map[string]any{
		"message_id": message.ID, "owner_id": id, "title": "Retention period", "decision": "Keep activity for a year", "reason": "Support reporting",
	})
	if resp.StatusCode != 201 {
		t.Fatalf("proposal %d %s", resp.StatusCode, data)
	}
	var out struct {
		Decision struct {
			ID string `json:"id"`
		} `json:"decision"`
	}
	if err := json.Unmarshal(data, &out); err != nil {
		t.Fatal(err)
	}
	move := func(who *testAPI, state string, want int) {
		t.Helper()
		response, raw := who.do(t, "POST", "/api/v1/decisions/"+out.Decision.ID+"/transition"+query, map[string]string{"state": state})
		if response.StatusCode != want {
			t.Fatalf("%s got %d expected %d: %s", state, response.StatusCode, want, raw)
		}
	}
	for reader, permitted := range map[*testAPI]bool{peer: false, owner: true, staff: true} {
		resp, body := reader.do(t, "GET", "/api/v1/projects/"+project.String()+"/decisions"+query, nil)
		if resp.StatusCode != 200 || !strings.Contains(string(body), "Retention period") || strings.Contains(string(body), "Private rationale") != permitted || strings.Contains(string(body), message.ID.String()) != permitted {
			t.Fatalf("message visibility %v %s", permitted, body)
		}
	}
	move(owner, "accepted", 409)
	move(staff, "discussing", 204)
	move(staff, "accepted", 403)
	move(peer, "accepted", 404)
	move(owner, "accepted", 204)
	move(owner, "accepted", 409)
	move(staff, "implemented", 204)
	move(staff, "verified", 204)
	move(staff, "superseded", 204)
	resp, data = owner.do(t, "GET", "/api/v1/projects/"+project.String()+"/decisions", nil)
	if resp.StatusCode != 200 || !strings.Contains(string(data), "accepted") || !strings.Contains(string(data), "superseded") {
		t.Fatalf("history: %s", data)
	}
}

func TestStudioImplicitOrgDoesNotBorrowRole(t *testing.T) {
	low := seedOrg(t, "000 staff only")
	ensureStaffUser(t, low)
	ensureStaffUser(t, seedOrg(t, "ZZ Administrator"))
	if _, err := admin.Exec(t.Context(), "UPDATE studio_grants SET role='staff' WHERE organization_id=$1", low); err != nil {
		t.Fatal(err)
	}
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	for _, suffix := range []string{"", "?org=" + low.String()} {
		resp, data := staff.do(t, "POST", "/api/v1/admin/clients"+suffix, map[string]string{"name": "Unauthorized", "email": "reject@example.com"})
		if resp.StatusCode != 404 {
			t.Fatalf("borrowed authority %d %s", resp.StatusCode, data)
		}
	}
}

func TestProjectLeadCannotIssueInvitations(t *testing.T) {
	org := seedOrg(t, "Project management")
	ensureStaffUser(t, org)
	if _, err := admin.Exec(t.Context(), "UPDATE studio_grants SET role='project_lead' WHERE organization_id=$1", org); err != nil {
		t.Fatal(err)
	}
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	resp, data := staff.do(t, "GET", "/api/v1/admin/organizations", nil)
	if resp.StatusCode != 200 || !strings.Contains(string(data), "project_lead") {
		t.Fatalf("role missing %d", resp.StatusCode)
	}
	resp, _ = staff.do(t, "POST", "/api/v1/admin/projects/"+org.String()+"/members?org="+org.String(), map[string]any{"email": "invite@example.com", "role": "stakeholder", "invite": true})
	if resp.StatusCode != 403 {
		t.Fatalf("invite permission got %d", resp.StatusCode)
	}
}

func TestPrivateBriefAndPreferences(t *testing.T) {
	client := newTestAPI(t)
	email := uuid.NewString() + "@example.com"
	run := func(a *testAPI, m, p string, body any, status int) string {
		t.Helper()
		res, data := a.do(t, m, "/api/v1/"+p, body)
		if res.StatusCode != status {
			t.Fatalf("%s %s %d, want %d: %s", m, p, res.StatusCode, status, data)
		}
		return string(data)
	}
	var e struct {
		ID uuid.UUID `json:"id"`
	}
	if err := json.Unmarshal([]byte(run(client, "POST", "enquiries", map[string]any{"email": email, "name": "Robin", "workspace_consent": true, "message": "Plan an accessible route."}, 201)), &e); err != nil {
		t.Fatal(err)
	}
	run(client, "POST", "auth/verify", map[string]string{"kind": "client", "token": tokenFromMail(t, client.mailer.LastTo(email))}, 200)
	org := seedOrg(t, "Brief team")
	ensureStaffUser(t, org)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	if _, err := admin.Exec(t.Context(), "UPDATE studio_grants SET role='founder' WHERE organization_id=$1", org); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_, _ = admin.Exec(context.Background(), "UPDATE studio_grants SET role='admin' WHERE organization_id=$1", org)
	})
	peer := newTestAPI(t)
	other := uuid.NewString() + "@example.com"
	seedUser(t, other)
	signIn(t, peer, other)
	path := "workspace/enquiries/" + e.ID.String() + "/brief"
	draft := map[string]any{"answers": map[string]string{"vision": "Confidential vision"}, "revision": 0, "submit": false}
	run(peer, "PUT", path, draft, 404)
	run(client, "PUT", path, draft, 200)
	run(client, "PUT", path, draft, 409)
	if !strings.Contains(run(client, "GET", "workspace/enquiries", nil, 200), "Confidential vision") {
		t.Fatal("missing own draft")
	}
	if strings.Contains(run(staff, "GET", "enquiries?org="+org.String(), nil, 200), "Confidential vision") {
		t.Fatal("founder saw draft")
	}
	draft["revision"] = 1
	draft["submit"] = true
	run(client, "PUT", path, draft, 200)
	draft["revision"] = 2
	run(client, "PUT", path, draft, 409)
	if !strings.Contains(run(staff, "GET", "enquiries?org="+org.String(), nil, 200), "Confidential vision") {
		t.Fatal("submission not shared")
	}
	run(staff, "POST", "admin/enquiries/"+e.ID.String()+"/assess?org="+org.String(), nil, 200)
	if !strings.Contains(run(client, "GET", "workspace/enquiries", nil, 200), "assessing") {
		t.Fatal("assessment stage not visible")
	}
	pref := "workspace/notification-preferences"
	for _, choice := range []bool{true, false} {
		if !strings.Contains(run(client, "PUT", pref, map[string]any{"marketing": choice}, 200), `"marketing":`+strconv.FormatBool(choice)) {
			t.Fatal("marketing grant or withdrawal missing")
		}
	}
	run(client, "PUT", pref, map[string]any{"preferences": []map[string]string{{"event_type": "auth.sign_in"}}}, 400)
	run(staff, "POST", "admin/projects", map[string]any{"name": "Agreed work", "organization_id": org, "enquiry_id": e.ID}, 201)
	listing := run(client, "GET", "workspace/enquiries", nil, 200)
	if !strings.Contains(listing, "won") || strings.Contains(listing, "Agreed work") {
		t.Fatal("activation leaked project or missed stage")
	}
}

func TestCancelInvitationPreventsAcceptance(t *testing.T) {
	org := seedOrg(t, "Cancellation")
	other := seedOrg(t, "Other org")
	ensureStaffUser(t, org)
	ensureStaffUser(t, other)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	email := uuid.NewString() + "@example.invalid"
	base := "/api/v1/admin/invitations"
	resp, data := staff.do(t, "POST", base, map[string]any{"organization_id": org, "email": email, "role": "client"})
	if resp.StatusCode != 201 {
		t.Fatalf("create %d %s", resp.StatusCode, data)
	}
	var created struct{ ID string }
	if err := json.Unmarshal(data, &created); err != nil {
		t.Fatal(err)
	}
	token := tokenFromMail(t, staff.mailer.LastTo(email))
	resp, data = staff.do(t, "GET", base+"?org="+org.String(), nil)
	if resp.StatusCode != 200 || !strings.Contains(string(data), email) {
		t.Fatalf("list %d %s", resp.StatusCode, data)
	}
	for i, tenant := range []uuid.UUID{other, org, org} {
		resp, _ = staff.do(t, "POST", base+"/"+created.ID+"/cancel?org="+tenant.String(), nil)
		if resp.StatusCode != []int{404, 200, 404}[i] {
			t.Fatalf("attempt %d got %d", i, resp.StatusCode)
		}
	}
	client := newTestAPI(t)
	resp, _ = client.do(t, "POST", "/api/v1/invitations/accept", map[string]string{"token": token})
	if resp.StatusCode < 400 || resp.StatusCode >= 500 {
		t.Fatalf("canceled token returned %d", resp.StatusCode)
	}
	var active int
	if err := admin.QueryRow(t.Context(), `SELECT count(*) FROM organization_memberships m JOIN identities i ON i.user_id=m.user_id WHERE i.email_normalized=$1`, email).Scan(&active); err != nil || active != 0 {
		t.Fatal("canceled assignment granted access")
	}
}
