package platform

import (
	"testing"
	"time"
)

func TestLoadConfigRequiresSecretAndDatabase(t *testing.T) {
	t.Setenv("DATABASE_URL", "")
	t.Setenv("SESSION_SECRET", "")
	if _, err := LoadConfig(); err == nil {
		t.Fatal("config loaded without DATABASE_URL or SESSION_SECRET")
	}
}

func TestLoadConfigRejectsShortSecret(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/x")
	t.Setenv("SESSION_SECRET", "too-short")
	if _, err := LoadConfig(); err == nil {
		t.Fatal("config accepted a short secret")
	}
}

func TestLoadConfigAcceptsValidEnvironment(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/x")
	t.Setenv("SESSION_SECRET", "a-secret-that-is-at-least-32-bytes-long")
	t.Setenv("ENVIRONMENT", "test")

	cfg, err := LoadConfig()
	if err != nil {
		t.Fatalf("load: %v", err)
	}
	if cfg.ClientSessionTTL != 7*24*time.Hour {
		t.Fatalf("client ttl = %v", cfg.ClientSessionTTL)
	}
	if cfg.AllowSecureCookie {
		t.Fatal("secure cookies were enabled outside production")
	}
}

func TestLoadConfigRefusesInsecureMagicLinkInProduction(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/x")
	t.Setenv("SESSION_SECRET", "a-secret-that-is-at-least-32-bytes-long")
	t.Setenv("ENVIRONMENT", "production")
	t.Setenv("DEV_INSECURE_MAGIC_LINK", "true")
	if _, err := LoadConfig(); err == nil {
		t.Fatal("production accepted DEV_INSECURE_MAGIC_LINK")
	}
}

func TestStaffAllowlistParsing(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/x")
	t.Setenv("SESSION_SECRET", "a-secret-that-is-at-least-32-bytes-long")
	t.Setenv("STAFF_ALLOWLIST", "Ana@Example.com, bob@example.com\ncarol@example.com")

	cfg, err := LoadConfig()
	if err != nil {
		t.Fatalf("load: %v", err)
	}

	for _, allowed := range []string{"ana@example.com", "bob@example.com", "carol@example.com"} {
		if !cfg.StaffAllowed(allowed) {
			t.Fatalf("%s was not allowlisted", allowed)
		}
	}
	if cfg.StaffAllowed("mallory@example.com") {
		t.Fatal("an address outside the allowlist was accepted")
	}
}

func TestEmptyAllowlistAllowsNobody(t *testing.T) {
	cfg := Config{}
	if cfg.StaffAllowed("ana@example.com") {
		t.Fatal("an empty allowlist allowed an address")
	}
}

func TestLimiterBlocksAndRecovers(t *testing.T) {
	l := NewLimiter(1, 2, time.Minute)

	if !l.Allow("k") || !l.Allow("k") {
		t.Fatal("burst tokens were not available")
	}
	if l.Allow("k") {
		t.Fatal("the limiter allowed a third request inside the burst")
	}

	// A different key is unaffected.
	if !l.Allow("other") {
		t.Fatal("the limiter blocked an unrelated key")
	}

	// Advance time and the bucket refills.
	l.mu.Lock()
	l.now = func() time.Time { return time.Now().Add(2 * time.Second) }
	l.mu.Unlock()
	if !l.Allow("k") {
		t.Fatal("the bucket did not refill")
	}
}

func TestLimiterSweepDropsIdleKeys(t *testing.T) {
	l := NewLimiter(1, 1, time.Minute)
	l.Allow("idle")

	l.mu.Lock()
	l.now = func() time.Time { return time.Now().Add(2 * time.Minute) }
	l.mu.Unlock()

	l.Sweep()

	l.mu.Lock()
	_, stillThere := l.buckets["idle"]
	l.mu.Unlock()

	if stillThere {
		t.Fatal("an idle bucket survived the sweep")
	}
}
