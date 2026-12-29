package platform

import (
	"context"
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Actor is the authorization context for one transaction. It is set from a
// verified session and never from request input.
type Actor struct {
	UserID uuid.UUID
	Staff  bool
	// AuthMode unlocks only the identity tables (users, identities,
	// sessions, credentials). It never unlocks tenant data.
	AuthMode bool
}

func (a Actor) config() map[string]string {
	m := map[string]string{
		"app.actor_id":  a.UserID.String(),
		"app.is_staff":  fmt.Sprintf("%t", a.Staff),
		"app.auth_mode": fmt.Sprintf("%t", a.AuthMode),
	}
	if a.UserID == uuid.Nil {
		m["app.actor_id"] = ""
	}
	return m
}

// DB is the connection pool plus the only two ways to begin work: a
// tenant-scoped transaction or a platform-scoped one.
type DB struct {
	pool *pgxpool.Pool
}

func OpenDB(ctx context.Context, url string) (*DB, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, fmt.Errorf("parse database url: %w", err)
	}

	// Bounded pool. Every connection is a real server process; an unbounded
	// pool turns a traffic spike into a database outage.
	if cfg.MaxConns < 10 {
		cfg.MaxConns = 10
	}
	cfg.MinConns = 0
	cfg.MaxConnLifetime = 30 * time.Minute
	cfg.MaxConnIdleTime = 5 * time.Minute

	// Simple protocol for parameterised statements: it keeps the connection
	// safe to reuse across pooled transactions without prepared-statement
	// state leaking between tenants.
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeExec

	if cfg.ConnConfig.RuntimeParams == nil {
		cfg.ConnConfig.RuntimeParams = map[string]string{}
	}
	if _, ok := cfg.ConnConfig.RuntimeParams["statement_timeout"]; !ok {
		timeout := os.Getenv("DB_STATEMENT_TIMEOUT")
		if timeout == "" {
			timeout = "8s"
		}
		if d, err := time.ParseDuration(timeout); err == nil {
			cfg.ConnConfig.RuntimeParams["statement_timeout"] = fmt.Sprintf("%d", d.Milliseconds())
		}
	}

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("create pool: %w", err)
	}

	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("ping database: %w", err)
	}

	return &DB{pool: pool}, nil
}

func (d *DB) Close() { d.pool.Close() }

func (d *DB) Pool() *pgxpool.Pool { return d.pool }

func (d *DB) Ping(ctx context.Context) error { return d.pool.Ping(ctx) }

// Tenant runs fn inside a transaction whose row-level security context is
// the given organization. SET LOCAL is used, so the context cannot survive
// the transaction and a pooled connection cannot leak it to the next user.
func (d *DB) Tenant(ctx context.Context, orgID uuid.UUID, actor Actor, fn func(context.Context, pgx.Tx) error) error {
	if orgID == uuid.Nil {
		return errors.New("tenant transaction requires an organization id")
	}
	settings := actor.config()
	settings["app.tenant_id"] = orgID.String()
	return d.inTx(ctx, settings, fn)
}

// Staff runs fn with staff privileges and no tenant scope. Use it for
// cross-organization operations, and recheck the grant inside.
func (d *DB) Staff(ctx context.Context, actor Actor, fn func(context.Context, pgx.Tx) error) error {
	if !actor.Staff {
		return errors.New("staff transaction requires a staff actor")
	}
	return d.inTx(ctx, actor.config(), fn)
}

// Auth runs fn with access to the identity tables only.
func (d *DB) Auth(ctx context.Context, actor Actor, fn func(context.Context, pgx.Tx) error) error {
	settings := actor.config()
	settings["app.auth_mode"] = "true"
	return d.inTx(ctx, settings, fn)
}

// System runs fn with no row-level security context at all. Only migration
// and health code should use it.
func (d *DB) System(ctx context.Context, fn func(context.Context, pgx.Tx) error) error {
	return d.inTx(ctx, nil, fn)
}

// StaffSystem runs fn with staff privileges and no acting user. It exists for
// infrastructure: the outbox relay and the job worker are trusted processes,
// not people, and they must not be granted a user identity they never had.
func (d *DB) StaffSystem(ctx context.Context, fn func(context.Context, pgx.Tx) error) error {
	return d.inTx(ctx, map[string]string{"app.is_staff": "true"}, fn)
}

// Actor runs fn as a specific person with no tenant scope. It is for
// platform-level rows a person owns regardless of organization, such as their
// own enquiries. It deliberately does not enable auth mode.
func (d *DB) Actor(ctx context.Context, actor Actor, fn func(context.Context, pgx.Tx) error) error {
	return d.inTx(ctx, actor.config(), fn)
}

func (d *DB) inTx(ctx context.Context, settings map[string]string, fn func(context.Context, pgx.Tx) error) error {
	tx, err := d.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// A stable order keeps the setting statements deterministic.
	for _, key := range []string{"app.tenant_id", "app.actor_id", "app.is_staff", "app.auth_mode"} {
		value, ok := settings[key]
		if !ok {
			continue
		}
		if _, err := tx.Exec(ctx, "SELECT set_config($1, $2, true)", key, value); err != nil {
			return fmt.Errorf("set %s: %w", key, err)
		}
	}

	if err := fn(ctx, tx); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}
