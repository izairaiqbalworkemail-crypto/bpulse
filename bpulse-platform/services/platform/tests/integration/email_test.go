package integration

import (
	"context"
	"errors"
	"testing"

	"github.com/google/uuid"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/jobs"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// failingMailer always fails, simulating a provider outage.
type failingMailer struct{ calls int }

func (f *failingMailer) Send(context.Context, platform.Mail) (string, error) {
	f.calls++
	return "", errors.New("provider unavailable")
}

// TestEmailDeliveryIsRecordedAfterSend proves the happy path: the worker
// sends, the delivery row records the provider id and the message is still
// visible in the portal.
func TestEmailDeliveryIsRecordedAfterSend(t *testing.T) {
	orgID, _, sender, _, conversationID := messageFixture(t)

	mailer := &platform.CaptureMailer{}
	emailer := notifications.NewEmailer(db, mailer, cfg)

	msg, err := messaging.NewService(db, nil).Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Aneeb",
		Body:           "The booking calendar is ready for your review.",
	})
	if err != nil {
		t.Fatalf("send: %v", err)
	}

	// Relay then process, exactly as the worker does.
	relay := notifications.NewRelay(db)
	if _, err := relay.Run(context.Background(), 100); err != nil {
		t.Fatalf("relay: %v", err)
	}

	reg := jobs.NewRegistry()
	reg.Register("email.message_notification", emailer.HandleMessageNotification)
	worker := jobs.NewWorker(db, reg, "test", nil)

	for i := 0; i < 5; i++ {
		if _, err := worker.RunOnce(context.Background()); err != nil {
			t.Fatalf("run: %v", err)
		}
	}

	if len(mailer.Sent) == 0 {
		t.Fatal("no email was sent")
	}

	var (
		status        string
		provider      string
		recipientAddr string
	)
	if err := admin.QueryRow(context.Background(), `
		SELECT status, coalesce(provider_message_id, ''), recipient
		  FROM email_deliveries
		 WHERE message_id = $1`, msg.ID).Scan(&status, &provider, &recipientAddr); err != nil {
		t.Fatalf("delivery row missing: %v", err)
	}
	if status != "accepted" {
		t.Fatalf("delivery status = %q, want accepted", status)
	}
	if provider == "" {
		t.Fatal("no provider message id was recorded")
	}
	if recipientAddr == "" {
		t.Fatal("no recipient was recorded")
	}

	// The message is still readable after the email was attempted.
	var stillThere int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM messages WHERE id = $1 AND status = 'published'`, msg.ID).Scan(&stillThere); err != nil {
		t.Fatal(err)
	}
	if stillThere != 1 {
		t.Fatal("the message disappeared after the email was sent")
	}
}

// TestEmailOutageDoesNotLoseTheMessage is the failure guarantee: a provider
// outage leaves the message intact and the job retryable.
func TestEmailOutageDoesNotLoseTheMessage(t *testing.T) {
	orgID, _, sender, _, conversationID := messageFixture(t)

	mailer := &failingMailer{}
	emailer := notifications.NewEmailer(db, mailer, cfg)

	msg, err := messaging.NewService(db, nil).Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Aneeb",
		Body:           "This message must survive a mail outage.",
	})
	if err != nil {
		t.Fatalf("send: %v", err)
	}

	relay := notifications.NewRelay(db)
	if _, err := relay.Run(context.Background(), 100); err != nil {
		t.Fatalf("relay: %v", err)
	}

	var jobID uuid.UUID
	if err := admin.QueryRow(context.Background(), `
		SELECT id FROM platform_jobs
		 WHERE kind = 'email.message_notification' AND payload->>'message_id' = $1`, msg.ID.String()).Scan(&jobID); err != nil {
		t.Fatalf("no job for the message: %v", err)
	}

	reg := jobs.NewRegistry()
	reg.Register("email.message_notification", emailer.HandleMessageNotification)
	worker := jobs.NewWorker(db, reg, "test", nil)

	if _, err := worker.RunOnce(context.Background()); err != nil {
		t.Fatalf("run: %v", err)
	}

	// The job is retryable, not dead.
	var state string
	if err := admin.QueryRow(context.Background(), `SELECT state FROM platform_jobs WHERE id = $1`, jobID).Scan(&state); err != nil {
		t.Fatal(err)
	}
	if state != "retry_wait" {
		t.Fatalf("job state = %q, want retry_wait", state)
	}

	// A failed delivery is recorded, and the message still exists.
	var deliveryStatus string
	if err := admin.QueryRow(context.Background(),
		`SELECT status FROM email_deliveries WHERE message_id = $1`, msg.ID).Scan(&deliveryStatus); err != nil {
		t.Fatalf("delivery row missing: %v", err)
	}
	if deliveryStatus != "failed" {
		t.Fatalf("delivery status = %q, want failed", deliveryStatus)
	}

	var stillThere int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM messages WHERE id = $1 AND status = 'published'`, msg.ID).Scan(&stillThere); err != nil {
		t.Fatal(err)
	}
	if stillThere != 1 {
		t.Fatal("the message was lost during a mail outage")
	}
}

func TestResendReceiptAndLedgerAreAtomic(t *testing.T) {
	ctx := t.Context()
	provider := uuid.NewString()
	org := seedOrg(t, "Delivery events")
	if _, err := admin.Exec(ctx, `INSERT INTO email_deliveries
 (organization_id,template,recipient,subject,provider_message_id,status)
 VALUES ($1,'test','test@example.invalid','Test',$2,'accepted')`, org, provider); err != nil {
		t.Fatal(err)
	}
	mail := notifications.NewEmailer(db, &platform.CaptureMailer{}, cfg)
	key := uuid.NewString()
	if err := mail.RecordResendEvent(ctx, key, "email.delivered", provider, "invalid"); err == nil {
		t.Fatal("failed delivery update committed its receipt")
	}
	for _, event := range [][3]string{
		{key, "email.delivered", "delivered"},
		{key, "email.complained", "complained"},
		{uuid.NewString(), "email.sent", "accepted"},
	} {
		if err := mail.RecordResendEvent(ctx, event[0], event[1], provider, event[2]); err != nil {
			t.Fatal(err)
		}
	}
	var status string
	var receipts int
	if err := admin.QueryRow(ctx, `SELECT status,
 (SELECT count(*) FROM inbound_events WHERE provider='resend' AND payload->>'email_id'=$1)
 FROM email_deliveries WHERE provider_message_id=$1 AND final_at IS NOT NULL`, provider).Scan(&status, &receipts); err != nil {
		t.Fatal(err)
	}
	if status != "delivered" || receipts != 2 {
		t.Fatalf("status %s, receipts %d", status, receipts)
	}
}

func TestReceiptBeforeWorkerAcceptance(t *testing.T) {
	org, _, sender, _, conv := messageFixture(t)
	mailer := &platform.CaptureMailer{}
	emailer := notifications.NewEmailer(db, mailer, cfg)
	ctx := t.Context()
	msg, err := messaging.NewService(db, nil).Send(ctx, platform.Actor{UserID: sender}, messaging.SendInput{OrganizationID: org, ConversationID: conv, AuthorID: sender, Body: "Review"})
	if err != nil {
		t.Fatal(err)
	}
	provider := "early-" + uuid.NewString()
	if err := emailer.RecordResendEvent(ctx, uuid.NewString(), "email.delivered", provider, "delivered"); err != nil {
		t.Fatal(err)
	}
	workerMailer := notifications.NewEmailer(db, fixedProvider{provider}, cfg)
	if _, err := notifications.NewRelay(db).Run(ctx, 500); err != nil {
		t.Fatal(err)
	}
	reg := jobs.NewRegistry()
	reg.Register("email.message_notification", workerMailer.HandleMessageNotification)
	w := jobs.NewWorker(db, reg, "early-test", nil)
	for range 10 {
		if ok, err := w.RunOnce(ctx); err != nil {
			t.Fatal(err)
		} else if !ok {
			break
		}
	}
	var status string
	if err := admin.QueryRow(ctx, "SELECT status FROM email_deliveries WHERE message_id=$1 AND provider_message_id=$2", msg.ID, provider).Scan(&status); err != nil || status != "delivered" {
		t.Fatalf("lost early receipt %s %v", status, err)
	}
}

type fixedProvider struct{ id string }

func (m fixedProvider) Send(context.Context, platform.Mail) (string, error) { return m.id, nil }
