// Package integration runs against a real PostgreSQL instance. It skips when
// no database is configured, so `go test ./...` stays green on a machine with
// no database while still proving behaviour where one exists.
package integration

import (
	"context"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/migrate"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

var (
	admin         *pgxpool.Pool
	db            *platform.DB
	cfg           platform.Config
	migrationsDir string
)

func TestMain(m *testing.M) {
	adminURL := os.Getenv("TEST_ADMIN_URL")
	appURL := os.Getenv("TEST_DATABASE_URL")

	if appURL != "" && adminURL == "" {
		fmt.Println("FAIL: explicitly set TEST_ADMIN_URL for the disposable integration database")
		os.Exit(1)
	}

	if appURL == "" {
		fmt.Println("SKIP integration: set TEST_DATABASE_URL (and TEST_ADMIN_URL for a non-superuser app role)")
		os.Exit(0)
	}

	migrationsDir = os.Getenv("MIGRATIONS_DIR")
	if migrationsDir == "" {
		migrationsDir = "../../../../database/migrations"
	}

	ctx := context.Background()

	var err error
	admin, err = pgxpool.New(ctx, adminURL)
	if err != nil {
		fmt.Println("FAIL: open admin pool:", err)
		os.Exit(1)
	}

	var safe bool
	if err := admin.QueryRow(ctx, `SELECT current_database() ~ '^bpulse(_[a-z0-9_]+)?_test$'`).Scan(&safe); err != nil || !safe {
		fmt.Println("refusing schema reset outside a bpulse test database")
		os.Exit(1)
	}

	// Start from an empty schema every run. A half-migrated database makes
	// every subsequent result untrustworthy.
	for _, stmt := range []string{
		`DROP SCHEMA IF EXISTS public CASCADE`,
		`CREATE SCHEMA public`,
		`GRANT ALL ON SCHEMA public TO PUBLIC`,
	} {
		if _, err := admin.Exec(ctx, stmt); err != nil {
			fmt.Println("FAIL: reset schema:", err)
			os.Exit(1)
		}
	}

	res, err := migrate.Apply(ctx, adminURL, migrationsDir)
	if err != nil {
		fmt.Println("FAIL: migrate:", err)
		os.Exit(1)
	}
	fmt.Printf("integration: applied %d migration(s)\n", len(res.Applied))

	db, err = platform.OpenDB(ctx, appURL)
	if err != nil {
		fmt.Println("FAIL: open app pool:", err)
		os.Exit(1)
	}

	if _, err := platform.InitTracing("bpulse-test"); err != nil {
		fmt.Println("FAIL: tracing:", err)
		os.Exit(1)
	}

	cfg = platform.Config{
		SessionSecret:    []byte("integration-test-secret-at-least-32-bytes"),
		BaseURL:          "http://localhost:8080",
		CredentialTTL:    15 * time.Minute,
		ClientSessionTTL: 7 * 24 * time.Hour,
		StaffSessionTTL:  30 * time.Minute,
		Environment:      "test",
		StaffAllowlist:   map[string]bool{"staff@example.com": true},
	}

	code := m.Run()

	db.Close()
	admin.Close()
	os.Exit(code)
}

// ── Seed helpers ──────────────────────────────────────────────────────

func seedOrg(t *testing.T, name string) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	err := admin.QueryRow(context.Background(), `
		INSERT INTO organizations (name, slug) VALUES ($1, $2) RETURNING id`,
		name, slugify(name)+"-"+uuid.NewString()[:8]).Scan(&id)
	if err != nil {
		t.Fatalf("seed org: %v", err)
	}
	return id
}

func seedUser(t *testing.T, email string) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	err := admin.QueryRow(context.Background(), `
		WITH u AS (INSERT INTO users (display_name, status) VALUES ($1, 'active') RETURNING id)
		INSERT INTO identities (user_id, email, email_normalized, verified_at)
		SELECT id, $2::citext, lower($2::text), now() FROM u
		RETURNING user_id`, "Test User", email).Scan(&id)
	if err != nil {
		t.Fatalf("seed user %s: %v", email, err)
	}
	return id
}

func seedProject(t *testing.T, orgID uuid.UUID, ref string) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	err := admin.QueryRow(context.Background(), `
		INSERT INTO projects (organization_id, reference, name)
		VALUES ($1, $2, $2) RETURNING id`, orgID, ref).Scan(&id)
	if err != nil {
		t.Fatalf("seed project: %v", err)
	}
	return id
}

func addMembership(t *testing.T, orgID, userID uuid.UUID, role string) {
	t.Helper()
	_, err := admin.Exec(context.Background(), `
		INSERT INTO organization_memberships (organization_id, user_id, role, status)
		VALUES ($1, $2, $3, 'active')`, orgID, userID, role)
	if err != nil {
		t.Fatalf("add membership: %v", err)
	}
}

func addParticipant(t *testing.T, projectID, orgID, userID uuid.UUID, role, visibility string) {
	t.Helper()
	_, err := admin.Exec(context.Background(), `
		INSERT INTO project_participants (project_id, organization_id, user_id, role, visibility)
		VALUES ($1, $2, $3, $4, $5)`, projectID, orgID, userID, role, visibility)
	if err != nil {
		t.Fatalf("add participant: %v", err)
	}
}

func seedConversation(t *testing.T, orgID uuid.UUID, projectID *uuid.UUID, participants ...uuid.UUID) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	err := admin.QueryRow(context.Background(), `
		INSERT INTO conversations (organization_id, project_id, kind, topic)
		VALUES ($1, $2, 'project', 'Build') RETURNING id`, orgID, projectID).Scan(&id)
	if err != nil {
		t.Fatalf("seed conversation: %v", err)
	}
	for _, p := range participants {
		if _, err := admin.Exec(context.Background(), `
			INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2)
			ON CONFLICT DO NOTHING`, id, p); err != nil {
			t.Fatalf("add conversation participant: %v", err)
		}
	}
	return id
}

func slugify(s string) string {
	out := make([]byte, 0, len(s))
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			out = append(out, byte(r))
		case r >= 'A' && r <= 'Z':
			out = append(out, byte(r-'A'+'a'))
		default:
			out = append(out, '-')
		}
	}
	return string(out)
}
