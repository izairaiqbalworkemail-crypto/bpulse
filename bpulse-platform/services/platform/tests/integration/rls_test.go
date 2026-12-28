package integration

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// TestRLSIsolatesTenants is the core tenancy guarantee: the application role
// sees only the organization named in the transaction, and sees nothing at
// all when no tenant is set.
func TestRLSIsolatesTenants(t *testing.T) {
	orgA := seedOrg(t, "RLS Alpha")
	orgB := seedOrg(t, "RLS Beta")
	seedProject(t, orgA, "A-1")
	seedProject(t, orgA, "A-2")
	seedProject(t, orgB, "B-1")

	count := func(org uuid.UUID) int {
		var n int
		err := db.Tenant(context.Background(), org, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
			return tx.QueryRow(ctx, `SELECT count(*)::int FROM projects`).Scan(&n)
		})
		if err != nil {
			t.Fatalf("tenant query: %v", err)
		}
		return n
	}

	if got := count(orgA); got != 2 {
		t.Fatalf("tenant A saw %d projects, want 2", got)
	}
	if got := count(orgB); got != 1 {
		t.Fatalf("tenant B saw %d projects, want 1", got)
	}

	// No tenant context: the pooled connection must not retain the previous
	// tenant, and an unscoped read must return nothing.
	var unscoped int
	err := db.System(context.Background(), func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT count(*)::int FROM projects`).Scan(&unscoped)
	})
	if err != nil {
		t.Fatalf("system query: %v", err)
	}
	if unscoped != 0 {
		t.Fatalf("unscoped read returned %d projects, want 0", unscoped)
	}

	// A second tenant read after a system read must still be scoped.
	if got := count(orgB); got != 1 {
		t.Fatalf("tenant B after system read saw %d, want 1", got)
	}
}

// TestRLSAuthModeCannotReadTenantData proves the auth escape hatch is
// narrowly scoped: it unlocks identity tables and nothing else.
func TestRLSAuthModeCannotReadTenantData(t *testing.T) {
	org := seedOrg(t, "RLS Auth")
	seedProject(t, org, "AUTH-1")

	err := db.Auth(context.Background(), platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		var projects int
		if err := tx.QueryRow(ctx, `SELECT count(*)::int FROM projects`).Scan(&projects); err != nil {
			return err
		}
		if projects != 0 {
			t.Fatalf("auth mode saw %d projects, want 0", projects)
		}
		return nil
	})
	if err != nil {
		t.Fatalf("auth transaction: %v", err)
	}
}

// TestAppRoleCannotBypassRLS is a static check on the role itself. If someone
// grants BYPASSRLS or ownership, every other tenancy test becomes theatre.
func TestAppRoleCannotBypassRLS(t *testing.T) {
	var bypass, super, owns bool

	err := admin.QueryRow(context.Background(), `
		SELECT r.rolbypassrls, r.rolsuper,
		       EXISTS (
		         SELECT 1 FROM pg_class c
		         JOIN pg_roles o ON o.oid = c.relowner
		         WHERE o.rolname = 'bpulse_app' AND c.relnamespace = 'public'::regnamespace)
		  FROM pg_roles r WHERE r.rolname = 'bpulse_app'`).
		Scan(&bypass, &super, &owns)
	if err != nil {
		t.Fatalf("inspect role: %v", err)
	}

	if bypass {
		t.Error("bpulse_app has BYPASSRLS")
	}
	if super {
		t.Error("bpulse_app is a superuser")
	}
	if owns {
		t.Error("bpulse_app owns tables in public")
	}
}

// TestCrossTenantUpdateIsRejected proves RLS also constrains writes: a
// transaction scoped to one tenant cannot update another tenant's row even
// when it names the id explicitly.
func TestCrossTenantUpdateIsRejected(t *testing.T) {
	orgA := seedOrg(t, "Write Alpha")
	orgB := seedOrg(t, "Write Beta")
	projectB := seedProject(t, orgB, "B-WRITE")

	err := db.Tenant(context.Background(), orgA, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `UPDATE projects SET name = 'hijacked' WHERE id = $1`, projectB)
		if err != nil {
			return err
		}
		if tag.RowsAffected() != 0 {
			t.Fatalf("cross-tenant update affected %d rows, want 0", tag.RowsAffected())
		}
		return nil
	})
	if err != nil {
		t.Fatalf("tenant transaction: %v", err)
	}

	var name string
	if err := admin.QueryRow(context.Background(), `SELECT name FROM projects WHERE id = $1`, projectB).Scan(&name); err != nil {
		t.Fatalf("read back: %v", err)
	}
	if name == "hijacked" {
		t.Fatal("cross-tenant update changed the row")
	}
}
