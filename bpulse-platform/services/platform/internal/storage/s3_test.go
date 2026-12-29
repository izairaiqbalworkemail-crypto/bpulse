package storage

import (
	"bytes"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func TestS3RoundTripAgainstLocalCompatibleServer(t *testing.T) {
	var mu sync.Mutex
	objects := map[string][]byte{}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") == "" || r.Header.Get("X-Amz-Date") == "" {
			http.Error(w, "unsigned", http.StatusForbidden)
			return
		}
		key := strings.TrimPrefix(r.URL.Path, "/pulse/")
		mu.Lock()
		defer mu.Unlock()
		switch r.Method {
		case http.MethodPut:
			body, _ := io.ReadAll(r.Body)
			if _, exists := objects[key]; exists {
				http.Error(w, "exists", http.StatusConflict)
				return
			}
			objects[key] = body
			w.WriteHeader(http.StatusOK)
		case http.MethodGet:
			body, ok := objects[key]
			if !ok {
				http.NotFound(w, r)
				return
			}
			_, _ = w.Write(body)
		case http.MethodDelete:
			delete(objects, key)
			w.WriteHeader(http.StatusNoContent)
		default:
			http.Error(w, "method", http.StatusMethodNotAllowed)
		}
	}))
	defer srv.Close()

	store, err := NewS3(S3Config{
		Endpoint:  srv.URL,
		Region:    "us-east-1",
		Bucket:    "pulse",
		AccessKey: "test",
		SecretKey: "test-secret-test-secret-test-secret",
		PathStyle: true,
	})
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()
	n, sum, err := store.Put(ctx, "org/abc", bytes.NewReader([]byte("hello")))
	if err != nil {
		t.Fatalf("put: %v", err)
	}
	if n != 5 || sum == "" {
		t.Fatalf("put result n=%d sum=%s", n, sum)
	}
	r, err := store.Open(ctx, "org/abc")
	if err != nil {
		t.Fatalf("open: %v", err)
	}
	got, _ := io.ReadAll(r)
	_ = r.Close()
	if string(got) != "hello" {
		t.Fatalf("got %q", got)
	}
	if err := store.Delete(ctx, "org/abc"); err != nil {
		t.Fatalf("delete: %v", err)
	}
}
