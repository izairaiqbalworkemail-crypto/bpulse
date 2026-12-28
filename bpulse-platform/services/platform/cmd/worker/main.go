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

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/jobs"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

func main() {
	cfg, err := platform.LoadConfig()
	if err != nil {
		os.Stderr.WriteString("configuration error: " + err.Error() + "\n")
		os.Exit(1)
	}

	log := platform.NewLogger(cfg.Environment)

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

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

	worker := jobs.NewWorker(db, registry, workerIdentity(), log)
	relay := notifications.NewRelay(db)

	// Relay outbox events into jobs.
	go func() {
		ticker := time.NewTicker(5 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				moved, err := relay.Run(ctx, 200)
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

func buildMailer(cfg platform.Config, log *slog.Logger) platform.Mailer {
	if cfg.ResendAPIKey == "" {
		if cfg.DevInsecureMagicLink {
			log.Warn("email disabled: capturing messages in memory only")
			return &platform.CaptureMailer{}
		}
		log.Warn("email disabled: RESEND_API_KEY is not set")
		return platform.NoopMailer{}
	}
	return &platform.ResendMailer{APIKey: cfg.ResendAPIKey, From: cfg.ResendFrom}
}
