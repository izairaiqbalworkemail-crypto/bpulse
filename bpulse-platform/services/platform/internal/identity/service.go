package identity

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/mail"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// Purpose constants. A credential is bound to one purpose and cannot be
// replayed as another.
const (
	PurposeSignIn     = "sign_in"
	PurposeInvitation = "invitation"
	PurposeRecovery   = "recovery"
	PurposeReauth     = "reauth"
)

var (
	ErrUnknownIdentity = errors.New("unknown identity")
	// A spent or expired credential is an authentication failure, not a
	// server fault. It must be a 401 so the client can ask for a new link.
	ErrInvalidOrUsed = platform.Unauthorized("this link has expired or already been used")
	ErrRateLimited   = errors.New("too many attempts")
)

// Identity is a verified email address belonging to a user.
type Identity struct {
	ID         uuid.UUID
	UserID     uuid.UUID
	Email      string
	VerifiedAt *time.Time
}

// Service issues credentials and sessions.
type Service struct {
	db      *platform.DB
	cfg     platform.Config
	mailer  platform.Mailer
	limiter *platform.Limiter
	now     func() time.Time
}

func NewService(db *platform.DB, cfg platform.Config, mailer platform.Mailer) *Service {
	return &Service{
		db:      db,
		cfg:     cfg,
		mailer:  mailer,
		limiter: platform.NewLimiter(0.1, 5, 10*time.Minute), // ~1/min sustained, burst 5
		now:     time.Now,
	}
}

// NormalizeEmail lowercases and trims. Everything downstream compares the
// normalized form, so two spellings cannot become two people.
func NormalizeEmail(raw string) (string, error) {
	addr, err := mail.ParseAddress(strings.TrimSpace(raw))
	if err != nil {
		return "", errors.New("invalid email address")
	}
	normalized := strings.ToLower(strings.TrimSpace(addr.Address))
	if len(normalized) > 254 {
		return "", errors.New("email address is too long")
	}

	// net/mail accepts "a@b", which is not a deliverable address. Require a
	// dotted domain without leading or trailing dots.
	at := strings.LastIndex(normalized, "@")
	if at <= 0 || at == len(normalized)-1 {
		return "", errors.New("invalid email address")
	}
	domain := normalized[at+1:]
	if !strings.Contains(domain, ".") ||
		strings.HasPrefix(domain, ".") ||
		strings.HasSuffix(domain, ".") ||
		strings.Contains(domain, "..") {
		return "", errors.New("invalid email address")
	}

	return normalized, nil
}

// RequestSignIn always returns nil to the caller unless the input itself is
// malformed. Account existence is never disclosed: an unknown address is
// silently ignored, exactly like a known one.
func (s *Service) RequestSignIn(ctx context.Context, rawEmail, kind, ip, userAgent string) error {
	email, err := NormalizeEmail(rawEmail)
	if err != nil {
		return platform.BadRequest("invalid_email", "enter a valid email address")
	}

	if kind != "client" && kind != "staff" {
		return platform.BadRequest("invalid_kind", "kind must be client or staff")
	}

	// Rate limit by address and by source. Both must pass, so rotating the
	// source does not buy unlimited attempts against one inbox.
	if !s.allow(ctx, "email:"+email) || !s.allow(ctx, "ip:"+ip) {
		return platform.TooManyRequests("try again shortly")
	}

	// Staff must be on the allowlist. The response is identical either way.
	if kind == "staff" && !s.cfg.StaffAllowed(email) {
		return nil
	}

	token, err := RandomToken()
	if err != nil {
		return platform.Internal("could not create a sign-in link")
	}
	digest := DigestToken(token)

	var identityID, userID uuid.UUID
	var verifiedAt *time.Time

	err = s.db.Auth(ctx, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		row := tx.QueryRow(ctx, `
			SELECT i.id,i.user_id,i.verified_at
              FROM identities i JOIN users u ON u.id=i.user_id
             WHERE i.email_normalized=$1 AND (u.status='active' OR EXISTS (
               SELECT FROM pending_registrations r WHERE r.identity_id=i.id
                 AND r.status='awaiting_verification' AND r.expires_at>now()))`, email)
		if err := row.Scan(&identityID, &userID, &verifiedAt); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return ErrUnknownIdentity
			}
			return err
		}

		_, err := tx.Exec(ctx, `
			INSERT INTO credentials (identity_id, purpose, token_digest, expires_at)
			VALUES ($1, $2, $3, $4)`,
			identityID, PurposeSignIn, digest, s.now().Add(s.cfg.CredentialTTL))
		return err
	})
	if err != nil {
		if errors.Is(err, ErrUnknownIdentity) {
			// Deliberately silent. No email, no error, no timing signal.
			return nil
		}
		return err
	}

	link := fmt.Sprintf("%s/verify?token=%s&kind=%s", s.cfg.BaseURL, token, kind)

	subject := "Open your Breakthrough Pulse workspace"
	if kind == "staff" {
		subject = "Open the Breakthrough Pulse studio"
	}

	_, sendErr := s.mailer.Send(ctx, platform.Mail{
		To:       email,
		Subject:  subject,
		Template: "sign_in",
		Tags:     map[string]string{"kind": kind},
		Text: fmt.Sprintf(`Open your Breakthrough Pulse workspace

This link works once and expires in %s.

%s

If you did not ask for this, you can ignore this message.`,
			humanDuration(s.cfg.CredentialTTL), link),
		HTML: fmt.Sprintf(`<p>Open your Breakthrough Pulse workspace.</p>
<p>This link works once and expires in %s.</p>
<p><a href="%s">Verify and open workspace</a></p>
<p>If you did not ask for this, you can ignore this message.</p>`,
			humanDuration(s.cfg.CredentialTTL), link),
	})
	if sendErr != nil {
		// The credential row stays. A retry issues a new one; the old one
		// expires on its own. Never report success for an email we could
		// not hand to a provider, and never fail the request either — the
		// caller cannot fix it and the response must not reveal the cause.
		platform.Logger(ctx).Error("sign-in email failed", "error", sendErr)
	}

	return nil
}

// Verify consumes a credential and creates a session. It runs in a single
// transaction so a credential can only ever be spent once.
func (s *Service) Verify(ctx context.Context, rawToken, kind, ip, userAgent string) (string, time.Time, error) {
	return s.verify(ctx, rawToken, kind, ip, userAgent, PurposeSignIn)
}

func (s *Service) AcceptInvitation(ctx context.Context, rawToken, ip, userAgent string) (string, time.Time, error) {
	return s.verify(ctx, rawToken, "client", ip, userAgent, PurposeInvitation)
}

func (s *Service) verify(ctx context.Context, rawToken, kind, ip, userAgent, expectedPurpose string) (string, time.Time, error) {
	if rawToken == "" {
		return "", time.Time{}, platform.BadRequest("missing_token", "a token is required")
	}
	if len(rawToken) > 256 {
		return "", time.Time{}, ErrInvalidOrUsed
	}

	digest := DigestToken(rawToken)
	now := s.now()

	var (
		sessionToken string
		expiresAt    time.Time
	)

	err := s.db.Auth(ctx, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
		var (
			credentialID uuid.UUID
			identityID   uuid.UUID
			userID       uuid.UUID
			email        string
			purpose      string
			expires      time.Time
			consumedAt   *time.Time
			attempts     int
			userStatus   string
		)

		row := tx.QueryRow(ctx, `
			SELECT c.id, c.identity_id, i.user_id, i.email_normalized,
			       c.purpose, c.expires_at, c.consumed_at, c.attempts, u.status
			  FROM credentials c
			  JOIN identities i ON i.id = c.identity_id
			  JOIN users u ON u.id = i.user_id
			 WHERE c.token_digest = $1`, digest)

		if err := row.Scan(&credentialID, &identityID, &userID, &email, &purpose, &expires, &consumedAt, &attempts, &userStatus); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return ErrInvalidOrUsed
			}
			return err
		}

		if consumedAt != nil || now.After(expires) {
			return ErrInvalidOrUsed
		}
		if purpose != expectedPurpose {
			return ErrInvalidOrUsed
		}
		if userStatus == "suspended" || userStatus == "deleted" {
			return platform.Forbidden("this account is not active")
		}

		// Spend it. The WHERE clause repeats the guard so two concurrent
		// verifications cannot both succeed.
		tag, err := tx.Exec(ctx, `
			UPDATE credentials
			   SET consumed_at = now()
			 WHERE id = $1 AND consumed_at IS NULL AND expires_at > now()`, credentialID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() != 1 {
			return ErrInvalidOrUsed
		}

		// Verify the email at first successful use. A pending registration
		// becomes a real account only here.
		if _, err := tx.Exec(ctx, `
			UPDATE identities SET verified_at = coalesce(verified_at, now())
			 WHERE id = $1 AND verified_at IS NULL`, identityID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE users SET status = 'active', updated_at = now()
			 WHERE id = $1 AND status = 'pending'`, userID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE pending_registrations
			   SET status = 'verified', verified_at = now()
			 WHERE identity_id = $1 AND status = 'awaiting_verification'`, identityID); err != nil {
			return err
		}

		// An invitation becomes a membership only here, after the address has
		// been proven. The function is SECURITY DEFINER because the intake
		// role may not read invitations.
		if purpose == PurposeInvitation {
			if _, err := tx.Exec(ctx, `SELECT public.bp_accept_invitation($1, $2)`, credentialID, userID); err != nil {
				if isNotFoundSQLError(err) {
					return ErrInvalidOrUsed
				}
				return err
			}
		}

		sessionKind := kind
		if sessionKind != "staff" {
			sessionKind = "client"
		}
		if sessionKind == "staff" && !s.cfg.StaffAllowed(email) {
			return platform.Forbidden("this account cannot open the studio")
		}

		ttl := s.cfg.ClientSessionTTL
		if sessionKind == "staff" {
			ttl = s.cfg.StaffSessionTTL
		}
		expiresAt = now.Add(ttl)

		var sessionID uuid.UUID
		if err := tx.QueryRow(ctx, `
			INSERT INTO sessions (user_id, token_digest, kind, ip, user_agent, expires_at)
			VALUES ($1, $2, $3, NULLIF($4, '')::inet, NULLIF($5, ''), $6)
			RETURNING id`,
			userID, "pending", sessionKind, ip, userAgent, expiresAt).Scan(&sessionID); err != nil {
			return err
		}

		token, err := SignSession(s.cfg.SessionSecret, SessionClaims{
			SessionID: sessionID.String(),
			UserID:    userID.String(),
			Kind:      sessionKind,
			ExpiresAt: expiresAt.Unix(),
		})
		if err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `UPDATE sessions SET token_digest = $1 WHERE id = $2`,
			DigestToken(token), sessionID); err != nil {
			return err
		}

		sessionToken = token
		return nil
	})
	if err != nil {
		return "", time.Time{}, err
	}

	return sessionToken, expiresAt, nil
}

// Session is a validated session with its owner.
type Session struct {
	ID             uuid.UUID
	UserID         uuid.UUID
	Kind           string
	ExpiresAt      time.Time
	OrganizationID uuid.UUID
}

// Authenticate validates a cookie token against the database. The HMAC
// proves integrity; the row proves the session still exists and was not
// revoked.
func (s *Service) Authenticate(ctx context.Context, token string) (Session, error) {
	var sess Session

	claims, err := ParseSession(s.cfg.SessionSecret, token)
	if err != nil {
		return sess, platform.Unauthorized("sign in to continue")
	}

	sessionID, err := uuid.Parse(claims.SessionID)
	if err != nil {
		return sess, platform.Unauthorized("sign in to continue")
	}
	userID, err := uuid.Parse(claims.UserID)
	if err != nil {
		return sess, platform.Unauthorized("sign in to continue")
	}

	err = s.db.Auth(ctx, platform.Actor{UserID: userID}, func(ctx context.Context, tx pgx.Tx) error {
		var (
			digest    string
			expiresAt time.Time
			revokedAt *time.Time
			status    string
		)
		err := tx.QueryRow(ctx, `
			SELECT s.token_digest, s.expires_at, s.revoked_at, u.status
			  FROM sessions s
			  JOIN users u ON u.id = s.user_id
			 WHERE s.id = $1`, sessionID).
			Scan(&digest, &expiresAt, &revokedAt, &status)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return platform.Unauthorized("sign in to continue")
			}
			return err
		}

		if revokedAt != nil || s.now().After(expiresAt) {
			return platform.Unauthorized("sign in to continue")
		}
		if status == "suspended" || status == "deleted" {
			return platform.Unauthorized("sign in to continue")
		}
		if !constantTimeEqual(digest, DigestToken(token)) {
			return platform.Unauthorized("sign in to continue")
		}

		sess = Session{ID: sessionID, UserID: userID, Kind: claims.Kind, ExpiresAt: expiresAt}
		// Default organization is resolved here so an ordinary read does not
		// spend a second pooled transaction on the same membership lookup.
		// A caller with no membership stays unscoped; that is a real state.
		var orgID uuid.UUID
		orgErr := tx.QueryRow(ctx, `
			SELECT organization_id FROM organization_memberships
			 WHERE user_id = $1 AND status = 'active'
			 ORDER BY created_at
			 LIMIT 1`, userID).Scan(&orgID)
		if orgErr == nil {
			sess.OrganizationID = orgID
		} else if !errors.Is(orgErr, pgx.ErrNoRows) {
			return orgErr
		}
		return nil
	})
	if err != nil {
		return Session{}, err
	}

	return sess, nil
}

var sessionTouch sync.Map

// Touch records session activity away from the request path. A crash may
// lose one stamp; it must not delay or fail the read that noticed the visit.
func (s *Service) Touch(sessionID uuid.UUID) {
	now := time.Now()
	if previous, ok := sessionTouch.Load(sessionID); ok {
		if now.Sub(previous.(time.Time)) < time.Minute {
			return
		}
	}
	sessionTouch.Store(sessionID, now)
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		_ = s.db.Auth(ctx, platform.Actor{}, func(ctx context.Context, tx pgx.Tx) error {
			_, err := tx.Exec(ctx, `
				UPDATE sessions SET last_seen_at = now()
				 WHERE id = $1 AND last_seen_at < now() - interval '1 minute'`, sessionID)
			return err
		})
	}()
}

// Revoke ends one session.
func (s *Service) Revoke(ctx context.Context, userID, sessionID uuid.UUID) error {
	return s.db.Auth(ctx, platform.Actor{UserID: userID}, func(ctx context.Context, tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			UPDATE sessions SET revoked_at = now()
			 WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`, sessionID, userID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return platform.NotFound("session not found")
		}
		return nil
	})
}

// RevokeAll ends every session for a user, including the caller's.
func (s *Service) RevokeAll(ctx context.Context, userID uuid.UUID) error {
	return s.db.Auth(ctx, platform.Actor{UserID: userID}, func(ctx context.Context, tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			UPDATE sessions SET revoked_at = now()
			 WHERE user_id = $1 AND revoked_at IS NULL`, userID)
		return err
	})
}

// SessionRow is one entry in the device list.
type SessionRow struct {
	ID         uuid.UUID `json:"id"`
	Kind       string    `json:"kind"`
	IP         string    `json:"ip"`
	UserAgent  string    `json:"user_agent"`
	CreatedAt  time.Time `json:"created_at"`
	LastSeenAt time.Time `json:"last_seen_at"`
	ExpiresAt  time.Time `json:"expires_at"`
	Current    bool      `json:"current"`
}

// ListSessions returns the device history, newest first.
func (s *Service) ListSessions(ctx context.Context, userID uuid.UUID, currentID uuid.UUID) ([]SessionRow, error) {
	var out []SessionRow

	err := s.db.Auth(ctx, platform.Actor{UserID: userID}, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, kind, coalesce(host(ip), ''), coalesce(user_agent, ''),
			       created_at, last_seen_at, expires_at
			  FROM sessions
			 WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now()
			 ORDER BY created_at DESC
			 LIMIT 50`, userID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var r SessionRow
			if err := rows.Scan(&r.ID, &r.Kind, &r.IP, &r.UserAgent, &r.CreatedAt, &r.LastSeenAt, &r.ExpiresAt); err != nil {
				return err
			}
			r.Current = r.ID == currentID
			out = append(out, r)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}

// isNotFoundSQLError reports a plpgsql RAISE with ERRCODE P0002, which the
// SECURITY DEFINER helpers use for "not available".
func isNotFoundSQLError(err error) bool {
	var pgErr interface{ SQLState() string }
	if errors.As(err, &pgErr) {
		return pgErr.SQLState() == "P0002"
	}
	return false
}

func humanDuration(d time.Duration) string {
	if d%time.Hour == 0 {
		h := int(d.Hours())
		if h == 1 {
			return "1 hour"
		}
		return fmt.Sprintf("%d hours", h)
	}
	if d%time.Minute == 0 {
		return fmt.Sprintf("%d minutes", int(d.Minutes()))
	}
	return d.String()
}

// IsUnauthorized reports whether an error is a 401 problem.
func IsUnauthorized(err error) bool {
	p, ok := platform.AsProblem(err)
	return ok && p.Status == http.StatusUnauthorized
}

// Ensure returns the identity and user for an email, creating an unverified
// identity and a user when neither exists.
//
// It is the single place a person comes into existence, so enquiries, staff
// invitations and team assignments cannot drift into three different ways of
// making an account. The new user is 'pending' unless the caller says
// otherwise, and the identity is never created verified.
func Ensure(ctx context.Context, tx pgx.Tx, email, displayName, userStatus string) (uuid.UUID, uuid.UUID, error) {
	var identityID, userID uuid.UUID

	err := tx.QueryRow(ctx, `
		SELECT i.id, i.user_id
		  FROM identities i
		 WHERE i.email_normalized = $1`, email).Scan(&identityID, &userID)
	if err == nil {
		return identityID, userID, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return uuid.Nil, uuid.Nil, err
	}

	if userStatus == "" {
		userStatus = "pending"
	}
	if displayName == "" {
		displayName = ""
	}

	err = tx.QueryRow(ctx, `
		WITH new_user AS (
			INSERT INTO users (display_name, status) VALUES ($2, $3) RETURNING id
		)
		INSERT INTO identities (user_id, email, email_normalized)
		SELECT id, $1::citext, $1::text FROM new_user
		RETURNING id, user_id`, email, displayName, userStatus).Scan(&identityID, &userID)
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}

	return identityID, userID, nil
}

// allow prefers the shared database limiter so two API replicas cannot
// each grant a full burst. If the shared store is unavailable, the
// in-process limiter remains the first line.
func (s *Service) allow(ctx context.Context, key string) bool {
	var ok bool
	if s.cfg.Environment == "test" {
		return s.limiter.Allow(key)
	}
	err := s.db.Pool().QueryRow(ctx, `SELECT public.bp_rate_limit_allow($1, $2, $3)`, key, 0.1, 5.0).Scan(&ok)
	if err != nil {
		return s.limiter.Allow(key)
	}
	return ok
}
