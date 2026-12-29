package platform

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Mail is one outbound message. BodyHTML is optional; the plain text body is
// always present so a client that strips HTML still gets the content.
type Mail struct {
	To       string
	Subject  string
	Text     string
	HTML     string
	Template string
	Tags     map[string]string
}

// Mailer sends mail. The interface exists so tests and local development can
// capture messages instead of hitting a provider.
type Mailer interface {
	Send(ctx context.Context, m Mail) (providerID string, err error)
}

// ResendMailer posts to the Resend REST API. The API key is read from the
// environment and never logged.
type ResendMailer struct {
	APIKey string
	From   string
	Client *http.Client
}

func (r *ResendMailer) Send(ctx context.Context, m Mail) (string, error) {
	if r.APIKey == "" {
		return "", fmt.Errorf("resend: no API key configured")
	}
	if r.From == "" {
		return "", fmt.Errorf("resend: no sender configured")
	}

	body := map[string]any{
		"from":    r.From,
		"to":      []string{m.To},
		"subject": m.Subject,
		"text":    m.Text,
	}
	if m.HTML != "" {
		body["html"] = m.HTML
	}
	if len(m.Tags) > 0 {
		tags := make([]map[string]string, 0, len(m.Tags))
		for name, value := range m.Tags {
			tags = append(tags, map[string]string{"name": name, "value": value})
		}
		body["tags"] = tags
	}

	payload, err := json.Marshal(body)
	if err != nil {
		return "", fmt.Errorf("resend: encode: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(payload))
	if err != nil {
		return "", fmt.Errorf("resend: request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+r.APIKey)
	req.Header.Set("Content-Type", "application/json")

	client := r.Client
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}

	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("resend: send: %w", err)
	}
	defer resp.Body.Close()

	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))

	if resp.StatusCode >= 300 {
		// The provider body can contain a validation message; it never
		// contains the API key, but it is not safe to log verbatim either.
		return "", fmt.Errorf("resend: status %d", resp.StatusCode)
	}

	var out struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		return "", fmt.Errorf("resend: decode response: %w", err)
	}
	return out.ID, nil
}

// CaptureMailer records messages in memory. It is used by tests and by local
// development, where a magic link has to be inspectable without an inbox.
type CaptureMailer struct {
	Sent []Mail
}

func (c *CaptureMailer) Send(_ context.Context, m Mail) (string, error) {
	c.Sent = append(c.Sent, m)
	return fmt.Sprintf("captured-%d", len(c.Sent)), nil
}

// LastTo returns the most recent message addressed to email, or nil.
func (c *CaptureMailer) LastTo(email string) *Mail {
	for i := len(c.Sent) - 1; i >= 0; i-- {
		if c.Sent[i].To == email {
			return &c.Sent[i]
		}
	}
	return nil
}

// NoopMailer drops messages. Used when email is deliberately disabled.
type NoopMailer struct{}

func (NoopMailer) Send(context.Context, Mail) (string, error) { return "", nil }

// FileMailer writes each message as JSON under one directory. It is the
// development mail catcher: the sign-in screen can read the latest message
// for an address without an external inbox. Never enabled in production.
type FileMailer struct {
	Dir string
	mu  sync.Mutex
	n   int
}

func (f *FileMailer) Send(_ context.Context, m Mail) (string, error) {
	if f.Dir == "" {
		return "", fmt.Errorf("mail catcher directory is required")
	}
	if err := os.MkdirAll(f.Dir, 0o700); err != nil {
		return "", err
	}
	raw, err := json.Marshal(m)
	if err != nil {
		return "", err
	}
	f.mu.Lock()
	f.n++
	name := fmt.Sprintf("%d-%d.json", time.Now().UnixNano(), f.n)
	f.mu.Unlock()
	if err := os.WriteFile(filepath.Join(f.Dir, name), raw, 0o600); err != nil {
		return "", err
	}
	return "catcher-" + name, nil
}
