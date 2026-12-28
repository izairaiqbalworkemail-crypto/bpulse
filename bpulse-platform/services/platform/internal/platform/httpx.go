package platform

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
)

const maxBodyBytes = 1 << 20 // 1 MiB

// WriteJSON writes v as JSON with a content type set. It is the only way
// a handler emits a body, so headers cannot drift between endpoints.
func WriteJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if v == nil {
		return
	}
	enc := json.NewEncoder(w)
	enc.SetEscapeHTML(true)
	_ = enc.Encode(v)
}

// WriteProblem writes an RFC 7807 body.
func WriteProblem(w http.ResponseWriter, p *Problem) {
	WriteJSON(w, p.Status, p)
}

// WriteErr converts any error into a problem response. An error that is not
// a Problem becomes a generic 500 with no internal detail leaked to the
// client, but the cause is logged so it is not invisible to the operator.
func WriteErr(w http.ResponseWriter, err error) {
	if p, ok := AsProblem(err); ok {
		WriteProblem(w, p)
		return
	}
	slog.Default().Error("unhandled error", "error", err)
	WriteProblem(w, Internal("something went wrong"))
}

// DecodeJSON reads a JSON body with a hard size limit and rejects unknown
// trailing content, so a proxy cannot smuggle a second document.
func DecodeJSON(r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(nil, r.Body, maxBodyBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		if errors.Is(err, io.EOF) {
			return BadRequest("empty_body", "a JSON body is required")
		}
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return newProblem(http.StatusRequestEntityTooLarge, "body_too_large", "the request body is too large")
		}
		return BadRequest("invalid_json", "the request body is not valid JSON")
	}
	if dec.More() {
		return BadRequest("invalid_json", "exactly one JSON document is allowed")
	}
	return nil
}

// ── Middleware ────────────────────────────────────────────────────────

type statusWriter struct {
	http.ResponseWriter
	status int
	bytes  int
}

func (s *statusWriter) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

func (s *statusWriter) Write(b []byte) (int, error) {
	if s.status == 0 {
		s.status = http.StatusOK
	}
	n, err := s.ResponseWriter.Write(b)
	s.bytes += n
	return n, err
}

// RequestID gives every request a correlation id and echoes it back.
func RequestID(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := r.Header.Get("X-Request-Id")
		if _, err := uuid.Parse(id); err != nil {
			id = uuid.NewString()
		}
		w.Header().Set("X-Request-Id", id)
		next.ServeHTTP(w, r.WithContext(WithRequestID(r.Context(), id)))
	})
}

// Recoverer turns a panic into a 500 instead of dropping the connection.
func Recoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				Logger(r.Context()).Error("panic recovered", "panic", rec)
				WriteProblem(w, Internal("something went wrong"))
			}
		}()
		next.ServeHTTP(w, r)
	})
}

// SecurityHeaders sets the conservative defaults every response gets.
func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		h.Set("Cross-Origin-Resource-Policy", "same-origin")
		next.ServeHTTP(w, r)
	})
}

// RequireSameOrigin rejects state-changing requests that did not originate
// from this application. Combined with SameSite cookies this is the CSRF
// defence; there is no token to leak into a referrer.
func RequireSameOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			next.ServeHTTP(w, r)
			return
		}

		origin := r.Header.Get("Origin")
		if origin == "" {
			// Non-browser clients and same-origin fetches that omit Origin.
			if r.Header.Get("Sec-Fetch-Site") == "cross-site" {
				WriteProblem(w, Forbidden("cross-site request rejected"))
				return
			}
			next.ServeHTTP(w, r)
			return
		}

		host := r.Host
		if strings.TrimPrefix(strings.TrimPrefix(origin, "https://"), "http://") != host {
			WriteProblem(w, Forbidden("cross-site request rejected"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// ── Request context helpers ───────────────────────────────────────────

type ctxString string

const requestIDKey ctxString = "request_id"

func WithRequestID(ctx context.Context, id string) context.Context {
	return context.WithValue(ctx, requestIDKey, id)
}

func RequestIDFrom(ctx context.Context) string {
	if v, ok := ctx.Value(requestIDKey).(string); ok {
		return v
	}
	return ""
}

// ClientIP returns the immediate peer address. It deliberately ignores
// X-Forwarded-For: trusting a header the client can forge is how rate
// limits become advisory. The reverse proxy rewrites the peer address.
func ClientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// NoStore stops shared caches from retaining authenticated responses.
func NoStore(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store, max-age=0")
		w.Header().Set("Pragma", "no-cache")
		next.ServeHTTP(w, r)
	})
}

// Timeout bounds handler work.
func Timeout(d time.Duration) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.TimeoutHandler(next, d, `{"type":"`+problemBase+`timeout","title":"Gateway Timeout","status":504}`)
	}
}
