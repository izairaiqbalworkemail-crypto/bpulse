// Command seedbench creates a realistic dataset and a session token so the
// HTTP benchmark measures authenticated endpoints rather than a health check.
//
// It writes through the administrative role, because it is test scaffolding:
// it is never shipped and refuses to run against a non-local host.
package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type output struct {
	Token          string `json:"token"`
	StaffToken     string `json:"staff_token"`
	OrganizationID string `json:"organization_id"`
	ConversationID string `json:"conversation_id"`
	UserID         string `json:"user_id"`
	Projects       int    `json:"projects"`
	Messages       int    `json:"messages"`
}

func main() {
	url := flag.String("url", os.Getenv("ADMIN_DATABASE_URL"), "administrative database url")
	secret := flag.String("secret", os.Getenv("SESSION_SECRET"), "session secret")
	projects := flag.Int("projects", 3, "projects to create")
	messages := flag.Int("messages", 40, "messages per conversation")
	flag.Parse()

	if *url == "" || *secret == "" {
		fmt.Fprintln(os.Stderr, "seedbench: -url and -secret are required")
		os.Exit(1)
	}
	if !isLocal(*url) {
		// A benchmark dataset must never be created in a real database.
		fmt.Fprintln(os.Stderr, "seedbench: refusing a non-local database")
		os.Exit(1)
	}

	ctx := context.Background()
	conn, err := pgx.Connect(ctx, *url)
	if err != nil {
		fail(err)
	}
	defer conn.Close(ctx)

	out, err := seed(ctx, conn, *secret, *projects, *messages)
	if err != nil {
		fail(err)
	}

	encoded, err := json.Marshal(out)
	if err != nil {
		fail(err)
	}
	fmt.Println(string(encoded))
}

func seed(ctx context.Context, conn *pgx.Conn, secret string, projectCount, messageCount int) (output, error) {
	var out output

	suffix := uuid.NewString()[:8]
	email := "bench-" + suffix + "@example.com"

	tx, err := conn.Begin(ctx)
	if err != nil {
		return out, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var orgID, projectID, userID, conversationID uuid.UUID

	if err := tx.QueryRow(ctx, `
		INSERT INTO organizations (name, slug) VALUES ('Benchmark Org', $1) RETURNING id`,
		"bench-"+suffix).Scan(&orgID); err != nil {
		return out, err
	}

	if err := tx.QueryRow(ctx, `
		WITH u AS (
		  INSERT INTO users (display_name, status) VALUES ('Bench User', 'active') RETURNING id
		)
		INSERT INTO identities (user_id, email, email_normalized, verified_at)
		SELECT id, $1::citext, $1::text, now() FROM u
		RETURNING user_id`, email).Scan(&userID); err != nil {
		return out, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO organization_memberships (organization_id, user_id, role, status)
		VALUES ($1, $2, 'client', 'active')`, orgID, userID); err != nil {
		return out, err
	}

	for i := 0; i < projectCount; i++ {
		var id uuid.UUID
		if err := tx.QueryRow(ctx, `
			INSERT INTO projects (organization_id, reference, name, stage, health)
			VALUES ($1, $2, $3, 'active', 'on_track') RETURNING id`,
			orgID, fmt.Sprintf("BENCH-%d", i+1), fmt.Sprintf("Benchmark project %d", i+1)).Scan(&id); err != nil {
			return out, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO project_participants (project_id, organization_id, user_id, role, visibility)
			VALUES ($1, $2, $3, 'stakeholder', 'published')`, id, orgID, userID); err != nil {
			return out, err
		}

		for m := 0; m < 12; m++ {
			status := "completed"
			if m > 7 {
				status = "planned"
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO milestones (project_id, organization_id, title, status, target_at, is_estimate)
				VALUES ($1, $2, $3, $4, now() + make_interval(days => $5::int), $5::int > 6)`,
				id, orgID, fmt.Sprintf("Milestone %d", m+1), status, m); err != nil {
				return out, err
			}
		}

		if i == 0 {
			projectID = id
		}
	}

	if err := tx.QueryRow(ctx, `
		INSERT INTO conversations (organization_id, project_id, kind, topic, last_message_at)
		VALUES ($1, $2, 'project', 'Benchmark conversation', now())
		RETURNING id`, orgID, projectID).Scan(&conversationID); err != nil {
		return out, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2)`,
		conversationID, userID); err != nil {
		return out, err
	}

	for i := 0; i < messageCount; i++ {
		if _, err := tx.Exec(ctx, `
			INSERT INTO messages (conversation_id, organization_id, author_id, author_kind, author_name, body, created_at)
			VALUES ($1, $2, $3, 'staff', 'Aneeb', $4, now() - make_interval(mins => $5::int))`,
			conversationID, orgID, userID, fmt.Sprintf("Benchmark message %d with enough body text to be realistic.", i), messageCount-i); err != nil {
			return out, err
		}
	}

	// Sessions the harness can present. The digest is stored and the token is
	// returned, exactly as the API would do it.
	clientToken, err := mintSession(ctx, tx, secret, userID, "client")
	if err != nil {
		return out, err
	}
	staffToken, err := mintSession(ctx, tx, secret, userID, "staff")
	if err != nil {
		return out, err
	}
	token := clientToken

	if err := tx.Commit(ctx); err != nil {
		return out, err
	}

	out = output{
		Token:          token,
		StaffToken:     staffToken,
		OrganizationID: orgID.String(),
		ConversationID: conversationID.String(),
		UserID:         userID.String(),
		Projects:       projectCount,
		Messages:       messageCount,
	}
	return out, nil
}

// isLocal refuses anything that is not loopback or a container network.
func isLocal(raw string) bool {
	lower := strings.ToLower(raw)
	for _, host := range []string{"127.0.0.1", "localhost", "@postgres:", "host.docker.internal"} {
		if strings.Contains(lower, host) {
			return true
		}
	}
	return false
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, "seedbench:", err)
	os.Exit(1)
}

// mintSession creates a session row and returns the signed token, mirroring
// what the identity service does.
func mintSession(ctx context.Context, tx pgx.Tx, secret string, userID uuid.UUID, kind string) (string, error) {
	expires := time.Now().Add(time.Hour)

	var sessionID uuid.UUID
	if err := tx.QueryRow(ctx, `
		INSERT INTO sessions (user_id, token_digest, kind, expires_at)
		VALUES ($1, 'pending', $2, $3) RETURNING id`, userID, kind, expires).Scan(&sessionID); err != nil {
		return "", err
	}

	claims := fmt.Sprintf(`{"sid":%q,"uid":%q,"kind":%q,"exp":%d}`,
		sessionID, userID, kind, expires.Unix())
	encoded := base64.RawURLEncoding.EncodeToString([]byte(claims))

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(encoded))
	token := encoded + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	sum := sha256.Sum256([]byte(token))
	if _, err := tx.Exec(ctx, `UPDATE sessions SET token_digest = $1 WHERE id = $2`,
		fmt.Sprintf("%x", sum), sessionID); err != nil {
		return "", err
	}

	return token, nil
}
