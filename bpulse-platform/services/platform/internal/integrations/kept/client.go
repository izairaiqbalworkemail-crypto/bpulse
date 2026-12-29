// Package kept is the HTTP adapter for Kept, the separate product that owns
// internal execution. The platform never shares a table with Kept. Only an
// approved status string and an approved public representative slug may
// cross the seam.
//
// The wire contract matches the legacy client in src/lib/workspace/kept.ts:
// HMAC-SHA256 over method, path, key, timestamp and body, POST
// /api/integrations/v1/enquiries, at most 20 enquiry ids per call.
package kept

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
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

const (
	Path          = "/api/integrations/v1/enquiries"
	MaxEnquiryIDs = 20
	clockSkew     = 5 * time.Minute
)

var (
	ErrUnavailable = errors.New("kept unavailable")
	ErrRejected    = errors.New("kept rejected")
	slugPattern    = regexp.MustCompile(`^[a-z0-9-]{1,64}$`)
	statusOK       = map[string]bool{
		"active": true, "paused": true, "completed": true, "archived": true,
	}
)

// Config is loaded from the environment in production and from the test
// harness in contract tests. Empty values fail closed.
type Config struct {
	Origin string
	Key    string
	Secret string
	HTTP   *http.Client
	Now    func() time.Time
}

// Client talks to one Kept origin.
type Client struct {
	cfg Config
}

// Enquiry is the only projection Kept is allowed to return.
type Enquiry struct {
	Status         *string
	Representative *string
}

type requestBody struct {
	SubjectID  string   `json:"subjectId"`
	Email      string   `json:"email"`
	EnquiryIDs []string `json:"enquiryIds"`
}

type envelope struct {
	SubjectID string `json:"subjectId"`
	Enquiries []struct {
		ID             string `json:"id"`
		Status         string `json:"status"`
		Representative string `json:"representative"`
	} `json:"enquiries"`
}

// New returns a client. It does not contact Kept.
func New(cfg Config) *Client {
	if cfg.HTTP == nil {
		cfg.HTTP = &http.Client{Timeout: 4 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		}}
	}
	if cfg.Now == nil {
		cfg.Now = time.Now
	}
	return &Client{cfg: cfg}
}

// FetchEnquiries asks Kept for the approved projection of a set of
// enquiries. A Kept outage is ErrUnavailable; a 401/409 is ErrRejected.
func (c *Client) FetchEnquiries(ctx context.Context, subjectID, email string, ids []string) (map[string]Enquiry, error) {
	out := make(map[string]Enquiry)
	if len(ids) == 0 {
		return out, nil
	}
	if len(ids) > MaxEnquiryIDs {
		return nil, fmt.Errorf("%w: enquiry id cap is %d", ErrRejected, MaxEnquiryIDs)
	}
	if err := c.ready(); err != nil {
		return nil, err
	}

	origin, err := url.Parse(c.cfg.Origin)
	if err != nil {
		return nil, fmt.Errorf("%w: invalid origin", ErrUnavailable)
	}
	if err := allowOrigin(origin); err != nil {
		return nil, err
	}

	payload, err := json.Marshal(requestBody{SubjectID: subjectID, Email: email, EnquiryIDs: ids})
	if err != nil {
		return nil, fmt.Errorf("%w: encode", ErrUnavailable)
	}
	timestamp := fmt.Sprintf("%d", c.cfg.Now().Unix())
	sig := Sign(c.cfg.Secret, "POST", Path, c.cfg.Key, timestamp, payload)

	endpoint := origin.ResolveReference(&url.URL{Path: Path})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint.String(), bytes.NewReader(payload))
	if err != nil {
		return nil, fmt.Errorf("%w: request", ErrUnavailable)
	}
	req.Header.Set("content-type", "application/json")
	req.Header.Set("x-integration", c.cfg.Key)
	req.Header.Set("x-timestamp", timestamp)
	req.Header.Set("x-signature", sig)

	resp, err := c.cfg.HTTP.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusConflict {
		return nil, fmt.Errorf("%w: http %d", ErrRejected, resp.StatusCode)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("%w: http %d", ErrUnavailable, resp.StatusCode)
	}

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
	if err != nil {
		return nil, fmt.Errorf("%w: read", ErrUnavailable)
	}
	var env envelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("%w: invalid json", ErrUnavailable)
	}
	if env.SubjectID != subjectID {
		return nil, fmt.Errorf("%w: invalid envelope", ErrUnavailable)
	}

	wanted := map[string]bool{}
	for _, id := range ids {
		wanted[id] = true
	}
	for _, entry := range env.Enquiries {
		if !wanted[entry.ID] {
			continue
		}
		item := Enquiry{}
		if statusOK[entry.Status] {
			status := entry.Status
			item.Status = &status
		}
		if slugPattern.MatchString(entry.Representative) {
			rep := entry.Representative
			item.Representative = &rep
		}
		out[entry.ID] = item
	}
	return out, nil
}

func (c *Client) ready() error {
	if c.cfg.Key == "" || c.cfg.Secret == "" || len(c.cfg.Secret) < 32 || c.cfg.Origin == "" {
		return fmt.Errorf("%w: integration not configured", ErrUnavailable)
	}
	return nil
}

// Sign produces the hex HMAC used on the wire.
func Sign(secret, method, path, key, timestamp string, body []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(strings.Join([]string{method, path, key, timestamp, string(body)}, "\n")))
	return hex.EncodeToString(mac.Sum(nil))
}

// Verify checks a signature with a constant-time compare and a five-minute
// window. Contract tests use this on the stub server.
func Verify(secret, method, path, key, timestamp, signature string, body []byte, now time.Time) bool {
	ts, err := parseUnix(timestamp)
	if err != nil {
		return false
	}
	if now.Sub(ts) > clockSkew || ts.Sub(now) > clockSkew {
		return false
	}
	want := Sign(secret, method, path, key, timestamp, body)
	return hmac.Equal([]byte(want), []byte(signature))
}

func parseUnix(timestamp string) (time.Time, error) {
	var n int64
	for _, c := range timestamp {
		if c < '0' || c > '9' {
			return time.Time{}, errors.New("timestamp")
		}
		n = n*10 + int64(c-'0')
	}
	if n == 0 {
		return time.Time{}, errors.New("timestamp")
	}
	return time.Unix(n, 0), nil
}

func allowOrigin(u *url.URL) error {
	host := u.Hostname()
	local := host == "localhost" || host == "127.0.0.1" || host == "::1"
	if local {
		if u.Scheme != "http" && u.Scheme != "https" {
			return fmt.Errorf("%w: insecure origin", ErrUnavailable)
		}
		return nil
	}
	if u.Scheme != "https" {
		return fmt.Errorf("%w: insecure origin", ErrUnavailable)
	}
	if ip := net.ParseIP(host); ip != nil && (ip.IsLoopback() || ip.IsPrivate()) {
		return fmt.Errorf("%w: insecure origin", ErrUnavailable)
	}
	return nil
}
