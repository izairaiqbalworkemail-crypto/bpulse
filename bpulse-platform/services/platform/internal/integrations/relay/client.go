// Package relay is the local-only adapter for Relay, the separate product
// that owns acquisition intelligence.
//
// This repository contains no production Relay HTTP contract. The legacy
// application never calls Relay over HTTP; it only records public
// attribution fields (landing path, referrer host, campaign) on an enquiry.
// Those fields stay on the platform enquiry. Relay must never receive a
// client email, message body, document, session or internal identifier.
//
// Until a signed production contract exists, this adapter will talk only to
// a loopback stub. A non-loopback origin is refused.
package relay

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const Path = "/api/integrations/v1/attribution"

var (
	ErrUnavailable = errors.New("relay unavailable")
	ErrRejected    = errors.New("relay rejected")
	ErrNoContract  = errors.New("relay production contract is not defined")
)

// Config is empty in every deployed environment until a contract is agreed.
type Config struct {
	Origin string
	Key    string
	Secret string
	HTTP   *http.Client
	Now    func() time.Time
}

// Client talks to a loopback Relay stub.
type Client struct {
	cfg Config
}

// Attribution is the only payload the platform may send. It carries no
// person, enquiry id, or message.
type Attribution struct {
	Campaign     string `json:"campaign"`
	LandingPath  string `json:"landing_path"`
	ReferrerHost string `json:"referrer_host"`
}

// Label is the only payload Relay may return.
type Label struct {
	Campaign string `json:"campaign"`
	Source   string `json:"source"`
}

type envelope struct {
	Campaign string `json:"campaign"`
	Source   string `json:"source"`
}

// New returns a client. It does not contact Relay.
func New(cfg Config) *Client {
	if cfg.HTTP == nil {
		cfg.HTTP = &http.Client{Timeout: 4 * time.Second}
	}
	if cfg.Now == nil {
		cfg.Now = time.Now
	}
	return &Client{cfg: cfg}
}

// Lookup asks a loopback stub to label a public campaign. Production
// origins fail closed because no live contract exists.
func (c *Client) Lookup(ctx context.Context, in Attribution) (Label, error) {
	if err := c.ready(); err != nil {
		return Label{}, err
	}
	origin, err := url.Parse(c.cfg.Origin)
	if err != nil {
		return Label{}, fmt.Errorf("%w: invalid origin", ErrUnavailable)
	}
	if !loopback(origin.Hostname()) {
		return Label{}, fmt.Errorf("%w: %s", ErrNoContract, origin.Hostname())
	}

	payload, err := json.Marshal(in)
	if err != nil {
		return Label{}, fmt.Errorf("%w: encode", ErrUnavailable)
	}
	if leaksPrivate(payload) {
		return Label{}, fmt.Errorf("%w: private field", ErrRejected)
	}

	timestamp := fmt.Sprintf("%d", c.cfg.Now().Unix())
	sig := Sign(c.cfg.Secret, "POST", Path, c.cfg.Key, timestamp, payload)
	endpoint := origin.ResolveReference(&url.URL{Path: Path})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint.String(), bytes.NewReader(payload))
	if err != nil {
		return Label{}, fmt.Errorf("%w: request", ErrUnavailable)
	}
	req.Header.Set("content-type", "application/json")
	req.Header.Set("x-integration", c.cfg.Key)
	req.Header.Set("x-timestamp", timestamp)
	req.Header.Set("x-signature", sig)

	resp, err := c.cfg.HTTP.Do(req)
	if err != nil {
		return Label{}, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusConflict {
		return Label{}, fmt.Errorf("%w: http %d", ErrRejected, resp.StatusCode)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return Label{}, fmt.Errorf("%w: http %d", ErrUnavailable, resp.StatusCode)
	}
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 16<<10))
	if err != nil {
		return Label{}, fmt.Errorf("%w: read", ErrUnavailable)
	}
	var env envelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return Label{}, fmt.Errorf("%w: invalid json", ErrUnavailable)
	}
	return Label{Campaign: env.Campaign, Source: env.Source}, nil
}

func (c *Client) ready() error {
	if c.cfg.Key == "" || c.cfg.Secret == "" || len(c.cfg.Secret) < 32 || c.cfg.Origin == "" {
		return fmt.Errorf("%w: integration not configured", ErrUnavailable)
	}
	return nil
}

// Sign matches the Kept HMAC construction so both seams share one verifier
// shape without sharing secrets.
func Sign(secret, method, path, key, timestamp string, body []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(strings.Join([]string{method, path, key, timestamp, string(body)}, "\n")))
	return hex.EncodeToString(mac.Sum(nil))
}

func loopback(host string) bool {
	return host == "localhost" || host == "127.0.0.1" || host == "::1"
}

func leaksPrivate(payload []byte) bool {
	lower := strings.ToLower(string(payload))
	for _, needle := range []string{"email", "message", "password", "token", "enquiry_id", "user_id"} {
		if strings.Contains(lower, needle) {
			return true
		}
	}
	return false
}
