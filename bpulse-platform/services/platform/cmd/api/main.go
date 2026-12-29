// Command api serves the platform HTTP API.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/api"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/delivery"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/documents"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/handover"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/identity"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/intake"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/kept"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/keptsync"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/knowledge"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/messaging"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/notifications"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/projects"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/storage"
)

func main() {
	// A container healthcheck must not need a second binary or a shell
	// utility that is not in the image.
	if len(os.Args) > 1 && os.Args[1] == "-healthcheck" {
		if err := probeHealth(); err != nil {
			os.Exit(1)
		}
		return
	}

	cfg, err := platform.LoadConfig()
	if err != nil {
		os.Stderr.WriteString("configuration error: " + err.Error() + "\n")
		os.Exit(1)
	}

	log := platform.NewLogger(cfg.Environment)

	shutdownTrace, err := platform.InitTracing("bpulse-api")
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

	hub, err := messaging.NewHub(ctx, cfg.DatabaseURL, db)
	if err != nil {
		// Real-time is a nicety, not a requirement. The API still works
		// without it; clients fall back to polling.
		log.Warn("real-time hub unavailable", "error", err)
		hub = nil
	}
	if hub != nil {
		go hub.Run(ctx)
		defer hub.Close(context.Background())
	}

	ident := identity.NewService(db, cfg, mailer)
	in := intake.NewService(db, cfg, mailer)
	msg := messaging.NewService(db, hub)
	emailer := notifications.NewEmailer(db, mailer, cfg)
	relay := notifications.NewRelay(db)
	projectService := projects.NewService(db, mailer, cfg.BaseURL)
	knowledgeService := knowledge.NewService(db)
	deliveryService := delivery.NewService(db)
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
	handoverService := handover.NewService(db)

	server := api.New(cfg, log, db, ident, in, msg, hub, emailer, relay, projectService, knowledgeService, deliveryService, documentService, handoverService)
	if cfg.KeptEnabled() {
		projectService.EnableKept()
		server.SetKept(keptsync.New(db, kept.New(kept.Config{Origin: cfg.KeptOrigin, Key: cfg.KeptKey, Secret: cfg.KeptSecret})))
	} else {
		log.Info("kept integration disabled")
	}
	if !cfg.RelayEnabled() {
		log.Info("relay integration disabled")
	}

	httpServer := &http.Server{
		Addr:              cfg.Addr,
		Handler:           server.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      0, // SSE connections are long-lived; handlers bound their own work.
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}

	go func() {
		log.Info("api listening", "addr", cfg.Addr, "environment", cfg.Environment)
		if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Error("api stopped", "error", err)
			stop()
		}
	}()

	<-ctx.Done()

	// Give in-flight requests a bounded window to finish, then stop.
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := httpServer.Shutdown(shutdownCtx); err != nil {
		log.Warn("graceful shutdown did not complete", "error", err)
	}
	log.Info("api stopped")
}

func buildMailer(cfg platform.Config, log *slog.Logger) platform.Mailer {
	if cfg.ResendAPIKey == "" {
		if cfg.DevInsecureMagicLink {
			log.Warn("email disabled: writing messages to the local mail catcher", "dir", cfg.MailCatcherDir)
			return &platform.FileMailer{Dir: cfg.MailCatcherDir}
		}
		log.Warn("email disabled: RESEND_API_KEY is not set; sign-in links will not be delivered")
		return platform.NoopMailer{}
	}
	return &platform.ResendMailer{APIKey: cfg.ResendAPIKey, From: cfg.ResendFrom}
}

// probeHealth asks the local server whether it is ready. It deliberately
// checks /readyz rather than /healthz, so a container with a dead database
// is reported unhealthy instead of passing.
func probeHealth() error {
	client := &http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get("http://127.0.0.1:8080/readyz")
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return errors.New("not ready")
	}
	return nil
}
