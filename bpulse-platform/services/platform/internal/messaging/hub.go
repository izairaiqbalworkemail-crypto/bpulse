package messaging

import (
	"context"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

const notifyChannel = "bpulse_events"

// Event is the hint a subscriber receives. It carries identifiers only:
// the client re-fetches authorized content, so a leaked payload cannot
// disclose a message body.
type Event = realtime.Event

// Hub fans out PostgreSQL NOTIFY events to server-sent-event subscribers.
//
// A subscriber receives events for one organization it was authorized for
// at subscribe time. Authorization is rechecked on every reconnect. The
// connection is short-lived by design, and every subsequent read is
// authorized independently.
type Hub struct {
	connString string
	conn       *pgx.Conn
	pool       *platform.DB

	mu   sync.RWMutex
	subs map[uuid.UUID]map[*subscriber]struct{}
	all  map[*subscriber]struct{}
}

type subscriber struct {
	org           uuid.UUID
	user          uuid.UUID
	staff         bool
	conv          uuid.UUID
	studio        bool
	scoped        bool
	projects      map[uuid.UUID]struct{}
	conversations map[uuid.UUID]struct{}
	ch            chan Event
}

func listenURL(connString string) string {
	u, err := url.Parse(connString)
	if err != nil {
		return connString
	}
	q := u.Query()
	for key := range q {
		if strings.HasPrefix(key, "pool_") {
			q.Del(key)
		}
	}
	u.RawQuery = q.Encode()
	return u.String()
}

func NewHub(ctx context.Context, connString string, db *platform.DB) (*Hub, error) {
	connString = listenURL(connString)
	conn, err := pgx.Connect(ctx, connString)
	if err != nil {
		return nil, err
	}
	if _, err := conn.Exec(ctx, "LISTEN "+notifyChannel); err != nil {
		_ = conn.Close(ctx)
		return nil, err
	}
	return &Hub{
		connString: connString,
		conn:       conn,
		pool:       db,
		subs:       make(map[uuid.UUID]map[*subscriber]struct{}),
		all:        make(map[*subscriber]struct{}),
	}, nil
}

// Run pumps notifications until the context is cancelled. A dropped listen
// connection is retried so one database blip does not silence every stream.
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
			if reconnErr := h.reconnect(ctx); reconnErr != nil {
				platform.Logger(ctx).Warn("notify reconnect failed", "error", reconnErr)
			}
			continue
		}

		ev, err := realtime.Parse(notification.Payload)
		if err != nil {
			continue
		}
		h.dispatch(ev)
	}
}

func (h *Hub) reconnect(ctx context.Context) error {
	if h.conn != nil {
		_ = h.conn.Close(ctx)
	}
	conn, err := pgx.Connect(ctx, h.connString)
	if err != nil {
		return err
	}
	if _, err := conn.Exec(ctx, "LISTEN "+notifyChannel); err != nil {
		_ = conn.Close(ctx)
		return err
	}
	h.conn = conn
	return nil
}

// Publish remains for callers that still announce a message after commit.
// Prefer realtime.Emit inside the business transaction.
func (h *Hub) Publish(orgID, conversationID, messageID uuid.UUID) {
	if h == nil || h.pool == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	_, _ = h.pool.Pool().Exec(ctx, `
		SELECT public.bp_emit_workspace_event($1, 'message.created', NULL, $2, 'message', $3, 'org', NULL)`,
		orgID, conversationID, messageID)
}

// Subscribe registers a listener for one conversation. Kept so existing
// messaging clients keep working.
func (h *Hub) Subscribe(orgID, conversationID uuid.UUID) (<-chan Event, func()) {
	return h.SubscribeWorkspace(orgID, uuid.Nil, false, conversationID, false)
}

// SubscribeWorkspace registers a listener for one organization, optionally
// filtered to one conversation. Studio listeners set studio=true and
// receive every organization's events they are staff for.
func (h *Hub) SubscribeWorkspace(orgID, userID uuid.UUID, staff bool, conversationID uuid.UUID, studio bool) (<-chan Event, func()) {
	return h.subscribe(orgID, userID, staff, conversationID, studio, nil, nil, false)
}

// SubscribeScoped is the client stream. Project and conversation hints are
// delivered only when the subscriber can already open that record.
func (h *Hub) SubscribeScoped(orgID, userID uuid.UUID, conversationID uuid.UUID, projects, conversations []uuid.UUID) (<-chan Event, func()) {
	projectSet := make(map[uuid.UUID]struct{}, len(projects))
	for _, id := range projects {
		projectSet[id] = struct{}{}
	}
	conversationSet := make(map[uuid.UUID]struct{}, len(conversations))
	for _, id := range conversations {
		conversationSet[id] = struct{}{}
	}
	return h.subscribe(orgID, userID, false, conversationID, false, projectSet, conversationSet, true)
}

func (h *Hub) subscribe(orgID, userID uuid.UUID, staff bool, conversationID uuid.UUID, studio bool, projects, conversations map[uuid.UUID]struct{}, scoped bool) (<-chan Event, func()) {
	if h == nil {
		ch := make(chan Event)
		return ch, func() {}
	}

	sub := &subscriber{
		org: orgID, user: userID, staff: staff, conv: conversationID, studio: studio,
		scoped: scoped, projects: projects, conversations: conversations,
		ch: make(chan Event, 32),
	}

	h.mu.Lock()
	if studio {
		h.all[sub] = struct{}{}
	} else {
		if h.subs[orgID] == nil {
			h.subs[orgID] = make(map[*subscriber]struct{})
		}
		h.subs[orgID][sub] = struct{}{}
	}
	h.mu.Unlock()

	cancel := func() {
		h.mu.Lock()
		defer h.mu.Unlock()
		if studio {
			if _, exists := h.all[sub]; exists {
				delete(h.all, sub)
				close(sub.ch)
			}
			return
		}
		if set, ok := h.subs[orgID]; ok {
			if _, exists := set[sub]; exists {
				delete(set, sub)
				close(sub.ch)
			}
			if len(set) == 0 {
				delete(h.subs, orgID)
			}
		}
	}

	return sub.ch, cancel
}

func (h *Hub) dispatch(ev Event) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	deliver := func(sub *subscriber) {
		if sub.conv != uuid.Nil && ev.ConversationID != sub.conv {
			return
		}
		if ev.Audience == "user" && sub.user != ev.AudienceUserID {
			return
		}
		if !realtime.Visible(ev, sub.user, sub.staff || sub.studio) {
			return
		}
		if sub.scoped {
			if ev.ProjectID != uuid.Nil {
				if _, ok := sub.projects[ev.ProjectID]; !ok {
					return
				}
			}
			if ev.ConversationID != uuid.Nil {
				if _, ok := sub.conversations[ev.ConversationID]; !ok {
					return
				}
			}
		}
		select {
		case sub.ch <- ev:
		default:
			// A slow subscriber drops the hint and reconciles on reconnect.
		}
	}

	for sub := range h.subs[ev.OrganizationID] {
		deliver(sub)
	}
	for sub := range h.all {
		deliver(sub)
	}
}

// DisconnectUser closes every subscription for one person in one
// organization. Used when membership is revoked so private views clear
// immediately rather than waiting for the next poll.
func (h *Hub) DisconnectUser(orgID, userID uuid.UUID) {
	if h == nil {
		return
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	for sub := range h.subs[orgID] {
		if sub.user == userID {
			delete(h.subs[orgID], sub)
			close(sub.ch)
		}
	}
}

func (h *Hub) Close(ctx context.Context) {
	if h == nil || h.conn == nil {
		return
	}
	_ = h.conn.Close(ctx)
}

// ConnectionCount reports live subscribers, for health reporting.
func (h *Hub) ConnectionCount() int {
	if h == nil {
		return 0
	}
	h.mu.RLock()
	defer h.mu.RUnlock()
	n := len(h.all)
	for _, set := range h.subs {
		n += len(set)
	}
	return n
}
