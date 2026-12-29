package integration

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/google/uuid"
)

func TestRelayIntakeDisabledWithoutContract(t *testing.T) {
	a := newTestAPI(t)
	resp, _ := a.do(t, http.MethodPost, "/api/v1/integrations/relay/v1/enquiries", map[string]any{
		"event_id": "evt-1",
		"name":     "Ada Lovelace",
		"email":    "ada-" + uuid.NewString()[:8] + "@example.com",
		"message":  "We need a customer workspace for launch.",
	})
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("disabled relay = %d, want 404", resp.StatusCode)
	}
}

func TestInAppPreferenceHidesNoticeWithoutDeletingHistory(t *testing.T) {
	orgID := seedOrg(t, "Notice "+uuid.NewString()[:6])
	projectID := seedProject(t, orgID, "NT-"+uuid.NewString()[:6])
	authorEmail := "author-" + uuid.NewString()[:8] + "@example.com"
	readerEmail := "reader-" + uuid.NewString()[:8] + "@example.com"
	authorID := seedUser(t, authorEmail)
	readerID := seedUser(t, readerEmail)
	addMembership(t, orgID, authorID, "client")
	addMembership(t, orgID, readerID, "client")
	addParticipant(t, projectID, orgID, authorID, "stakeholder", "published")
	addParticipant(t, projectID, orgID, readerID, "stakeholder", "published")

	if _, err := admin.Exec(t.Context(), `
		INSERT INTO notification_preferences (user_id, organization_id, event_type, email, in_app)
		VALUES ($1, $2, 'message.created', true, false)`, readerID, orgID); err != nil {
		t.Fatal(err)
	}

	conversationID := seedConversation(t, orgID, &projectID, authorID, readerID)

	author := newTestAPI(t)
	signInAs(t, author, authorEmail, "client")
	resp, body := author.do(t, http.MethodPost, "/api/v1/conversations/"+conversationID.String()+"/messages", map[string]any{
		"body": "The launch note is ready for review.",
	})
	if resp.StatusCode != http.StatusCreated && resp.StatusCode != http.StatusOK {
		t.Fatalf("send = %d %s", resp.StatusCode, body)
	}

	var notices int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM notifications
		 WHERE user_id = $1 AND event_type = 'message.created'`, readerID).Scan(&notices); err != nil {
		t.Fatal(err)
	}
	if notices == 0 {
		t.Fatal("preference erased the notice row")
	}
	var suppressed int
	if err := admin.QueryRow(t.Context(), `
		SELECT count(*) FROM notifications
		 WHERE user_id = $1 AND event_type = 'message.created' AND suppressed_at IS NOT NULL`, readerID).Scan(&suppressed); err != nil {
		t.Fatal(err)
	}
	if suppressed == 0 {
		t.Fatal("in-app preference did not suppress the notice")
	}

	reader := newTestAPI(t)
	signInAs(t, reader, readerEmail, "client")
	resp, body = reader.do(t, http.MethodGet, "/api/v1/workspace/notifications", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("notifications = %d %s", resp.StatusCode, body)
	}
	var page struct {
		Notifications []struct {
			Kind string `json:"kind"`
		} `json:"notifications"`
	}
	if err := json.Unmarshal(body, &page); err != nil {
		t.Fatal(err)
	}
	for _, item := range page.Notifications {
		if item.Kind == "message" {
			t.Fatal("suppressed message notice was presented")
		}
	}

	resp, body = reader.do(t, http.MethodGet, "/api/v1/conversations/"+conversationID.String()+"/messages", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("messages = %d %s", resp.StatusCode, body)
	}
}
