package relay

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

const testSecret = "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr"

func TestLookupReturnsPublicCampaignLabel(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != Path {
			t.Errorf("path %s", r.URL.Path)
		}
		body, _ := io.ReadAll(r.Body)
		var in Attribution
		if err := json.Unmarshal(body, &in); err != nil {
			t.Fatal(err)
		}
		if in.Campaign != "spring-rehearsal" {
			t.Errorf("campaign %s", in.Campaign)
		}
		_ = json.NewEncoder(w).Encode(Label{Campaign: in.Campaign, Source: "paid"})
	}))
	defer srv.Close()

	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	got, err := client.Lookup(context.Background(), Attribution{
		Campaign: "spring-rehearsal", LandingPath: "/check", ReferrerHost: "example.test",
	})
	if err != nil {
		t.Fatal(err)
	}
	if got.Source != "paid" {
		t.Fatalf("got %+v", got)
	}
}

func TestProductionRelayOriginIsRefused(t *testing.T) {
	client := New(Config{Origin: "https://relay.bpulse.dev", Key: "bpulse", Secret: testSecret})
	_, err := client.Lookup(context.Background(), Attribution{Campaign: "x"})
	if !errors.Is(err, ErrNoContract) {
		t.Fatalf("got %v", err)
	}
}

func TestUnconfiguredFailsClosed(t *testing.T) {
	client := New(Config{})
	_, err := client.Lookup(context.Background(), Attribution{Campaign: "x"})
	if !errors.Is(err, ErrUnavailable) {
		t.Fatalf("got %v", err)
	}
}

func TestStubRefusalIsRejected(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
	}))
	defer srv.Close()
	client := New(Config{Origin: srv.URL, Key: "bpulse", Secret: testSecret, HTTP: srv.Client()})
	_, err := client.Lookup(context.Background(), Attribution{Campaign: "x"})
	if !errors.Is(err, ErrRejected) {
		t.Fatalf("got %v", err)
	}
}

func TestSignatureIsRequiredByContractShape(t *testing.T) {
	now := time.Unix(1_800_000_000, 0)
	body := []byte(`{"campaign":"spring-rehearsal","landing_path":"/check","referrer_host":"example.test"}`)
	sig := Sign(testSecret, "POST", Path, "bpulse", "1800000000", body)
	if sig == "" || len(sig) != 64 {
		t.Fatalf("signature %s", sig)
	}
	other := Sign(testSecret, "POST", Path, "bpulse", "1800000000", []byte(`{}`))
	if other == sig {
		t.Fatal("signature must cover the body")
	}
	_ = now
}
