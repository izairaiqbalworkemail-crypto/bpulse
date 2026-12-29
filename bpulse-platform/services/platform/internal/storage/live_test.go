package storage

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"io"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"
)

func TestLiveMinIORoundTrip(t *testing.T) {
	endpoint := os.Getenv("S3_TEST_ENDPOINT")
	if endpoint == "" {
		t.Skip("S3_TEST_ENDPOINT is not set")
	}
	store, err := NewS3(S3Config{
		Endpoint:  endpoint,
		Region:    "us-east-1",
		Bucket:    envOr("S3_TEST_BUCKET", "bpulse-docs"),
		AccessKey: os.Getenv("S3_TEST_ACCESS_KEY"),
		SecretKey: os.Getenv("S3_TEST_SECRET_KEY"),
		PathStyle: true,
	})
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	key := "org-a/version-1"
	body := []byte("immutable version one")
	size, digest, err := store.Put(ctx, key, bytes.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	sum := sha256.Sum256(body)
	if size != int64(len(body)) || digest != hex.EncodeToString(sum[:]) {
		t.Fatalf("digest mismatch size=%d digest=%s", size, digest)
	}
	got, err := store.Open(ctx, key)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := io.ReadAll(got)
	got.Close()
	if !bytes.Equal(raw, body) {
		t.Fatal("stored bytes changed")
	}

	// A second organization prefix must not be readable by guessing the
	// other tenant's key through an unsigned request.
	anon, err := http.Get(strings.TrimRight(endpoint, "/") + "/" + envOr("S3_TEST_BUCKET", "bpulse-docs") + "/" + key)
	if err != nil {
		t.Fatal(err)
	}
	anon.Body.Close()
	if anon.StatusCode == http.StatusOK {
		t.Fatal("object was publicly readable")
	}

	other := "org-b/version-1"
	if _, _, err := store.Put(ctx, other, bytes.NewReader([]byte("other tenant"))); err != nil {
		t.Fatal(err)
	}
	if err := store.Delete(ctx, key); err != nil {
		t.Fatal(err)
	}
	if _, err := store.Open(ctx, key); err == nil {
		t.Fatal("deleted object was still readable")
	}
	_ = store.Delete(ctx, other)
}

func TestLiveClamdCleanAndEICAR(t *testing.T) {
	addr := os.Getenv("CLAMD_TEST_ADDR")
	if addr == "" {
		t.Skip("CLAMD_TEST_ADDR is not set")
	}
	scanner := &Clamd{Addr: addr}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	clean, err := scanner.Scan(ctx, strings.NewReader("ordinary project notes"))
	if err != nil {
		t.Fatal(err)
	}
	if !clean.Clean {
		t.Fatalf("clean file rejected: %s", clean.Detail)
	}

	eicar := `X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`
	bad, err := scanner.Scan(ctx, strings.NewReader(eicar))
	if err != nil {
		t.Fatal(err)
	}
	if bad.Clean {
		t.Fatal("EICAR was marked clean")
	}

	closed := &Clamd{Addr: "127.0.0.1:1"}
	if _, err := closed.Scan(ctx, strings.NewReader("notes")); err == nil {
		t.Fatal("unavailable scanner failed open")
	}
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
