package integration

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/jobs"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

func enqueueJob(t *testing.T, kind string, maxAttempts int) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	if err := db.StaffSystem(context.Background(), func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `
			INSERT INTO platform_jobs (kind, payload, max_attempts)
			VALUES ($1, '{}'::jsonb, $2) RETURNING id`, kind, maxAttempts).Scan(&id)
	}); err != nil {
		t.Fatalf("enqueue: %v", err)
	}
	return id
}

func jobState(t *testing.T, id uuid.UUID) (state string, attempts int) {
	t.Helper()
	if err := admin.QueryRow(context.Background(),
		`SELECT state, attempts FROM platform_jobs WHERE id = $1`, id).Scan(&state, &attempts); err != nil {
		t.Fatalf("read job: %v", err)
	}
	return state, attempts
}

func TestJobSucceedsAfterTransientFailure(t *testing.T) {
	id := enqueueJob(t, "test.transient", 5)

	attempts := 0
	reg := jobs.NewRegistry()
	reg.Register("test.transient", func(context.Context, []byte) error {
		attempts++
		if attempts < 3 {
			return errors.New("temporary provider failure")
		}
		return nil
	})

	worker := jobs.NewWorker(db, reg, "test", nil)
	ctx := context.Background()

	for i := 0; i < 3; i++ {
		makeDue(t, id)
		ok, err := worker.RunOnce(ctx)
		if err != nil {
			t.Fatalf("run: %v", err)
		}
		if !ok {
			t.Fatalf("no job claimed on attempt %d", i+1)
		}
	}

	state, count := jobState(t, id)
	if state != "succeeded" {
		t.Fatalf("state = %q, want succeeded", state)
	}
	if count != 3 {
		t.Fatalf("attempts = %d, want 3", count)
	}
}

func TestJobDeadLettersAfterMaxAttempts(t *testing.T) {
	id := enqueueJob(t, "test.always_fails", 2)

	reg := jobs.NewRegistry()
	reg.Register("test.always_fails", func(context.Context, []byte) error {
		return errors.New("permanent failure")
	})

	worker := jobs.NewWorker(db, reg, "test", nil)
	ctx := context.Background()

	// First attempt schedules a retry; the second exhausts the budget.
	for i := 0; i < 2; i++ {
		makeDue(t, id)
		if _, err := worker.RunOnce(ctx); err != nil {
			t.Fatalf("run: %v", err)
		}
	}

	state, attempts := jobState(t, id)
	if state != "dead" {
		t.Fatalf("state = %q, want dead", state)
	}
	if attempts != 2 {
		t.Fatalf("attempts = %d, want 2", attempts)
	}
}

func TestUnknownJobKindDeadLetters(t *testing.T) {
	id := enqueueJob(t, "test.unregistered", 3)
	worker := jobs.NewWorker(db, jobs.NewRegistry(), "test", nil)

	if _, err := worker.RunOnce(context.Background()); err != nil {
		t.Fatalf("run: %v", err)
	}

	state, _ := jobState(t, id)
	if state != "dead" {
		t.Fatalf("state = %q, want dead", state)
	}
}

func TestRelayPromotesOutboxToJobs(t *testing.T) {
	orgID, _, sender, recipient, conversationID := messageFixture(t)

	svc := messaging.NewService(db, nil)
	if _, err := svc.Send(context.Background(), platform.Actor{UserID: sender}, messaging.SendInput{
		OrganizationID: orgID,
		ConversationID: conversationID,
		AuthorID:       sender,
		AuthorKind:     "client",
		AuthorName:     "Sender",
		Body:           "Relay this to the recipient.",
	}); err != nil {
		t.Fatalf("send: %v", err)
	}

	var pendingBefore int
	if err := admin.QueryRow(context.Background(),
		`SELECT count(*) FROM outbox_events WHERE relayed_at IS NULL`).Scan(&pendingBefore); err != nil {
		t.Fatal(err)
	}
	if pendingBefore == 0 {
		t.Fatal("no pending outbox event after sending")
	}

	relay := notifications.NewRelay(db)
	moved, err := relay.Run(context.Background(), 100)
	if err != nil {
		t.Fatalf("relay: %v", err)
	}
	if moved == 0 {
		t.Fatal("relay moved nothing")
	}

	var jobsForMessage int
	if err := admin.QueryRow(context.Background(), `
		SELECT count(*) FROM platform_jobs
		 WHERE kind = 'email.message_notification'
		   AND payload->>'recipient_id' = $1`, recipient.String()).Scan(&jobsForMessage); err != nil {
		t.Fatal(err)
	}
	if jobsForMessage == 0 {
		t.Fatal("no email job was created for the recipient")
	}
}

func TestStaleJobsAreRequeued(t *testing.T) {
	id := enqueueJob(t, "test.stale", 5)

	// Simulate a worker that died mid-run.
	if _, err := admin.Exec(context.Background(), `
		UPDATE platform_jobs SET state = 'running', locked_at = now() - interval '1 hour', locked_by = 'dead-worker'
		 WHERE id = $1`, id); err != nil {
		t.Fatal(err)
	}

	worker := jobs.NewWorker(db, jobs.NewRegistry(), "test", nil)
	n, err := worker.RequeueStale(context.Background(), 5*time.Minute)
	if err != nil {
		t.Fatalf("requeue: %v", err)
	}
	if n != 1 {
		t.Fatalf("requeued %d jobs, want 1", n)
	}

	state, _ := jobState(t, id)
	if state != "ready" {
		t.Fatalf("state = %q, want ready", state)
	}
}

// makeDue moves a backed-off job to now, which is what time would do. A real
// retry waits seconds to minutes; a test must not.
func makeDue(t *testing.T, id uuid.UUID) {
	t.Helper()
	if _, err := admin.Exec(context.Background(),
		`UPDATE platform_jobs SET run_at = now() WHERE id = $1`, id); err != nil {
		t.Fatalf("make due: %v", err)
	}
}
