package storage

import (
	"fmt"
	"strings"
)

// BackendConfig selects the adapter. Production refuses a missing bucket
// when the S3 backend is requested; development falls back to local disk.
type BackendConfig struct {
	Backend  string
	LocalDir string
	S3       S3Config
	Required bool
}

// Open returns the configured store.
func Open(cfg BackendConfig) (Store, error) {
	backend := strings.ToLower(strings.TrimSpace(cfg.Backend))
	if backend == "" {
		backend = "local"
	}
	switch backend {
	case "local":
		if cfg.Required && cfg.LocalDir == "" {
			return nil, fmt.Errorf("local storage directory is required")
		}
		return NewLocal(cfg.LocalDir)
	case "s3":
		return NewS3(cfg.S3)
	default:
		return nil, fmt.Errorf("unknown storage backend %q", cfg.Backend)
	}
}
