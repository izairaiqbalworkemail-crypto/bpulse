// Package platform holds the wiring every service shares: configuration,
// logging, the HTTP helpers, error contracts and the tenant-scoped
// database transaction.
package platform

import (
	"fmt"
	"net/url"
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

	// DocumentStorageDir is the private object store root for the local
	// adapter. Bytes under it are served only through authorized downloads.
	DocumentStorageDir string

	// ClamdAddr points at a ClamAV daemon (host:port). Empty selects the
	// built-in EICAR scanner, which is for development only.
	ClamdAddr string

	StorageBackend string
	S3Endpoint     string
	S3Region       string
	S3Bucket       string
	S3AccessKey    string
	S3SecretKey    string
	S3PathStyle    bool

	DocumentMaxBytes   int64
	OrgStorageQuota    int64
	MailCatcherDir     string
	DBStatementTimeout time.Duration
	SSEMaxConnections  int

	KeptOrigin string
	KeptKey    string
	KeptSecret string

	RelayContractVersion  string
	RelayOrigin           string
	RelayKey              string
	RelaySecret           string
	RelayProductionAgreed bool
}

func LoadConfig() (Config, error) {
	c := Config{
		Addr:                  env("ADDR", ":8080"),
		DatabaseURL:           os.Getenv("DATABASE_URL"),
		BaseURL:               env("BASE_URL", "http://localhost:8080"),
		Environment:           env("ENVIRONMENT", "development"),
		ClientSessionTTL:      duration("CLIENT_SESSION_TTL", 7*24*time.Hour),
		StaffSessionTTL:       duration("STAFF_SESSION_TTL", 30*time.Minute),
		CredentialTTL:         duration("CREDENTIAL_TTL", 15*time.Minute),
		SessionCookie:         env("SESSION_COOKIE", "bpulse_session"),
		ResendAPIKey:          os.Getenv("RESEND_API_KEY"),
		ResendFrom:            os.Getenv("RESEND_FROM"),
		ResendWebhookSecret:   os.Getenv("RESEND_WEBHOOK_SECRET"),
		StaffAllowlist:        parseList(os.Getenv("STAFF_ALLOWLIST")),
		DevInsecureMagicLink:  env("DEV_INSECURE_MAGIC_LINK", "false") == "true",
		DocumentStorageDir:    env("DOCUMENT_STORAGE_DIR", "data/documents"),
		ClamdAddr:             os.Getenv("CLAMD_ADDR"),
		StorageBackend:        env("STORAGE_BACKEND", "local"),
		S3Endpoint:            os.Getenv("S3_ENDPOINT"),
		S3Region:              env("S3_REGION", "us-east-1"),
		S3Bucket:              os.Getenv("S3_BUCKET"),
		S3AccessKey:           os.Getenv("S3_ACCESS_KEY"),
		S3SecretKey:           os.Getenv("S3_SECRET_KEY"),
		S3PathStyle:           env("S3_PATH_STYLE", "true") == "true",
		DocumentMaxBytes:      int64(intEnv("DOCUMENT_MAX_BYTES", 50<<20)),
		OrgStorageQuota:       int64(intEnv("ORG_STORAGE_QUOTA_BYTES", 2<<30)),
		MailCatcherDir:        env("MAIL_CATCHER_DIR", "data/mail"),
		DBStatementTimeout:    duration("DB_STATEMENT_TIMEOUT", 8*time.Second),
		SSEMaxConnections:     intEnv("SSE_MAX_CONNECTIONS", 2000),
		KeptOrigin:            os.Getenv("KEPT_ORIGIN"),
		KeptKey:               os.Getenv("KEPT_INTEGRATION_KEY"),
		KeptSecret:            os.Getenv("KEPT_INTEGRATION_SECRET"),
		RelayContractVersion:  os.Getenv("RELAY_CONTRACT_VERSION"),
		RelayOrigin:           os.Getenv("RELAY_ORIGIN"),
		RelayKey:              os.Getenv("RELAY_INTEGRATION_KEY"),
		RelaySecret:           os.Getenv("RELAY_INTEGRATION_SECRET"),
		RelayProductionAgreed: env("RELAY_PRODUCTION_AGREED", "false") == "true",
	}

	if c.DatabaseURL == "" {
		return c, fmt.Errorf("DATABASE_URL is required")
	}

	secret := os.Getenv("SESSION_SECRET")
	if len(secret) < 32 {
		return c, fmt.Errorf("SESSION_SECRET must be at least 32 bytes, got %d", len(secret))
	}
	c.SessionSecret = []byte(secret)

	c.Environment = strings.ToLower(strings.TrimSpace(c.Environment))
	switch c.Environment {
	case "staging", "production":
		c.AllowSecureCookie = true
		c.BaseURL = strings.TrimRight(c.BaseURL, "/")
		if !httpsURL(c.BaseURL) || c.DevInsecureMagicLink {
			return c, fmt.Errorf("hosted environments require HTTPS BASE_URL with development links off")
		}
		if strings.TrimSpace(c.ClamdAddr) == "" || c.StorageBackend != "s3" || (c.S3Endpoint != "" && !httpsURL(c.S3Endpoint)) {
			return c, fmt.Errorf("hosted environments require CLAMD_ADDR and private S3 over HTTPS")
		}
		if strings.TrimSpace(c.ResendAPIKey) == "" || strings.TrimSpace(c.ResendFrom) == "" || strings.TrimSpace(c.ResendWebhookSecret) == "" {
			return c, fmt.Errorf("hosted environments require a Resend sender, API key and webhook secret")
		}
		if c.KeptOrigin != "" || c.KeptKey != "" || c.KeptSecret != "" {
			if !c.KeptEnabled() || !httpsURL(c.KeptOrigin) {
				return c, fmt.Errorf("use a complete HTTPS Kept configuration or disable Kept")
			}
		}
	case "development", "test":
	default:
		return c, fmt.Errorf("unknown ENVIRONMENT")
	}
	if strings.EqualFold(c.StorageBackend, "s3") && (c.S3Bucket == "" || c.S3AccessKey == "" || c.S3SecretKey == "") {
		return c, fmt.Errorf("S3_BUCKET, S3_ACCESS_KEY and S3_SECRET_KEY are required for S3 storage")
	}

	return c, nil
}

func httpsURL(raw string) bool {
	u, err := url.Parse(raw)
	return err == nil && u.Scheme == "https" && u.Hostname() != "" && u.User == nil && u.RawQuery == "" && u.Fragment == ""
}

func intEnv(key string, fallback int) int {
	raw := os.Getenv(key)
	if raw == "" {
		return fallback
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	return n
}

func env(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && strings.TrimSpace(v) != "" {
		return v
	}
	return fallback
}

// KeptEnabled reports whether the runtime may call Kept.
func (c Config) KeptEnabled() bool {
	return c.KeptOrigin != "" && c.KeptKey != "" && len(c.KeptSecret) >= 32
}

// RelayEnabled reports whether the versioned Relay contract may accept traffic.
// Production stays closed until the contract is agreed.
func (c Config) RelayEnabled() bool {
	if c.RelayContractVersion != "1" || c.RelayKey == "" || len(c.RelaySecret) < 32 || c.RelayOrigin == "" {
		return false
	}
	if c.Environment == "staging" || c.Environment == "production" {
		return false
	}
	return true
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
