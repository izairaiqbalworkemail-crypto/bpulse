package integration

import (
	"context"
	"errors"
	"testing"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// messageFixture builds a project with two participants and a conversation
// they are both in.
func messageFixture(t *testing.T) (orgID, projectID, sender, recipient, conversationID uuid.UUID) {
	t.Helper()
	orgID = seedOrg(t, "Messaging "+uuid.NewString()[:6])
	sender = seedUser(t, "sender-"+uuid.NewString()[:8]+"@example.com")
	recipient = seedUser(t, "recipient-"+uuid.NewString()[:8]+"@example.com")

	projectID = seedProject(t, orgID, "MSG-"+uuid.NewString()[:6])
	addMembership(t, orgID, sender, "client")
	addMembership(t, orgID, recipient, "client")
	addParticipant(t, projectID, orgID, sender, "stakeholder", "published")
	addParticipant(t, projectID, orgID, recipient, "stakeholder", "published")

	conversationID = seedConversation(t, orgID, &projectID, sender, recipient)
	return
}

// TestListConversationsRequiresPublishedProjectAccess is the regression for a
// real bug: the list query excluded a conversation when *any* participant row
// on its project was revoked, instead of checking the caller's own access. A
// client with valid access saw an empty inbox.
func TestListConversationsRequiresPublishedProjectAccess(t *testing.T) {
	orgID, projectID, sender, recipient, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)

	rows, err := svc.ListConversations(context.Background(), platform.Actor{UserID: recipient}, orgID, 50)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(rows) != 1 || rows[0].ID != conversationID {
		t.Fatalf("a client with published access saw %d conversations, want the seeded one", len(rows))
	}

	// Revoke the caller's project access. The conversation must disappear from
	// their list even though the organization membership still exists.
	if _, err := admin.Exec(context.Background(), `
		UPDATE project_participants SET revoked_at = now()
		 WHERE project_id = $1 AND user_id = $2`, projectID, recipient); err != nil {
		t.Fatal(err)
	}

	rows, err = svc.ListConversations(context.Background(), platform.Actor{UserID: recipient}, orgID, 50)
	if err != nil {
		t.Fatalf("list after revocation: %v", err)
	}
	for _, row := range rows {
		if row.ID == conversationID {
			t.Fatal("a conversation remained listed after project access was revoked")
		}
	}

	// The other participant is unaffected.
	rows, err = svc.ListConversations(context.Background(), platform.Actor{UserID: sender}, orgID, 50)
	if err != nil {
		t.Fatalf("list for sender: %v", err)
	}
	if len(rows) != 1 {
		t.Fatalf("another participant's list changed: %d conversations", len(rows))
	}
}

func TestSendPersistsMessageAndOutboxTogether(t *testing.T) {
	orgID, _, sender, recipient, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)

	operationID := uuid.New()
	msg, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Sender",
		Body:           "The revised booking flow is ready to review.",
		OperationID:    &operationID,
		IP:             "10.2.0.1",
	})
	if err != nil {
		t.Fatalf("send: %v", err)
	}
	if msg.ID == uuid.Nil {
		t.Fatal("no message id returned")
	}

	// The outbox event is written in the same transaction as the message.
	var outbox int
	if err := admin.QueryRow(context.Background(), `
		SELECT count(*) FROM outbox_events
		 WHERE aggregate_type = 'message' AND aggregate_id = $1`, msg.ID).Scan(&outbox); err != nil {
		t.Fatal(err)
	}
	if outbox != 1 {
		t.Fatalf("outbox events = %d, want 1", outbox)
	}

	// The other participant has an in-app notification.
	var notifications int
	if err := admin.QueryRow(context.Background(), `
		SELECT count(*) FROM notifications
		 WHERE user_id = $1 AND resource_id = $2 AND kind = 'message'`, recipient, msg.ID).Scan(&notifications); err != nil {
		t.Fatal(err)
	}
	if notifications != 1 {
		t.Fatalf("notifications = %d, want 1", notifications)
	}

	// The author does not notify themselves.
	var selfNotifications int
	if err := admin.QueryRow(context.Background(), `
		SELECT count(*) FROM notifications
		 WHERE user_id = $1 AND resource_id = $2`, sender, msg.ID).Scan(&selfNotifications); err != nil {
		t.Fatal(err)
	}
	if selfNotifications != 0 {
		t.Fatalf("the author received %d notifications for their own message", selfNotifications)
	}
}

// TestSendIsIdempotentByOperationID is the retry guarantee: a network retry
// must not produce a second message.
func TestSendIsIdempotentByOperationID(t *testing.T) {
	orgID, _, sender, _, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)

	operationID := uuid.New()
	in := messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Sender",
		Body:           "Please review the latest build.",
		OperationID:    &operationID,
	}

	first, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, in)
	if err != nil {
		t.Fatalf("first send: %v", err)
	}
	second, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, in)
	if err != nil {
		t.Fatalf("second send: %v", err)
	}

	if first.ID != second.ID {
		t.Fatalf("retry created a new message: %s then %s", first.ID, second.ID)
	}

	var count int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM messages WHERE conversation_id = $1`, conversationID).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("messages = %d, want 1", count)
	}
	actor := platform.Actor{UserID: sender}
	if _, err := svc.ToggleSave(t.Context(), actor, orgID, first.ID); err != nil {
		t.Fatal(err)
	}
	items, _, err := svc.SearchMessages(t.Context(), actor, orgID, conversationID, "", 20, "latest", true)
	if err != nil || len(items) != 1 || !items[0].Saved || !items[0].Mine {
		t.Fatalf("saved search failed: %v", err)
	}
	if _, err := admin.Exec(t.Context(), "UPDATE conversation_participants SET left_at=now() WHERE user_id=$1 AND conversation_id=$2", sender, conversationID); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Send(t.Context(), actor, in); err == nil {
		t.Fatal("retry after removal returned message")
	}

}

func TestNonParticipantCannotReadConversation(t *testing.T) {
	orgID, _, _, _, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)

	// A member of the organization who is not in this conversation.
	outsider := seedUser(t, "outsider-"+uuid.NewString()[:8]+"@example.com")
	addMembership(t, orgID, outsider, "client")

	if _, err := svc.GetConversation(context.Background(), platform.Actor{UserID: outsider}, orgID, conversationID); err == nil {
		t.Fatal("a non-participant read a conversation")
	}
}

func TestCrossTenantCannotReadConversation(t *testing.T) {
	_, _, sender, _, conversationID := messageFixture(t)
	otherOrg := seedOrg(t, "Other "+uuid.NewString()[:6])

	svc := messaging.NewService(db, nil)
	if _, err := svc.GetConversation(context.Background(), platform.Actor{UserID: sender}, otherOrg, conversationID); err == nil {
		t.Fatal("a conversation was read through the wrong organization")
	}
}

func TestRevokedProjectAccessBlocksRead(t *testing.T) {
	orgID, projectID, sender, _, conversationID := messageFixture(t)

	// Revoke project access but leave the organization membership and the
	// conversation participant row intact.
	if _, err := admin.Exec(context.Background(), `
		UPDATE project_participants SET revoked_at = now()
		 WHERE project_id = $1 AND user_id = $2`, projectID, sender); err != nil {
		t.Fatal(err)
	}

	svc := messaging.NewService(db, nil)
	if _, err := svc.GetConversation(context.Background(), platform.Actor{UserID: sender}, orgID, conversationID); err == nil {
		t.Fatal("revoked project access still allowed reading the conversation")
	}
}

func TestMarkReadClearsUnread(t *testing.T) {
	orgID, _, sender, recipient, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)

	if _, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Sender",
		Body:           "Unread for the recipient.",
	}); err != nil {
		t.Fatalf("send: %v", err)
	}

	before, err := svc.GetConversation(context.Background(), platform.Actor{UserID: recipient}, orgID, conversationID)
	if err != nil {
		t.Fatalf("get conversation: %v", err)
	}
	if before.Unread != 1 {
		t.Fatalf("unread = %d, want 1", before.Unread)
	}

	if err := svc.MarkRead(context.Background(), platform.Actor{UserID: recipient}, orgID, conversationID); err != nil {
		t.Fatalf("mark read: %v", err)
	}

	after, err := svc.GetConversation(context.Background(), platform.Actor{UserID: recipient}, orgID, conversationID)
	if err != nil {
		t.Fatalf("get conversation: %v", err)
	}
	if after.Unread != 0 {
		t.Fatalf("unread after reading = %d, want 0", after.Unread)
	}
}

func TestDraftRevisionConflict(t *testing.T) {
	orgID, _, sender, _, conversationID := messageFixture(t)
	svc := messaging.NewService(db, nil)
	actor := platform.Actor{UserID: sender}

	first, err := svc.PutDraft(context.Background(), actor, orgID, conversationID, "draft one", 0)
	if err != nil {
		t.Fatalf("first draft: %v", err)
	}

	second, err := svc.PutDraft(context.Background(), actor, orgID, conversationID, "draft two", first.Revision)
	if err != nil {
		t.Fatalf("second draft: %v", err)
	}
	if second.Revision != first.Revision+1 {
		t.Fatalf("revision = %d, want %d", second.Revision, first.Revision+1)
	}

	if _, err := svc.PutDraft(t.Context(), actor, orgID, conversationID, "unloaded", 0); err == nil {
		t.Fatal("revision zero overwrote saved draft")
	}
	// A stale tab writing the old revision must be refused.
	if _, err := svc.PutDraft(context.Background(), actor, orgID, conversationID, "stale", first.Revision); err == nil {
		t.Fatal("a stale draft revision overwrote a newer one")
	} else {
		var p *platform.Problem
		if !errors.As(err, &p) || p.Status != 409 {
			t.Fatalf("expected a 409 conflict, got %v", err)
		}
	}
}

func TestClosedConversationRejectsSend(t *testing.T) {
	orgID, _, sender, _, conversationID := messageFixture(t)

	if _, err := admin.Exec(context.Background(),
		`UPDATE conversations SET status = 'closed' WHERE id = $1`, conversationID); err != nil {
		t.Fatal(err)
	}

	svc := messaging.NewService(db, nil)
	_, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		Body:           "This should not be accepted.",
	})
	if err == nil {
		t.Fatal("a closed conversation accepted a message")
	}
}

func TestThreadRequestStaysInSourceConversation(t *testing.T) {
	org, _, user, reader, thread := messageFixture(t)
	svc := messaging.NewService(db, nil)
	actor := platform.Actor{UserID: user}
	in := messaging.SendInput{OrganizationID: org, ConversationID: thread, AuthorID: user, Body: "Original"}
	source, err := svc.Send(t.Context(), actor, in)
	if err != nil {
		t.Fatal(err)
	}
	in.Request = &messaging.ThreadRequest{Outcome: "Shorten signup", Criteria: "Two fields"}
	if _, err := svc.Send(t.Context(), actor, in); err == nil {
		t.Fatal("missing source accepted")
	}
	in.ReplyToID = &source.ID
	other := seedConversation(t, org, nil, user, reader)
	in.ConversationID = other
	if _, err := svc.Send(t.Context(), actor, in); err == nil {
		t.Fatal("cross-thread source accepted")
	}
	in.ConversationID = thread
	op := uuid.New()
	in.OperationID = &op
	for range 2 {
		row, err := svc.Send(t.Context(), actor, in)
		if err != nil || row.Request == nil || row.Request.Criteria != "Two fields" {
			t.Fatalf("send request %v", err)
		}
	}
	page, _, err := svc.ListMessages(t.Context(), platform.Actor{UserID: reader}, org, thread, "", 10)
	if err != nil || len(page) != 2 || page[0].Request == nil || page[0].Request.Outcome != "Shorten signup" || page[0].ReplyToID == nil || *page[0].ReplyToID != source.ID {
		t.Fatalf("source or request lost %v", err)
	}
}
