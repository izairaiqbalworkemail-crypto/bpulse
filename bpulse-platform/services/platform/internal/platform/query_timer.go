package platform

import (
	"context"
	"sync/atomic"
	"time"

	"github.com/jackc/pgx/v5"
)

// Collect only timings and counts. Never retain query text, arguments or errors.
type queryTimer struct{}
type statsKey struct{}
type startKey struct{}
type queryStats struct {
	acquire, held atomic.Int64
	count         atomic.Int64
	nanos         atomic.Int64
}

func (queryTimer) TraceQueryStart(ctx context.Context, _ *pgx.Conn, _ pgx.TraceQueryStartData) context.Context {
	if ctx.Value(statsKey{}) == nil {
		return ctx
	}
	return context.WithValue(ctx, startKey{}, time.Now())
}

func (queryTimer) TraceQueryEnd(ctx context.Context, _ *pgx.Conn, _ pgx.TraceQueryEndData) {
	stats, _ := ctx.Value(statsKey{}).(*queryStats)
	start, ok := ctx.Value(startKey{}).(time.Time)
	if stats != nil && ok {
		stats.count.Add(1)
		stats.nanos.Add(time.Since(start).Nanoseconds())
	}
}

// QueryTotals includes transaction control and row consumption. Concurrent
// statements can sum to more than the wall time of the request.
func QueryTotals(ctx context.Context) (count, microseconds int64) {
	stats, _ := ctx.Value(statsKey{}).(*queryStats)
	if stats == nil {
		return 0, 0
	}
	return stats.count.Load(), stats.nanos.Load() / 1000
}

// PoolTimes returns cumulative acquisition and connection hold times in microseconds.
func PoolTimes(ctx context.Context) (int64, int64) {
	stats, _ := ctx.Value(statsKey{}).(*queryStats)
	if stats == nil {
		return 0, 0
	}
	return stats.acquire.Load(), stats.held.Load()
}
