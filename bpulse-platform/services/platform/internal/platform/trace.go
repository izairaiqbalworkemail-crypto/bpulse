package platform

import (
	"context"
	"net/http"
	"os"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/stdout/stdouttrace"
	"go.opentelemetry.io/otel/propagation"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	"go.opentelemetry.io/otel/trace"
)

// Trace is the identifiers copied onto request logs. Bodies, cookies and
// tokens are never attached to a span.
type Trace struct {
	TraceID string
	SpanID  string
}

// InitTracing installs a process tracer. Spans are exported only when
// OTEL_TRACES_EXPORTER=stdout, so production stays quiet until a collector
// is configured by the owner.
func InitTracing(service string) (func(context.Context) error, error) {
	otel.SetTextMapPropagator(propagation.TraceContext{})
	if os.Getenv("OTEL_TRACES_EXPORTER") != "stdout" {
		provider := sdktrace.NewTracerProvider()
		otel.SetTracerProvider(provider)
		return provider.Shutdown, nil
	}
	exporter, err := stdouttrace.New(stdouttrace.WithPrettyPrint())
	if err != nil {
		return nil, err
	}
	provider := sdktrace.NewTracerProvider(sdktrace.WithBatcher(exporter))
	otel.SetTracerProvider(provider)
	_ = service
	return provider.Shutdown, nil
}

func Tracing(next http.Handler) http.Handler {
	tracer := otel.Tracer("bpulse.api")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctx := otel.GetTextMapPropagator().Extract(r.Context(), propagation.HeaderCarrier(r.Header))
		ctx, span := tracer.Start(ctx, r.Method, trace.WithSpanKind(trace.SpanKindServer))
		defer span.End()
		stats := &queryStats{}
		ctx = context.WithValue(ctx, statsKey{}, stats)
		span.SetAttributes(attribute.String("request_id", RequestIDFrom(r.Context())))
		otel.GetTextMapPropagator().Inject(ctx, propagation.HeaderCarrier(w.Header()))
		req := r.WithContext(ctx)
		next.ServeHTTP(w, req)
		if req.Pattern != "" {
			span.SetName(req.Pattern)
			span.SetAttributes(attribute.String("http.route", req.Pattern))
		}
		count, elapsed := QueryTotals(ctx)
		acquire, held := PoolTimes(ctx)
		span.SetAttributes(attribute.Int64("db.acquire_us", acquire), attribute.Int64("db.held_us", held))
		span.SetAttributes(attribute.Int64("db.query_count", count), attribute.Int64("db.query_us", elapsed))
	})
}

func TraceFrom(ctx context.Context) Trace {
	sc := trace.SpanContextFromContext(ctx)
	if !sc.IsValid() {
		return Trace{}
	}
	return Trace{TraceID: sc.TraceID().String(), SpanID: sc.SpanID().String()}
}
