package platform

import (
	"io"
	"net/http"
	"strings"
	"testing"
)

type mailTransport func(*http.Request) (*http.Response, error)

func (f mailTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestResendRetryIdentity(t *testing.T) {
	var body string
	mail := Mail{IdempotencyKey: "notification/fixture", To: "test@example.invalid", Subject: "Test", Text: "Test", Tags: map[string]string{"z": "1", "a": "2"}}
	m := ResendMailer{APIKey: "fixture", From: "sender@example.invalid", Client: &http.Client{Transport: mailTransport(func(r *http.Request) (*http.Response, error) {
		raw, err := io.ReadAll(r.Body)
		if err != nil || r.Header.Get("Idempotency-Key") != mail.IdempotencyKey {
			t.Fatal("retry key missing")
		}
		if body != "" && body != string(raw) {
			t.Fatal("retry body changed")
		}
		body = string(raw)
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"id":"test-id"}`))}, nil
	})}}
	for range 10 {
		if id, err := m.Send(t.Context(), mail); err != nil || id != "test-id" {
			t.Fatalf("send %v", err)
		}
	}
}
