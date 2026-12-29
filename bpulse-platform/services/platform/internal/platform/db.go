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
	// Prepared statements are connection-local. Enable only for a direct
	// pool or a proxy known to support protocol-level statement tracking.
	if os.Getenv("DB_DIRECT_STATEMENT_CACHE") == "1" {
		cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeCacheStatement
	}
	cfg.ConnConfig.Tracer = queryTimer{}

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

// PoolStat is a snapshot of connection acquisition. It carries no query text.
type PoolStat struct {
	AcquiredConns   int32
	IdleConns       int32
	TotalConns      int32
	MaxConns        int32
	EmptyAcquire    int64
	AcquireCount    int64
	AcquireDuration time.Duration
	CanceledAcquire int64
}

func (d *DB) PoolStat() PoolStat {
	stat := d.pool.Stat()
	return PoolStat{
		AcquiredConns:   stat.AcquiredConns(),
		IdleConns:       stat.IdleConns(),
		TotalConns:      stat.TotalConns(),
		MaxConns:        stat.MaxConns(),
		EmptyAcquire:    stat.EmptyAcquireCount(),
		AcquireCount:    stat.AcquireCount(),
		AcquireDuration: stat.AcquireDuration(),
		CanceledAcquire: stat.CanceledAcquireCount(),
	}
}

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
	start := time.Now()
	conn, err := d.pool.Acquire(ctx)
	if err != nil {
		return fmt.Errorf("acquire: %w", err)
	}
	defer conn.Release()
	if stats, _ := ctx.Value(statsKey{}).(*queryStats); stats != nil {
		stats.acquire.Add(time.Since(start).Microseconds())
		held := time.Now()
		defer func() { stats.held.Add(time.Since(held).Microseconds()) }()
	}
	tx, err := conn.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// One round trip sets every authorization key. Missing keys become empty,
	// which the RLS helpers treat as unset. is_local ends with the transaction.
	value := func(key string) string {
		if settings == nil {
			return ""
		}
		return settings[key]
	}
	if _, err := tx.Exec(ctx, `
		SELECT set_config('app.tenant_id', $1, true),
		       set_config('app.actor_id', $2, true),
		       set_config('app.is_staff', $3, true),
		       set_config('app.auth_mode', $4, true)`,
		value("app.tenant_id"), value("app.actor_id"), value("app.is_staff"), value("app.auth_mode")); err != nil {
		return fmt.Errorf("set authorization context: %w", err)
	}

	if err := fn(ctx, tx); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}
