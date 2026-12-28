// Package identity implements passwordless sign-in: a single-use credential
// delivered by email, exchanged for a session cookie.
//
// Two rules shape everything here:
//
//  1. A token is never stored. Only a SHA-256 digest is, so a database read
//     cannot produce a working credential.
//  2. A GET never redeems a credential. Mail security scanners prefetch
//     links; redemption happens only on an explicit POST from the page.
package identity

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

const tokenBytes = 32

// RandomToken returns a URL-safe, unguessable token.
func RandomToken() (string, error) {
	buf := make([]byte, tokenBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

// DigestToken returns the value stored in the database. The raw token is
// discarded after it is emailed.
func DigestToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func constantTimeEqual(a, b string) bool {
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}

// SessionClaims is the signed payload of a session cookie. It carries no
// personal data, only identifiers and an expiry.
type SessionClaims struct {
	SessionID string `json:"sid"`
	UserID    string `json:"uid"`
	Kind      string `json:"kind"` // client | staff
	ExpiresAt int64  `json:"exp"`
}

// SignSession produces `payload.signature`. The signature covers the payload,
// so it cannot be edited without the secret.
func SignSession(secret []byte, c SessionClaims) (string, error) {
	payload, err := json.Marshal(c)
	if err != nil {
		return "", err
	}
	encoded := base64.RawURLEncoding.EncodeToString(payload)

	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(encoded))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	return encoded + "." + sig, nil
}

var ErrInvalidToken = errors.New("invalid token")

// ParseSession verifies the signature and expiry, then returns the claims.
// It does not consult the database; the caller does that to catch revocation.
func ParseSession(secret []byte, token string) (SessionClaims, error) {
	var c SessionClaims

	encoded, sig, ok := strings.Cut(token, ".")
	if !ok {
		return c, ErrInvalidToken
	}

	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(encoded))
	want := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	if !constantTimeEqual(want, sig) {
		return c, ErrInvalidToken
	}

	payload, err := base64.RawURLEncoding.DecodeString(encoded)
	if err != nil {
		return c, ErrInvalidToken
	}
	if err := json.Unmarshal(payload, &c); err != nil {
		return c, ErrInvalidToken
	}
	if c.SessionID == "" || c.UserID == "" {
		return c, ErrInvalidToken
	}
	if time.Now().Unix() >= c.ExpiresAt {
		return c, ErrInvalidToken
	}
	return c, nil
}
