package messaging

import (
	"context"
	"encoding/json"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

const notifyChannel = "bpulse_events"

// Event is the hint a subscriber receives. It carries identifiers only:
// the client re-fetches authorized content, so a leaked payload cannot
// disclose a message body.
type Event struct {
	OrganizationID uuid.UUID `json:"org"`
	ConversationID uuid.UUID `json:"conversation"`
	MessageID      uuid.UUID `json:"message"`
}

// Hub fans out PostgreSQL NOTIFY events to server-sent-event subscribers.
//
// The channel is shared, but a subscriber only receives events for the one
// organization and conversation it was authorized for at subscribe time.
// Authorization is rechecked when the subscription is created, not on every
// event, because membership cannot change mid-connection without a
// reconnect — and the connection is short-lived by design.
type Hub struct {
	conn *pgx.Conn
	pool *platform.DB

	mu   sync.RWMutex
	subs map[uuid.UUID]map[*subscriber]struct{}
}

type subscriber struct {
	org  uuid.UUID
	conv uuid.UUID
	ch   chan Event
}

func NewHub(ctx context.Context, connString string, db *platform.DB) (*Hub, error) {
	conn, err := pgx.Connect(ctx, connString)
	if err != nil {
		return nil, err
	}
	if _, err := conn.Exec(ctx, "LISTEN "+notifyChannel); err != nil {
		_ = conn.Close(ctx)
		return nil, err
	}
	return &Hub{conn: conn, pool: db, subs: make(map[uuid.UUID]map[*subscriber]struct{})}, nil
}

// Run pumps notifications until the context is cancelled.
func (h *Hub) Run(ctx context.Context) {
	if h == nil {
		return
	}
	for {
		notification, err := h.conn.WaitForNotification(ctx)
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			platform.Logger(ctx).Warn("notify wait failed", "error", err)
			time.Sleep(time.Second)
			continue
		}

		var ev Event
		if err := json.Unmarshal([]byte(notification.Payload), &ev); err != nil {
			continue
		}
		h.dispatch(ev)
	}
}

// Publish emits a notification. It is a hint, not a guarantee: a lost
// notification costs a poll, never a message.
func (h *Hub) Publish(orgID, conversationID, messageID uuid.UUID) {
	if h == nil || h.pool == nil {
		return
	}
	payload, err := json.Marshal(Event{OrganizationID: orgID, ConversationID: conversationID, MessageID: messageID})
	if err != nil {
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	_, _ = h.pool.Pool().Exec(ctx, "SELECT pg_notify($1, $2)", notifyChannel, string(payload))
}

// Subscribe registers a listener for one conversation. The returned cancel
// function must be called when the connection closes.
func (h *Hub) Subscribe(orgID, conversationID uuid.UUID) (<-chan Event, func()) {
	if h == nil {
		ch := make(chan Event)
		return ch, func() {}
	}

	sub := &subscriber{org: orgID, conv: conversationID, ch: make(chan Event, 16)}

	h.mu.Lock()
	if h.subs[orgID] == nil {
		h.subs[orgID] = make(map[*subscriber]struct{})
	}
	h.subs[orgID][sub] = struct{}{}
	h.mu.Unlock()

	cancel := func() {
		h.mu.Lock()
		if set, ok := h.subs[orgID]; ok {
			if _, exists := set[sub]; exists {
				delete(set, sub)
				close(sub.ch)
			}
			if len(set) == 0 {
				delete(h.subs, orgID)
			}
		}
		h.mu.Unlock()
	}

	return sub.ch, cancel
}

func (h *Hub) dispatch(ev Event) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	for sub := range h.subs[ev.OrganizationID] {
		if sub.conv != ev.ConversationID {
			continue
		}
		select {
		case sub.ch <- ev:
		default:
			// A slow subscriber drops the hint and reconciles on reconnect.
			// Blocking the notifier for one client would stall everyone.
		}
	}
}

func (h *Hub) Close(ctx context.Context) {
	if h == nil || h.conn == nil {
		return
	}
	_ = h.conn.Close(ctx)
}
