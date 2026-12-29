package integration

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/google/uuid"
)

// ensureStaffUser seeds the allowlisted staff identity once; other tests seed
// the same address, so an existing row is fine.
func ensureStaffUser(t *testing.T, org uuid.UUID) {
	t.Helper()
	var exists bool
	if err := admin.QueryRow(t.Context(), `
		SELECT EXISTS (SELECT 1 FROM identities WHERE email_normalized = 'staff@example.com')`).Scan(&exists); err != nil {
		t.Fatalf("check staff identity: %v", err)
	}
	if !exists {
		seedUser(t, "staff@example.com")
	}
	if _, err := admin.Exec(t.Context(), `INSERT INTO studio_grants(organization_id,user_id,role)
      SELECT $1,user_id,'admin' FROM identities WHERE email_normalized='staff@example.com'`, org); err != nil {
		t.Fatal(err)
	}
}

type deliverablePayload struct {
	Deliverable struct {
		ID       uuid.UUID `json:"id"`
		Status   string    `json:"status"`
		Versions []struct {
			ID      uuid.UUID `json:"id"`
			Number  int       `json:"number"`
			Status  string    `json:"status"`
			Reviews []struct {
				Action    string `json:"action"`
				Note      string `json:"note"`
				ActorName string `json:"actor_name"`
			} `json:"reviews"`
		} `json:"versions"`
	} `json:"deliverable"`
}

// TestDeliveryLifecycle walks the Gate 3 journey: the studio submits version
// one, the client requests changes, the studio submits version two, the
// client approves exactly that version, and every stale or repeated action
// lands where it should.
func TestDeliveryLifecycle(t *testing.T) {
	orgID := seedOrg(t, "Delivery Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "DLV-"+uuid.NewString()[:6])

	clientEmail := "dlv-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")
	addParticipant(t, projectID, orgID, clientID, "stakeholder", "published")

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")

	client := newTestAPI(t)
	signInAs(t, client, clientEmail, "client")

	org := "?org=" + orgID.String()

	// 1 · The studio creates a deliverable with version 1.
	resp, body := staff.do(t, http.MethodPost,
		"/api/v1/admin/projects/"+projectID.String()+"/deliverables"+org, map[string]any{
			"title":         "Checkout flow",
			"summary":       "The new three-step checkout.",
			"what_changed":  "First complete build of the checkout flow.",
			"demo_url":      "https://demo.example/checkout",
			"testing_notes": "Use the sandbox card number.",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create = %d, body = %s", resp.StatusCode, body)
	}
	var created deliverablePayload
	if err := json.Unmarshal(body, &created); err != nil {
		t.Fatalf("decode: %v", err)
	}
	deliverableID := created.Deliverable.ID
	v1 := created.Deliverable.Versions[0].ID

	// 2 · The client sees it.
	resp, body = client.do(t, http.MethodGet,
		"/api/v1/projects/"+projectID.String()+"/deliverables", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("client list = %d, body = %s", resp.StatusCode, body)
	}
	var list struct {
		Deliverables []json.RawMessage `json:"deliverables"`
	}
	if err := json.Unmarshal(body, &list); err != nil || len(list.Deliverables) != 1 {
		t.Fatalf("client sees %d deliverables, want 1 (err %v, body %s)", len(list.Deliverables), err, body)
	}

	// 3 · The client requests changes on version 1 — with a note.
	resp, body = client.do(t, http.MethodPost,
		"/api/v1/deliverables/"+deliverableID.String()+"/versions/"+v1.String()+"/review", map[string]any{
			"action": "changes_requested",
			"note":   "The confirmation step hides the total on mobile.",
		})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("request changes = %d, body = %s", resp.StatusCode, body)
	}

	// 4 · The studio submits version 2; version 1 is superseded.
	resp, body = staff.do(t, http.MethodPost,
		"/api/v1/admin/deliverables/"+deliverableID.String()+"/versions"+org, map[string]any{
			"what_changed": "The total now stays visible on every step.",
			"demo_url":     "https://demo.example/checkout-v2",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("submit v2 = %d, body = %s", resp.StatusCode, body)
	}
	var v2payload struct {
		Version struct {
			ID uuid.UUID `json:"id"`
		} `json:"version"`
	}
	if err := json.Unmarshal(body, &v2payload); err != nil {
		t.Fatalf("decode v2: %v", err)
	}
	v2 := v2payload.Version.ID

	// 5 · Approving the stale version 1 is refused.
	resp, body = client.do(t, http.MethodPost,
		"/api/v1/deliverables/"+deliverableID.String()+"/versions/"+v1.String()+"/review", map[string]any{
			"action": "approved",
		})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("stale approval = %d, want 409, body = %s", resp.StatusCode, body)
	}

	// 6 · The client approves version 2.
	resp, body = client.do(t, http.MethodPost,
		"/api/v1/deliverables/"+deliverableID.String()+"/versions/"+v2.String()+"/review", map[string]any{
			"action": "approved",
		})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("approve v2 = %d, body = %s", resp.StatusCode, body)
	}
	var approved deliverablePayload
	if err := json.Unmarshal(body, &approved); err != nil {
		t.Fatalf("decode approved: %v", err)
	}
	if approved.Deliverable.Status != "approved" {
		t.Fatalf("deliverable status = %q, want approved", approved.Deliverable.Status)
	}
	for _, v := range approved.Deliverable.Versions {
		switch v.ID {
		case v1:
			if v.Status != "superseded" {
				t.Fatalf("v1 status = %q, want superseded", v.Status)
			}
			if len(v.Reviews) != 1 || v.Reviews[0].Action != "changes_requested" {
				t.Fatalf("v1 feedback history lost: %+v", v.Reviews)
			}
		case v2:
			if v.Status != "approved" {
				t.Fatalf("v2 status = %q, want approved", v.Status)
			}
			// Regression: review rows were once attached to a stale slice
			// pointer, so the approval vanished from the payload.
			if len(v.Reviews) != 1 || v.Reviews[0].Action != "approved" {
				t.Fatalf("v2 approval missing from payload: %+v", v.Reviews)
			}
		}
	}

	// 7 · Approving again is idempotent, not an error and not a second row.
	resp, _ = client.do(t, http.MethodPost,
		"/api/v1/deliverables/"+deliverableID.String()+"/versions/"+v2.String()+"/review", map[string]any{
			"action": "approved",
		})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("repeat approval = %d, want 200", resp.StatusCode)
	}
	var approvals int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM deliverable_reviews
		 WHERE version_id = $1 AND action = 'approved'`, v2).Scan(&approvals); err != nil {
		t.Fatalf("count approvals: %v", err)
	}
	if approvals != 1 {
		t.Fatalf("approvals = %d, want exactly 1", approvals)
	}

	// 8 · Resubmitting an approved deliverable is refused.
	resp, _ = staff.do(t, http.MethodPost,
		"/api/v1/admin/deliverables/"+deliverableID.String()+"/versions"+org, map[string]any{
			"what_changed": "An attempt to amend approved work.",
		})
	if resp.StatusCode != http.StatusConflict {
		t.Fatalf("resubmit after approval = %d, want 409", resp.StatusCode)
	}
}

// TestDeliveryAuthorization proves an outsider sees nothing and cannot
// review, and that an engineer-role participant cannot approve.
func TestDeliveryAuthorization(t *testing.T) {
	orgID := seedOrg(t, "Delivery Auth "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "DAU-"+uuid.NewString()[:6])

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")
	org := "?org=" + orgID.String()

	resp, body := staff.do(t, http.MethodPost,
		"/api/v1/admin/projects/"+projectID.String()+"/deliverables"+org, map[string]any{
			"title":        "Private work",
			"what_changed": "Initial version of private work.",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create = %d, body = %s", resp.StatusCode, body)
	}
	var created deliverablePayload
	if err := json.Unmarshal(body, &created); err != nil {
		t.Fatalf("decode: %v", err)
	}
	versionID := created.Deliverable.Versions[0].ID

	// An authenticated member of ANOTHER organization sees nothing.
	otherOrg := seedOrg(t, "Other Org "+uuid.NewString()[:6])
	outsiderEmail := "dlv-outsider-" + uuid.NewString()[:8] + "@example.com"
	outsiderID := seedUser(t, outsiderEmail)
	addMembership(t, otherOrg, outsiderID, "client")

	outsider := newTestAPI(t)
	signInAs(t, outsider, outsiderEmail, "client")

	resp, body = outsider.do(t, http.MethodGet,
		"/api/v1/projects/"+projectID.String()+"/deliverables", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("outsider list = %d", resp.StatusCode)
	}
	var list struct {
		Deliverables []json.RawMessage `json:"deliverables"`
	}
	if err := json.Unmarshal(body, &list); err != nil || len(list.Deliverables) != 0 {
		t.Fatalf("outsider sees %d deliverables, want 0", len(list.Deliverables))
	}

	resp, _ = outsider.do(t, http.MethodPost,
		"/api/v1/deliverables/"+created.Deliverable.ID.String()+"/versions/"+versionID.String()+"/review",
		map[string]any{"action": "approved"})
	if resp.StatusCode == http.StatusOK {
		t.Fatal("an outsider approved a deliverable")
	}

	// An engineer participant in the SAME org cannot approve either.
	engineerEmail := "dlv-engineer-" + uuid.NewString()[:8] + "@example.com"
	engineerID := seedUser(t, engineerEmail)
	addMembership(t, orgID, engineerID, "engineer")
	addParticipant(t, projectID, orgID, engineerID, "engineer", "published")

	engineer := newTestAPI(t)
	signInAs(t, engineer, engineerEmail, "client")

	resp, _ = engineer.do(t, http.MethodPost,
		"/api/v1/deliverables/"+created.Deliverable.ID.String()+"/versions/"+versionID.String()+"/review",
		map[string]any{"action": "approved"})
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("engineer approval = %d, want 403", resp.StatusCode)
	}
}

// TestDecisionsRecord proves the decision record round-trips and is scoped.
func TestDecisionsRecord(t *testing.T) {
	orgID := seedOrg(t, "Decision Org "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "DEC-"+uuid.NewString()[:6])

	clientEmail := "dec-client-" + uuid.NewString()[:8] + "@example.com"
	clientID := seedUser(t, clientEmail)
	addMembership(t, orgID, clientID, "client")
	addParticipant(t, projectID, orgID, clientID, "stakeholder", "published")

	ensureStaffUser(t, orgID)
	staff := newTestAPI(t)
	signInAs(t, staff, "staff@example.com", "staff")

	resp, body := staff.do(t, http.MethodPost,
		"/api/v1/admin/projects/"+projectID.String()+"/decisions?org="+orgID.String(), map[string]any{
			"title":        "Use managed PostgreSQL",
			"decision":     "The product database will be managed PostgreSQL.",
			"reason":       "Operational burden outweighs the cost difference.",
			"alternatives": "Self-hosted PostgreSQL; a document store.",
			"implications": "Hosting cost rises slightly; backup is included.",
		})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("record decision = %d, body = %s", resp.StatusCode, body)
	}

	client := newTestAPI(t)
	signInAs(t, client, clientEmail, "client")

	resp, body = client.do(t, http.MethodGet,
		"/api/v1/projects/"+projectID.String()+"/decisions", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("client decisions = %d, body = %s", resp.StatusCode, body)
	}
	var out struct {
		Decisions []struct {
			Title  string `json:"title"`
			Reason string `json:"reason"`
		} `json:"decisions"`
	}
	if err := json.Unmarshal(body, &out); err != nil || len(out.Decisions) != 1 {
		t.Fatalf("client sees %d decisions, want 1 (body %s)", len(out.Decisions), body)
	}
	if out.Decisions[0].Title != "Use managed PostgreSQL" {
		t.Fatalf("decision title = %q", out.Decisions[0].Title)
	}
}
