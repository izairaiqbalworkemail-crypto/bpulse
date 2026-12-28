// Package migrate applies versioned SQL migrations with a checksum guard.
// Both the command and the test harness use it, so tests run against exactly
// the schema production runs against.
package migrate

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

const lockID = 918273645

// Result reports what happened.
type Result struct {
	Applied []string
	Present int
	Already int
}

// Apply runs every pending migration in order.
func Apply(ctx context.Context, connString, dir string) (Result, error) {
	var res Result

	entries, err := os.ReadDir(dir)
	if err != nil {
		return res, fmt.Errorf("read migrations: %w", err)
	}

	type migration struct {
		name     string
		checksum string
		body     string
	}

	var migrations []migration
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".sql") {
			continue
		}
		body, err := os.ReadFile(filepath.Join(dir, entry.Name()))
		if err != nil {
			return res, fmt.Errorf("read %s: %w", entry.Name(), err)
		}
		sum := sha256.Sum256(body)
		migrations = append(migrations, migration{
			name:     entry.Name(),
			checksum: hex.EncodeToString(sum[:]),
			body:     string(body),
		})
	}
	sort.Slice(migrations, func(i, j int) bool { return migrations[i].name < migrations[j].name })
	res.Present = len(migrations)

	if len(migrations) == 0 {
		return res, fmt.Errorf("no migrations found in %s", dir)
	}

	conn, err := pgx.Connect(ctx, connString)
	if err != nil {
		return res, fmt.Errorf("connect: %w", err)
	}
	defer conn.Close(ctx)

	// Serialize migrators. Session-scoped, released when the connection closes.
	if _, err := conn.Exec(ctx, `SELECT pg_advisory_lock($1)`, lockID); err != nil {
		return res, fmt.Errorf("acquire lock: %w", err)
	}
	defer func() {
		_, _ = conn.Exec(context.Background(), `SELECT pg_advisory_unlock($1)`, lockID)
	}()

	if _, err := conn.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
		  version     text PRIMARY KEY,
		  applied_at  timestamptz NOT NULL DEFAULT now(),
		  checksum    text NOT NULL,
		  duration_ms integer
		)`); err != nil {
		return res, fmt.Errorf("ensure ledger: %w", err)
	}

	applied := map[string]string{}
	rows, err := conn.Query(ctx, `SELECT version, checksum FROM schema_migrations`)
	if err != nil {
		return res, fmt.Errorf("read ledger: %w", err)
	}
	for rows.Next() {
		var version, checksum string
		if err := rows.Scan(&version, &checksum); err != nil {
			rows.Close()
			return res, err
		}
		applied[version] = checksum
	}
	rows.Close()
	res.Already = len(applied)

	for _, m := range migrations {
		if checksum, ok := applied[m.name]; ok {
			// A changed applied migration is a hard stop: replaying it would
			// produce a database that matches neither file nor ledger.
			if checksum != m.checksum {
				return res, fmt.Errorf("%s was modified after it was applied (ledger %s, file %s)",
					m.name, checksum[:12], m.checksum[:12])
			}
			continue
		}

		if err := applyOne(ctx, conn, m.name, m.checksum, m.body); err != nil {
			return res, fmt.Errorf("apply %s: %w", m.name, err)
		}
		res.Applied = append(res.Applied, m.name)
	}

	return res, nil
}

// applyOne runs one migration and records it in the same transaction, so a
// failure leaves neither a half-applied file nor a ledger row.
func applyOne(ctx context.Context, conn *pgx.Conn, name, checksum, body string) error {
	tx, err := conn.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	start := time.Now()
	if _, err := tx.Exec(ctx, body); err != nil {
		return err
	}
	duration := time.Since(start).Milliseconds()

	if _, err := tx.Exec(ctx, `
		INSERT INTO schema_migrations (version, checksum, duration_ms)
		VALUES ($1, $2, $3)`, name, checksum, duration); err != nil {
		return err
	}

	return tx.Commit(ctx)
}
