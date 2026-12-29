package platform

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/jackc/pgx/v5"
)

func TestHTTPQueryTotalsAreRequestScoped(t *testing.T) {
	timer := queryTimer{}
	outside := context.Background()
	if timer.TraceQueryStart(outside, nil, pgx.TraceQueryStartData{}) != outside {
		t.Fatal("background work started a request timer")
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /sample/{id}", func(_ http.ResponseWriter, r *http.Request) {
		if n, _ := QueryTotals(r.Context()); n != 0 {
			t.Fatal("previous request leaked")
		}
		ctx := timer.TraceQueryStart(r.Context(), nil, pgx.TraceQueryStartData{})
		timer.TraceQueryEnd(ctx, nil, pgx.TraceQueryEndData{})
		if n, us := QueryTotals(r.Context()); n != 1 || us < 0 {
			t.Fatalf("totals %d %d", n, us)
		}
	})
	for range 2 {
		Tracing(mux).ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/sample/private", nil))
	}
}
