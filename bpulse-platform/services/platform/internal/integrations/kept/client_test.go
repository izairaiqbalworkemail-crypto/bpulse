package kept

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

const testSecret = "ssssssssssssssssssssssssssssssssssssssss"

func TestFetchKeepsOnlyApprovedProjection(t *testing.T) {
	srv := stubKept(t, func(w http.ResponseWriter, r *http.Request, body []byte) {
		_ = json.NewEncoder(w).Encode(map[string]any{
			"subjectId": "subject-1",
			"enquiries": []map[string]any{
				{"id": "e1", "status": "active", "representative": "aneeb", "projectName": "secret", "notes": "no"},
				{"id": "e2", "status": "not-a-status", "representative": "Bad Slug!"},
				{"id": "other", "status": "active", "representative": "aneeb"},
			},
		})
	})
	defer srv.Close()

	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	got, err := client.FetchEnquiries(context.Background(), "subject-1", "a@b.test", []string{"e1", "e2"})
	if err != nil {
		t.Fatal(err)
	}
	if got["e1"].Status == nil || *got["e1"].Status != "active" {
		t.Fatalf("e1 status: %+v", got["e1"])
	}
	if got["e1"].Representative == nil || *got["e1"].Representative != "aneeb" {
		t.Fatalf("e1 representative: %+v", got["e1"])
	}
	if got["e2"].Status != nil || got["e2"].Representative != nil {
		t.Fatalf("e2 should drop unknown fields: %+v", got["e2"])
	}
	if _, ok := got["other"]; ok {
		t.Fatal("unrequested enquiry leaked into the result")
	}
}

func TestSignatureCoversMethodPathKeyTimestampAndBody(t *testing.T) {
	var saw http.Header
	var sawBody []byte
	now := time.Now()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		saw = r.Header.Clone()
		sawBody = append([]byte(nil), body...)
		if !Verify(testSecret, r.Method, Path, r.Header.Get("x-integration"), r.Header.Get("x-timestamp"), r.Header.Get("x-signature"), body, now) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"subjectId": "s", "enquiries": []any{}})
	}))
	defer srv.Close()

	client := New(Config{
		Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client(),
		Now: func() time.Time { return now },
	})
	if _, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", []string{"e1"}); err != nil {
		t.Fatal(err)
	}
	if saw.Get("x-integration") != "bpulse" {
		t.Fatalf("key header: %s", saw.Get("x-integration"))
	}
	if saw.Get("x-timestamp") != fmt.Sprintf("%d", now.Unix()) {
		t.Fatalf("timestamp: %s", saw.Get("x-timestamp"))
	}
	if !Verify(testSecret, "POST", Path, "bpulse", saw.Get("x-timestamp"), saw.Get("x-signature"), sawBody, now) {
		t.Fatal("signature did not verify")
	}
}

func TestRefusalIsDistinctFromOutage(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
	}))
	defer srv.Close()
	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	_, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", []string{"e1"})
	if !errors.Is(err, ErrRejected) {
		t.Fatalf("got %v", err)
	}
}

func TestInvalidEnvelopeIsUnavailable(t *testing.T) {
	srv := stubKept(t, func(w http.ResponseWriter, r *http.Request, body []byte) {
		_ = json.NewEncoder(w).Encode(map[string]any{"subjectId": "someone-else", "enquiries": []any{}})
	})
	defer srv.Close()
	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	_, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", []string{"e1"})
	if !errors.Is(err, ErrUnavailable) {
		t.Fatalf("got %v", err)
	}
}

func TestUnconfiguredFailsClosed(t *testing.T) {
	client := New(Config{})
	_, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", []string{"e1"})
	if !errors.Is(err, ErrUnavailable) {
		t.Fatalf("got %v", err)
	}
}

func TestEmptyIDListDoesNotCall(t *testing.T) {
	called := false
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
	}))
	defer srv.Close()
	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	got, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", nil)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 0 || called {
		t.Fatal("empty list must not call Kept")
	}
}

func TestProductionOriginMustBeHTTPS(t *testing.T) {
	client := New(Config{Origin: "http://kept.bpulse.dev", Key: "bpulse", Secret: testSecret})
	_, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", []string{"e1"})
	if !errors.Is(err, ErrUnavailable) {
		t.Fatalf("got %v", err)
	}
}

func TestCapRejectsMoreThanTwentyIDs(t *testing.T) {
	ids := make([]string, 21)
	for i := range ids {
		ids[i] = "e"
	}
	client := New(Config{Origin: "http://127.0.0.1:9", Key: "bpulse", Secret: testSecret})
	_, err := client.FetchEnquiries(context.Background(), "s", "a@b.test", ids)
	if !errors.Is(err, ErrRejected) {
		t.Fatalf("got %v", err)
	}
}

func stubKept(t *testing.T, handle func(http.ResponseWriter, *http.Request, []byte)) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != Path || r.Method != http.MethodPost {
			t.Errorf("unexpected %s %s", r.Method, r.URL.Path)
			w.WriteHeader(http.StatusNotFound)
			return
		}
		body, _ := io.ReadAll(r.Body)
		if !Verify(testSecret, r.Method, Path, r.Header.Get("x-integration"), r.Header.Get("x-timestamp"), r.Header.Get("x-signature"), body, time.Now()) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		if !strings.Contains(r.Header.Get("content-type"), "application/json") {
			t.Errorf("content-type %s", r.Header.Get("content-type"))
		}
		handle(w, r, body)
	}))
}
