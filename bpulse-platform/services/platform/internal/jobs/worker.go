// Package jobs is a Postgres-backed worker queue. Claiming uses
// FOR UPDATE SKIP LOCKED, so many workers can run without a coordination
// service and without one worker starving another.
//
// The worker runs every database operation in a staff-scoped transaction.
// That is infrastructure trust: the worker is a process, not a person, and
// it never carries a user identity.
package jobs

import (
	"context"
	"errors"
	"log/slog"
	"math/rand"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// Handler processes one job. Returning an error schedules a retry; the
// message is never discarded on the first failure.
type Handler func(ctx context.Context, payload []byte) error

type Registry struct {
	handlers map[string]Handler
}

func NewRegistry() *Registry {
	return &Registry{handlers: make(map[string]Handler)}
}

func (r *Registry) Register(kind string, h Handler) {
	r.handlers[kind] = h
}

func (r *Registry) get(kind string) (Handler, bool) {
	h, ok := r.handlers[kind]
	return h, ok
}

// Worker claims and runs jobs.
type Worker struct {
	db       *platform.DB
	reg      *Registry
	identity string
	log      *slog.Logger

	// PollInterval is how often an idle worker looks for work.
	PollInterval time.Duration
	// Concurrency is the number of jobs processed in parallel.
	Concurrency int
}

func NewWorker(db *platform.DB, reg *Registry, identity string, log *slog.Logger) *Worker {
	if log == nil {
		log = slog.Default()
	}
	return &Worker{
		db:           db,
		reg:          reg,
		identity:     identity,
		log:          log,
		PollInterval: 2 * time.Second,
		Concurrency:  4,
	}
}

// Job is a claimed unit of work.
type Job struct {
	ID          uuid.UUID
	Kind        string
	Payload     []byte
	Attempts    int
	MaxAttempts int
}

// Claim takes the next runnable job. It returns false when the queue is
// empty, which lets the caller sleep rather than spin.
func (w *Worker) Claim(ctx context.Context) (Job, bool, error) {
	var (
		j       Job
		payload []byte
		found   bool
	)

	err := w.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		row := tx.QueryRow(ctx, `
			UPDATE platform_jobs
			   SET state = 'running', attempts = attempts + 1,
			       locked_at = now(), locked_by = $1
			 WHERE id = (
			       SELECT id FROM platform_jobs
			        WHERE state IN ('ready', 'retry_wait') AND run_at <= now()
			        ORDER BY run_at
			        LIMIT 1
			        FOR UPDATE SKIP LOCKED)
			RETURNING id, kind, payload, attempts, max_attempts`, w.identity)

		if err := row.Scan(&j.ID, &j.Kind, &payload, &j.Attempts, &j.MaxAttempts); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return nil
			}
			return err
		}
		found = true
		return nil
	})
	if err != nil {
		return Job{}, false, err
	}
	if !found {
		return Job{}, false, nil
	}

	j.Payload = payload
	return j, true, nil
}

// Run claims and processes jobs until the context is cancelled.
func (w *Worker) Run(ctx context.Context) {
	sem := make(chan struct{}, max(1, w.Concurrency))
	// Stop claiming on shutdown and let jobs with an existing lease reach
	// their bounded deadline before the connection pool closes.
	var running sync.WaitGroup
	defer running.Wait()

	for {
		if ctx.Err() != nil {
			return
		}

		job, ok, err := w.Claim(ctx)
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			w.log.Error("claim failed", "error", err)
			sleep(ctx, w.PollInterval)
			continue
		}
		if !ok {
			sleep(ctx, w.PollInterval)
			continue
		}

		sem <- struct{}{}
		running.Add(1)
		go func(j Job) {
			defer running.Done()
			defer func() { <-sem }()
			w.process(context.WithoutCancel(ctx), j)
		}(job)
	}
}

// RunOnce claims and processes at most one job, synchronously. It is used by
// tests and by a drain mode; the long-running path is Run.
func (w *Worker) RunOnce(ctx context.Context) (bool, error) {
	job, ok, err := w.Claim(ctx)
	if err != nil || !ok {
		return ok, err
	}
	w.process(ctx, job)
	return true, nil
}

func (w *Worker) process(ctx context.Context, j Job) {
	handler, ok := w.reg.get(j.Kind)
	if !ok {
		// An unknown kind is a deployment bug, not transient work. Dead-letter
		// it so it does not spin forever.
		w.finish(ctx, j, true, "no handler registered for kind "+j.Kind)
		return
	}

	runCtx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()

	if err := handler(runCtx, j.Payload); err != nil {
		w.log.Warn("job failed", "kind", j.Kind, "id", j.ID, "attempt", j.Attempts, "error", err)
		w.retry(ctx, j, err)
		return
	}

	w.finish(ctx, j, false, "")
}

func (w *Worker) finish(ctx context.Context, j Job, dead bool, detail string) {
	state := "succeeded"
	if dead {
		state = "dead"
	}
	err := w.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			UPDATE platform_jobs
			   SET state = $2, finished_at = now(), locked_at = NULL, locked_by = NULL,
			       last_error = NULLIF($3, '')
			 WHERE id = $1 AND state='running' AND locked_by=$4 AND attempts=$5`, j.ID, state, detail, w.identity, j.Attempts)
		return err
	})
	if err != nil {
		w.log.Error("finish job failed", "id", j.ID, "error", err)
	}
}

// retry schedules another attempt with bounded exponential backoff and
// jitter, so a provider outage does not produce a thundering herd when it
// recovers.
func (w *Worker) retry(ctx context.Context, j Job, cause error) {
	// Attempts was incremented when the job was claimed, so j.Attempts is the
	// attempt that just failed.
	if j.Attempts >= j.MaxAttempts {
		w.finish(ctx, j, true, truncate(cause.Error(), 500))
		return
	}

	backoff := time.Duration(1<<uint(j.Attempts)) * time.Second
	if backoff > 10*time.Minute {
		backoff = 10 * time.Minute
	}
	jitter := time.Duration(rand.Int63n(int64(backoff / 2)))
	runAt := time.Now().Add(backoff + jitter)

	err := w.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			UPDATE platform_jobs
			   SET state = 'retry_wait', run_at = $2,
			       last_error = NULLIF($3, ''), locked_at = NULL, locked_by = NULL
			 WHERE id = $1 AND state='running' AND locked_by=$4 AND attempts=$5`, j.ID, runAt, truncate(cause.Error(), 500), w.identity, j.Attempts)
		return err
	})
	if err != nil {
		w.log.Error("retry job failed", "id", j.ID, "error", err)
	}
}

// RequeueStale returns jobs whose worker died mid-run. A crash leaves a row
// in 'running'; without this, that work would never run again.
func (w *Worker) RequeueStale(ctx context.Context, olderThan time.Duration) (int64, error) {
	var affected int64
	err := w.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE platform_jobs
			   SET state = CASE WHEN attempts >= max_attempts THEN 'dead' ELSE 'ready' END,
			       run_at = now(),
			       locked_at = NULL,
			       locked_by = NULL,
			       last_error = 'worker lost'
			 WHERE state = 'running' AND locked_at < now() - $1::interval`,
			olderThan.String())
		if err != nil {
			return err
		}
		affected = tag.RowsAffected()
		return nil
	})
	if err != nil {
		return 0, err
	}
	return affected, nil
}

func sleep(ctx context.Context, d time.Duration) {
	select {
	case <-ctx.Done():
	case <-time.After(d):
	}
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n-1] + "…"
}

func max(a, b int) int {
	if a > b {
		return a
	}
	return b
}
