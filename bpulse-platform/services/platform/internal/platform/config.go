// Package platform holds the wiring every service shares: configuration,
// logging, the HTTP helpers, error contracts and the tenant-scoped
// database transaction.
package platform

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config is explicit and validated at boot. A missing secret fails fast
// rather than starting a server that signs sessions with a default.
type Config struct {
	Addr        string
	DatabaseURL string
	BaseURL     string
	Environment string

	SessionSecret []byte

	ClientSessionTTL time.Duration
	StaffSessionTTL  time.Duration
	CredentialTTL    time.Duration

	SessionCookie     string
	AllowSecureCookie bool

	ResendAPIKey string
	ResendFrom   string
	// ResendWebhookSecret verifies inbound provider events. Empty means the
	// webhook endpoint rejects everything.
	ResendWebhookSecret string

	// StaffAllowlist holds normalized addresses permitted to open the
	// studio. Empty means nobody can, which is the safe default.
	StaffAllowlist map[string]bool

	// DevInsecureMagicLink prints sign-in links to the log. Never enabled
	// outside development, and LoadConfig refuses it in production.
	DevInsecureMagicLink bool
}

func LoadConfig() (Config, error) {
	c := Config{
		Addr:                 env("ADDR", ":8080"),
		DatabaseURL:          os.Getenv("DATABASE_URL"),
		BaseURL:              env("BASE_URL", "http://localhost:8080"),
		Environment:          env("ENVIRONMENT", "development"),
		ClientSessionTTL:     duration("CLIENT_SESSION_TTL", 7*24*time.Hour),
		StaffSessionTTL:      duration("STAFF_SESSION_TTL", 30*time.Minute),
		CredentialTTL:        duration("CREDENTIAL_TTL", 15*time.Minute),
		SessionCookie:        env("SESSION_COOKIE", "bpulse_session"),
		ResendAPIKey:         os.Getenv("RESEND_API_KEY"),
		ResendFrom:           os.Getenv("RESEND_FROM"),
		ResendWebhookSecret:  os.Getenv("RESEND_WEBHOOK_SECRET"),
		StaffAllowlist:       parseList(os.Getenv("STAFF_ALLOWLIST")),
		DevInsecureMagicLink: env("DEV_INSECURE_MAGIC_LINK", "false") == "true",
	}

	if c.DatabaseURL == "" {
		return c, fmt.Errorf("DATABASE_URL is required")
	}

	secret := os.Getenv("SESSION_SECRET")
	if len(secret) < 32 {
		return c, fmt.Errorf("SESSION_SECRET must be at least 32 bytes, got %d", len(secret))
	}
	c.SessionSecret = []byte(secret)

	c.AllowSecureCookie = c.Environment == "production"

	if c.Environment == "production" && c.DevInsecureMagicLink {
		return c, fmt.Errorf("DEV_INSECURE_MAGIC_LINK cannot be enabled in production")
	}

	return c, nil
}

func env(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && strings.TrimSpace(v) != "" {
		return v
	}
	return fallback
}

// StaffAllowed reports whether the normalized address may open the studio.
func (c Config) StaffAllowed(email string) bool {
	if len(c.StaffAllowlist) == 0 {
		return false
	}
	return c.StaffAllowlist[strings.ToLower(strings.TrimSpace(email))]
}

func parseList(raw string) map[string]bool {
	out := make(map[string]bool)
	for _, part := range strings.FieldsFunc(raw, func(r rune) bool {
		return r == ',' || r == ';' || r == '\n' || r == ' '
	}) {
		part = strings.ToLower(strings.TrimSpace(part))
		if part != "" {
			out[part] = true
		}
	}
	return out
}

func duration(key string, fallback time.Duration) time.Duration {
	raw := os.Getenv(key)
	if raw == "" {
		return fallback
	}
	if d, err := time.ParseDuration(raw); err == nil {
		return d
	}
	if n, err := strconv.Atoi(raw); err == nil {
		return time.Duration(n) * time.Second
	}
	return fallback
}
