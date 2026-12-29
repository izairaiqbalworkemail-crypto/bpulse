// Command worker processes durable jobs: it relays the outbox, sends email
// and requeues work whose worker died.
package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/kept"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/keptsync"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/jobs"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

func main() {
	cfg, err := platform.LoadConfig()
	if err != nil {
		os.Stderr.WriteString("configuration error: " + err.Error() + "\n")
		os.Exit(1)
	}

	log := platform.NewLogger(cfg.Environment)

	shutdownTrace, err := platform.InitTracing("bpulse-worker")
	if err != nil {
		log.Error("tracing unavailable", "error", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()
	defer func() { _ = shutdownTrace(context.Background()) }()

	db, err := platform.OpenDB(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Error("database unavailable", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	mailer := buildMailer(cfg, log)

	registry := jobs.NewRegistry()
	emailer := notifications.NewEmailer(db, mailer, cfg)
	registry.Register("email.message_notification", emailer.HandleMessageNotification)
	registry.Register("email.event_notification", emailer.HandleEventNotification)

	store, err := storage.Open(storage.BackendConfig{
		Backend:  cfg.StorageBackend,
		LocalDir: cfg.DocumentStorageDir,
		S3: storage.S3Config{
			Endpoint: cfg.S3Endpoint, Region: cfg.S3Region, Bucket: cfg.S3Bucket,
			AccessKey: cfg.S3AccessKey, SecretKey: cfg.S3SecretKey, PathStyle: cfg.S3PathStyle,
		},
	})
	if err != nil {
		log.Error("document storage unavailable", "error", err)
		os.Exit(1)
	}
	documentService := documents.NewService(db, store)
	scanner := storage.NewScannerFor(cfg.ClamdAddr, cfg.Environment)
	if cfg.ClamdAddr == "" {
		log.Warn("malware scanning uses the built-in EICAR check; set CLAMD_ADDR for a real daemon")
	}
	registry.Register("document.scan", documentService.HandleScan(scanner))
	if cfg.KeptEnabled() {
		syncer := keptsync.New(db, kept.New(kept.Config{Origin: cfg.KeptOrigin, Key: cfg.KeptKey, Secret: cfg.KeptSecret}))
		registry.Register("kept.reconcile", syncer.HandleJob)
		go enqueueKeptReconcile(ctx, db, log)
	} else {
		log.Info("kept integration disabled")
	}

	worker := jobs.NewWorker(db, registry, workerIdentity(), log)
	worker.PollInterval = 500 * time.Millisecond
	relay := notifications.NewRelay(db)

	// Relay outbox events into jobs.
	go func() {
		ticker := time.NewTicker(time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				moved, err := relay.Run(ctx, 500)
				if err != nil {
					log.Error("outbox relay failed", "error", err)
					continue
				}
				if moved > 0 {
					log.Info("outbox relayed", "events", moved)
				}
			}
		}
	}()

	// Return jobs whose worker vanished mid-run. A crashed process must not
	// strand work forever.
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				n, err := worker.RequeueStale(ctx, 5*time.Minute)
				if err != nil {
					log.Error("requeue stale jobs failed", "error", err)
				} else if n > 0 {
					log.Warn("requeued stale jobs", "count", n)
				}
			}
		}
	}()

	go heartbeat(ctx, db, workerIdentity(), log)
	go cleanupAbandonedUploads(ctx, db, store, log)

	log.Info("worker started", "identity", workerIdentity())
	worker.Run(ctx)
	log.Info("worker stopped")
}

func workerIdentity() string {
	host, err := os.Hostname()
	if err != nil {
		return "worker"
	}
	return host + "-" + itoa(os.Getpid())
}

func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	return string(buf[i:])
}

func heartbeat(ctx context.Context, db *platform.DB, identity string, log *slog.Logger) {
	ticker := time.NewTicker(15 * time.Second)
	defer ticker.Stop()
	beat := func() {
		err := db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
			_, err := tx.Exec(ctx, `
				INSERT INTO worker_heartbeats (identity, seen_at, queue_ready, queue_dead)
				VALUES ($1, now(),
				        (SELECT count(*) FROM platform_jobs WHERE state IN ('ready','retry_wait')),
				        (SELECT count(*) FROM platform_jobs WHERE state = 'dead'))
				ON CONFLICT (identity) DO UPDATE
				  SET seen_at = now(), queue_ready = EXCLUDED.queue_ready, queue_dead = EXCLUDED.queue_dead`, identity)
			return err
		})
		if err != nil {
			log.Error("worker heartbeat failed", "error", err)
		}
	}
	beat()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			beat()
		}
	}
}

func cleanupAbandonedUploads(ctx context.Context, db *platform.DB, store storage.Store, log *slog.Logger) {
	ticker := time.NewTicker(10 * time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			rows, err := db.Pool().Query(ctx, `
				SELECT i.storage_key
				  FROM storage_upload_intents i
				  LEFT JOIN document_versions v ON v.storage_key = i.storage_key
				 WHERE i.created_at < now() - interval '1 hour'
				   AND v.id IS NULL`)
			if err != nil {
				continue
			}
			var keys []string
			for rows.Next() {
				var key string
				if rows.Scan(&key) == nil {
					keys = append(keys, key)
				}
			}
			rows.Close()
			for _, key := range keys {
				_ = store.Delete(ctx, key)
				_, _ = db.Pool().Exec(ctx, `DELETE FROM storage_upload_intents WHERE storage_key = $1`, key)
			}
			if len(keys) > 0 {
				log.Info("removed abandoned uploads", "count", len(keys))
			}
		}
	}
}

func enqueueKeptReconcile(ctx context.Context, db *platform.DB, log *slog.Logger) {
	tick := func() {
		err := db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
			_, err := tx.Exec(ctx, `
				INSERT INTO platform_jobs (kind, payload)
				SELECT 'kept.reconcile', '{}'::jsonb
				 WHERE NOT EXISTS (
				   SELECT 1 FROM platform_jobs
				    WHERE kind = 'kept.reconcile' AND state IN ('ready', 'running', 'retry_wait'))`)
			return err
		})
		if err != nil {
			log.Error("kept reconcile enqueue failed", "error", err)
		}
	}
	tick()
	ticker := time.NewTicker(2 * time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			tick()
		}
	}
}

func buildMailer(cfg platform.Config, log *slog.Logger) platform.Mailer {
	if cfg.ResendAPIKey == "" {
		if cfg.DevInsecureMagicLink {
			log.Warn("email disabled: writing messages to the local mail catcher", "dir", cfg.MailCatcherDir)
			return &platform.FileMailer{Dir: cfg.MailCatcherDir}
		}
		log.Warn("email disabled: RESEND_API_KEY is not set")
		return platform.NoopMailer{}
	}
	return &platform.ResendMailer{APIKey: cfg.ResendAPIKey, From: cfg.ResendFrom}
}
