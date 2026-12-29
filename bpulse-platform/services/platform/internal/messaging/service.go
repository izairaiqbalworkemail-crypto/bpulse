// Package messaging is the communication engine.
//
// Two guarantees drive the design:
//
//   - A message is durable before the API acknowledges it. The row and the
//     outbox event are written in one transaction, so an email outage cannot
//     lose a message.
//   - A retry cannot duplicate a message. A client-supplied operation id is
//     unique per author, so replaying a send returns the original row.
package messaging

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// Access errors are deliberately distinct from "not found" only where the
// caller is allowed to know the difference.
var (
	ErrNotParticipant = platform.NotFound("conversation not found")
	ErrClosed         = platform.Conflict("conversation_closed", "this conversation is closed")
	ErrBodyTooLong    = platform.BadRequest("invalid_body", "keep the message under 10000 characters")
)

// Conversation is a list entry with derived unread and participant counts.
type Conversation struct {
	ID               uuid.UUID  `json:"id"`
	ProjectID        *uuid.UUID `json:"project_id"`
	ProjectName      string     `json:"project_name"`
	Kind             string     `json:"kind"`
	Topic            string     `json:"topic"`
	Status           string     `json:"status"`
	LastMessageAt    *time.Time `json:"last_message_at"`
	LastMessageBody  string     `json:"last_message_preview"`
	LastMessageBy    string     `json:"last_message_author"`
	LastMessageKind  string     `json:"last_message_author_kind"`
	Unread           int        `json:"unread"`
	ParticipantCount int        `json:"participant_count"`
}

// Message is a published message.
type Message struct {
	Request        *ThreadRequest `json:"request,omitempty"`
	Saved          bool           `json:"saved"`
	Mine           bool           `json:"mine"`
	ID             uuid.UUID      `json:"id"`
	ConversationID uuid.UUID      `json:"conversation_id"`
	AuthorID       *uuid.UUID     `json:"author_id"`
	AuthorKind     string         `json:"author_kind"`
	AuthorName     string         `json:"author_name"`
	Body           string         `json:"body"`
	Format         string         `json:"format"`
	ReplyToID      *uuid.UUID     `json:"reply_to_id"`
	Status         string         `json:"status"`
	Revision       int            `json:"revision"`
	CreatedAt      time.Time      `json:"created_at"`
	EditedAt       *time.Time     `json:"edited_at"`
	// Pending is only ever set by a client optimistically. The server always
	// returns a committed message, so this is false here.
	Pending     bool         `json:"pending"`
	Attachments []Attachment `json:"attachments,omitempty"`
}

// Attachment is a document version linked to a message. The bytes stay
// behind the document download gate; this record is only a name and an id.
type Attachment struct {
	DocumentID uuid.UUID `json:"document_id"`
	VersionID  uuid.UUID `json:"version_id"`
	Title      string    `json:"title"`
	Filename   string    `json:"filename"`
	ScanStatus string    `json:"scan_status"`
}

type Service struct {
	db  *platform.DB
	hub *Hub
	now func() time.Time
}

func NewService(db *platform.DB, hub *Hub) *Service {
	return &Service{db: db, hub: hub, now: time.Now}
}

// ── Authorization ─────────────────────────────────────────────────────

// authorize resolves a conversation and proves the actor may read it.
//
// For a client that means: active organization membership, a current
// participant row on the conversation, and — when the conversation belongs
// to a project — a current published participant row on that project.
// Membership alone is never enough.
func authorize(ctx context.Context, tx pgx.Tx, actor platform.Actor, orgID, conversationID uuid.UUID) (Conversation, error) {
	var c Conversation

	// One snapshot checks the thread, current participation and project grant.
	// Participant status remains mandatory for staff as well as clients.
	err := tx.QueryRow(ctx, `SELECT c.id,c.project_id,c.kind,coalesce(c.topic,''),c.status,c.last_message_at
    FROM conversations c
    JOIN conversation_participants cp ON cp.conversation_id=c.id AND cp.user_id=$3 AND cp.left_at IS NULL
    WHERE c.id=$1 AND c.organization_id=$2
      AND ($4::boolean OR public.bp_project_reader(c.organization_id,c.project_id,$3))`,
		conversationID, orgID, actor.UserID, actor.Staff).Scan(&c.ID, &c.ProjectID, &c.Kind, &c.Topic, &c.Status, &c.LastMessageAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return c, ErrNotParticipant
	}
	if err != nil {
		return c, err
	}
	return c, nil
}

// ── Reads ─────────────────────────────────────────────────────────────

// ListConversations returns the conversations the actor may see, newest
// activity first. Unread is derived from the read cursor, never stored.
func (s *Service) ListConversations(ctx context.Context, actor platform.Actor, orgID uuid.UUID, limit int) ([]Conversation, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	var out []Conversation

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT c.id, c.project_id, coalesce(p.name, ''), c.kind, coalesce(c.topic, ''), c.status,
			       c.last_message_at,
			       coalesce(lm.body, ''), coalesce(lm.author_name, ''), coalesce(lm.author_kind, ''),
			       (SELECT count(*)::int FROM messages m
			         WHERE m.conversation_id = c.id
			           AND m.status = 'published'
			           AND m.author_id IS DISTINCT FROM $1
			           AND m.created_at > COALESCE(rc.last_read_at, to_timestamp(0))) AS unread,
			       (SELECT count(*)::int FROM conversation_participants p
			         WHERE p.conversation_id = c.id AND p.left_at IS NULL) AS participants
			  FROM conversations c
			  LEFT JOIN projects p ON p.id = c.project_id
			  LEFT JOIN LATERAL (
			    SELECT left(m.body, 160) AS body, m.author_name, m.author_kind
			      FROM messages m
			     WHERE m.conversation_id = c.id AND m.status = 'published'
			     ORDER BY m.created_at DESC, m.id DESC
			     LIMIT 1
			  ) lm ON true
			  LEFT JOIN read_cursors rc ON rc.conversation_id = c.id AND rc.user_id = $1
			 WHERE c.organization_id = $2
			   AND c.status <> 'archived'
			   AND EXISTS (
			     SELECT 1 FROM conversation_participants p
			      WHERE p.conversation_id = c.id AND p.user_id = $1 AND p.left_at IS NULL)
			   AND (
			     $3::boolean
			     OR c.project_id IS NULL
			     OR EXISTS (
			       SELECT 1 FROM project_participants pp
			        WHERE pp.project_id = c.project_id
			          AND pp.user_id = $1
			          AND pp.revoked_at IS NULL
			          AND pp.visibility = 'published')
			   )
			 ORDER BY c.last_message_at DESC NULLS LAST, c.id DESC
			 LIMIT $4`, actor.UserID, orgID, actor.Staff, limit)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var c Conversation
			if err := rows.Scan(&c.ID, &c.ProjectID, &c.ProjectName, &c.Kind, &c.Topic, &c.Status,
				&c.LastMessageAt, &c.LastMessageBody, &c.LastMessageBy, &c.LastMessageKind,
				&c.Unread, &c.ParticipantCount); err != nil {
				return err
			}
			out = append(out, c)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}

// GetConversation resolves one conversation with its unread count.
func (s *Service) GetConversation(ctx context.Context, actor platform.Actor, orgID, id uuid.UUID) (Conversation, error) {
	var out Conversation

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		c, err := authorize(ctx, tx, actor, orgID, id)
		if err != nil {
			return err
		}

		if err := tx.QueryRow(ctx, `
			SELECT
			  (SELECT count(*)::int FROM messages m
			    WHERE m.conversation_id = $1 AND m.status = 'published'
			      AND m.author_id IS DISTINCT FROM $2
			      AND m.created_at > COALESCE((
			        SELECT last_read_at FROM read_cursors
			         WHERE conversation_id = $1 AND user_id = $2), to_timestamp(0))),
			  (SELECT count(*)::int FROM conversation_participants p
			    WHERE p.conversation_id = $1 AND p.left_at IS NULL)
		`, id, actor.UserID).Scan(&c.Unread, &c.ParticipantCount); err != nil {
			return err
		}

		out = c
		return nil
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// ListMessages returns a page newest-first, with a cursor for the next page.
// Cursor pagination keeps the boundary stable when a new message arrives.
func (s *Service) ListMessages(ctx context.Context, actor platform.Actor, orgID, conversationID uuid.UUID, before string, limit int) ([]Message, string, error) {
	return s.SearchMessages(ctx, actor, orgID, conversationID, before, limit, "", false)
}

func (s *Service) SearchMessages(ctx context.Context, actor platform.Actor, orgID, conversationID uuid.UUID, before string, limit int, query string, savedOnly bool) ([]Message, string, error) {
	if len(query) > 256 {
		return nil, "", platform.BadRequest("invalid_query", "choose a shorter search")
	}
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	var (
		out  []Message
		next string
	)

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}

		cursorAt, cursorID, hasCursor, err := decodeCursor(before)
		if err != nil {
			return platform.BadRequest("invalid_cursor", "the cursor is not valid")
		}

		args := []any{conversationID, actor.UserID, strings.TrimSpace(query), savedOnly}
		clause := ""
		if hasCursor {
			args = append(args, cursorAt, cursorID)
			clause = "AND (m.created_at, m.id) < ($5, $6)"
		}
		args = append(args, limit+1)

		q := fmt.Sprintf(`
			SELECT m.id, m.conversation_id, m.author_id, m.author_kind, m.author_name,
			       m.body, m.format, m.reply_to_id, m.status, m.revision, m.created_at, m.edited_at,m.request_detail,
 sm.message_id IS NOT NULL,coalesce(m.author_id=$2,false)
 FROM messages m LEFT JOIN saved_messages sm ON sm.message_id=m.id AND sm.user_id=$2
 WHERE m.conversation_id=$1 AND m.status='published'
 AND ($3::text='' OR strpos(lower(m.body),lower($3))>0 OR strpos(lower(m.author_name),lower($3))>0)
 AND (NOT $4::boolean OR sm.message_id IS NOT NULL) %s
			 ORDER BY m.created_at DESC, m.id DESC
			 LIMIT $%d`, clause, len(args))

		rows, err := tx.Query(ctx, q, args...)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var m Message
			if err := rows.Scan(&m.ID, &m.ConversationID, &m.AuthorID, &m.AuthorKind, &m.AuthorName,
				&m.Body, &m.Format, &m.ReplyToID, &m.Status, &m.Revision, &m.CreatedAt, &m.EditedAt, &m.Request, &m.Saved, &m.Mine); err != nil {
				return err
			}
			out = append(out, m)
		}
		if err := rows.Err(); err != nil {
			return err
		}
		if err := loadAttachments(ctx, tx, out); err != nil {
			return err
		}

		// One extra row was fetched to decide whether another page exists.
		if len(out) > limit {
			out = out[:limit]
			last := out[len(out)-1]
			next = encodeCursor(last.CreatedAt, last.ID)
		}

		return nil
	})
	if err != nil {
		return nil, "", err
	}

	return out, next, nil
}

// ── Writes ────────────────────────────────────────────────────────────

// SendInput is one message submission.
type ThreadRequest struct {
	Outcome  string `json:"outcome"`
	Criteria string `json:"criteria"`
}

type SendInput struct {
	Request        *ThreadRequest
	OrganizationID uuid.UUID
	ConversationID uuid.UUID
	AuthorID       uuid.UUID
	AuthorKind     string
	AuthorName     string
	Body           string
	ReplyToID      *uuid.UUID
	OperationID    *uuid.UUID
	DocumentIDs    []uuid.UUID
	IP             string
}

// Send persists a message, its notification and its outbox event in a single
// transaction, then returns the committed row. Email is never awaited.
func (s *Service) Send(ctx context.Context, actor platform.Actor, in SendInput) (Message, error) {
	var out Message

	body := strings.TrimSpace(in.Body)
	if in.Request != nil {
		req := ThreadRequest{Outcome: strings.TrimSpace(in.Request.Outcome), Criteria: strings.TrimSpace(in.Request.Criteria)}
		if in.ReplyToID == nil || req.Outcome == "" || req.Criteria == "" || len([]rune(req.Outcome)) > 600 || len([]rune(req.Criteria)) > 1200 {
			return out, platform.BadRequest("invalid_request", "Choose a source message, outcome and acceptance criteria.")
		}
		in.Request = &req
		body = "Request: " + req.Outcome + "\nAcceptance criteria: " + req.Criteria
	}
	if body == "" && len(in.DocumentIDs) == 0 {
		return out, platform.BadRequest("invalid_body", "write a message first")
	}
	if body == "" {
		body = "Shared a file"
	}
	if len(body) > 10000 {
		return out, ErrBodyTooLong
	}

	if in.AuthorKind == "" {
		in.AuthorKind = "client"
	}

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		conv, err := authorize(ctx, tx, actor, in.OrganizationID, in.ConversationID)
		if err != nil {
			return err
		}
		if conv.Status == "closed" {
			return ErrClosed
		}

		if in.ReplyToID != nil {
			// A reply must point at a message in the same conversation, or it
			// becomes a window into a thread the author cannot see.
			var same bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM messages
				                WHERE id = $1 AND conversation_id = $2 AND status = 'published')`,
				*in.ReplyToID, in.ConversationID).Scan(&same); err != nil {
				return err
			}
			if !same {
				return platform.BadRequest("invalid_reply", "the message you are replying to is not in this conversation")
			}
		}

		var requestJSON any
		if in.Request != nil {
			encoded, err := json.Marshal(in.Request)
			if err != nil {
				return err
			}
			requestJSON = string(encoded)
		}
		var opID any
		if in.OperationID != nil {
			opID = in.OperationID.String()
		}

		row := tx.QueryRow(ctx, `
			INSERT INTO messages
				(conversation_id, organization_id, author_id, author_kind, author_name,
				 body, reply_to_id, operation_id,request_detail)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
 ON CONFLICT(author_id,operation_id) DO NOTHING
			RETURNING id, conversation_id, author_id, author_kind, author_name, body,
			          format, reply_to_id, status, revision, created_at, edited_at,request_detail`,
			in.ConversationID, in.OrganizationID, in.AuthorID, in.AuthorKind, in.AuthorName,
			body, in.ReplyToID, opID, requestJSON)

		if err := row.Scan(&out.ID, &out.ConversationID, &out.AuthorID, &out.AuthorKind, &out.AuthorName,
			&out.Body, &out.Format, &out.ReplyToID, &out.Status, &out.Revision, &out.CreatedAt, &out.EditedAt, &out.Request); err != nil {
			// Wait for the competing insert without aborting this transaction.
			// Recheck access before returning the original published message.
			if !errors.Is(err, pgx.ErrNoRows) || in.OperationID == nil {
				return err
			}
			if _, err := authorize(ctx, tx, actor, in.OrganizationID, in.ConversationID); err != nil {
				return err
			}
			err = tx.QueryRow(ctx, `
                SELECT id,conversation_id,author_id,author_kind,author_name,body,
                       format,reply_to_id,status,revision,created_at,edited_at,request_detail
                  FROM messages WHERE author_id=$1 AND operation_id=$2
                   AND organization_id=$3 AND conversation_id=$4 AND status='published'`,
				actor.UserID, in.OperationID, in.OrganizationID, in.ConversationID).
				Scan(&out.ID, &out.ConversationID, &out.AuthorID, &out.AuthorKind, &out.AuthorName,
					&out.Body, &out.Format, &out.ReplyToID, &out.Status, &out.Revision, &out.CreatedAt, &out.EditedAt, &out.Request)
			if errors.Is(err, pgx.ErrNoRows) {
				return platform.Conflict("operation_used", "choose a new operation")
			}
			if err != nil {
				return err
			}
			repeated := []Message{out}
			if err := loadAttachments(ctx, tx, repeated); err != nil {
				return err
			}
			out = repeated[0]
			return nil
		}

		if _, err := tx.Exec(ctx, `
			UPDATE conversations
			   SET last_message_at = GREATEST(coalesce(last_message_at, $2), $2),
			       updated_at = now()
			 WHERE id = $1`, in.ConversationID, out.CreatedAt); err != nil {
			return err
		}

		// Notify every other current participant. The notification row and
		// the outbox event are written here, in this transaction.
		if _, err := tx.Exec(ctx, `
			INSERT INTO notifications
				(organization_id, user_id, kind, title, body, href, resource_type, resource_id, event_type, suppressed_at)
			SELECT $1, p.user_id, 'message', $2, $3, $4, 'message', $5, 'message.created',
			       CASE WHEN public.bp_in_app_allowed(p.user_id, $1, 'message.created') THEN NULL ELSE now() END
			  FROM conversation_participants p
			 WHERE p.conversation_id = $6 AND p.left_at IS NULL AND p.user_id <> $7
			ON CONFLICT DO NOTHING`,
			in.OrganizationID,
			truncate(in.AuthorName+" sent a message", 200),
			truncate(body, 280),
			"/inbox/"+in.ConversationID.String(),
			out.ID,
			in.ConversationID,
			in.AuthorID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO outbox_events
				(organization_id, aggregate_type, aggregate_id, event_type, payload, idempotency_key)
			SELECT $1::uuid, 'message', $2::uuid, 'message.created',
			       jsonb_build_object(
			         'message_id', $2::uuid,
			         'conversation_id', $3::uuid,
			         'notification_id', n.id,
			         'recipient_id', n.user_id),
			       'message:' || $2::uuid::text || ':' || n.id::text
			     FROM notifications n
			    WHERE n.organization_id=$1 AND n.resource_id = $2::uuid AND n.kind = 'message'
			      AND n.user_id <> $4::uuid`,
			in.OrganizationID, out.ID, in.ConversationID, in.AuthorID); err != nil {
			return err
		}

		if err := audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.AuthorID,
			ActorKind:      auditKind(in.AuthorKind),
			Action:         "message.created",
			ResourceType:   "message",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"conversation_id": in.ConversationID.String()},
			IP:             in.IP,
		}); err != nil {
			return err
		}

		if err := attachDocuments(ctx, tx, actor, in, out.ID); err != nil {
			return err
		}
		attached := []Message{out}
		if err := loadAttachments(ctx, tx, attached); err != nil {
			return err
		}
		out.Attachments = attached[0].Attachments

		// Address each wakeup in the publishing transaction. No serialized
		// participant lookup on the replica LISTEN loop. Replay still rechecks
		// the current session, membership, thread and project.
		_, err = tx.Exec(ctx, `SELECT public.bp_emit_workspace_event(
      $1,'message.created',NULL,$2,'message',$3,'user',cp.user_id)
      FROM conversation_participants cp WHERE cp.conversation_id=$2 AND cp.left_at IS NULL`,
			in.OrganizationID, in.ConversationID, out.ID)
		return err
	})
	if err != nil {
		return out, err
	}

	out.Mine = true
	return out, nil
}

func (s *Service) MarkRead(ctx context.Context, actor platform.Actor, orgID, conversationID uuid.UUID) error {
	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO read_cursors (conversation_id, user_id, last_read_at, last_read_message_id)
			VALUES ($1, $2, now(), (
			  SELECT id FROM messages
			   WHERE conversation_id = $1 AND status = 'published'
			   ORDER BY created_at DESC LIMIT 1))
			ON CONFLICT (conversation_id, user_id)
			DO UPDATE SET last_read_at = now(), last_read_message_id = EXCLUDED.last_read_message_id,
			              updated_at = now()`,
			conversationID, actor.UserID)
		return err
	})
}

// Draft is the unsent text for one conversation.
type Draft struct {
	Body      string    `json:"body"`
	Revision  int       `json:"revision"`
	UpdatedAt time.Time `json:"updated_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

// PutDraft stores unsent text with an expected revision, so two tabs cannot
// silently overwrite each other.
func (s *Service) PutDraft(ctx context.Context, actor platform.Actor, orgID, conversationID uuid.UUID, body string, expectedRevision int) (Draft, error) {
	var out Draft

	if len(body) > 10000 {
		return out, ErrBodyTooLong
	}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}

		row := tx.QueryRow(ctx, `
 INSERT INTO message_drafts (conversation_id,user_id,body,revision,expires_at)
 SELECT $1,$2,$3,1,$4 WHERE $5::int=0 OR EXISTS(
 SELECT 1 FROM message_drafts WHERE conversation_id=$1 AND user_id=$2 AND revision=$5 AND expires_at>now())
 ON CONFLICT (conversation_id,user_id) DO UPDATE SET body=excluded.body,
 revision=message_drafts.revision+1,updated_at=now(),expires_at=excluded.expires_at
 WHERE (message_drafts.revision=$5 AND message_drafts.expires_at>now())
 OR (message_drafts.expires_at<=now() AND $5=0)
 RETURNING body,revision,updated_at,expires_at`, conversationID, actor.UserID, body, s.now().Add(7*24*time.Hour), expectedRevision)
		err := row.Scan(&out.Body, &out.Revision, &out.UpdatedAt, &out.ExpiresAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.Conflict("draft_conflict", "this draft changed in another tab")
		}
		return err
	})
	if err != nil {
		return out, err
	}

	return out, nil
}

// GetDraft returns the stored draft, if it has not expired.
func (s *Service) GetDraft(ctx context.Context, actor platform.Actor, orgID, conversationID uuid.UUID) (*Draft, error) {
	var out *Draft

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}

		var d Draft
		err := tx.QueryRow(ctx, `
			SELECT body, revision, updated_at, expires_at FROM message_drafts
			 WHERE conversation_id = $1 AND user_id = $2 AND expires_at > now()`,
			conversationID, actor.UserID).
			Scan(&d.Body, &d.Revision, &d.UpdatedAt, &d.ExpiresAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		out = &d
		return nil
	})
	if err != nil {
		return nil, err
	}

	return out, nil
}

// ToggleSave saves or unsaves a message for one user.
func (s *Service) ToggleSave(ctx context.Context, actor platform.Actor, orgID, messageID uuid.UUID) (bool, error) {
	saved := false

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var conversationID uuid.UUID
		if err := tx.QueryRow(ctx, `
			SELECT conversation_id FROM messages WHERE id = $1 AND status = 'published'`,
			messageID).Scan(&conversationID); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return platform.NotFound("message not found")
			}
			return err
		}

		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}

		tag, err := tx.Exec(ctx, `
			DELETE FROM saved_messages WHERE user_id = $1 AND message_id = $2`,
			actor.UserID, messageID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() > 0 {
			saved = false
			return nil
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO saved_messages (user_id, message_id) VALUES ($1, $2)
			ON CONFLICT DO NOTHING`, actor.UserID, messageID); err != nil {
			return err
		}
		saved = true
		return nil
	})
	if err != nil {
		return false, err
	}

	return saved, nil
}

// AddReaction records a reaction. Repeating the same kind is idempotent.
func (s *Service) AddReaction(ctx context.Context, actor platform.Actor, orgID, messageID uuid.UUID, kind string) error {
	switch kind {
	case "ack", "thanks", "eyes", "question":
	default:
		return platform.BadRequest("invalid_reaction", "unknown reaction")
	}

	return s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		var conversationID uuid.UUID
		if err := tx.QueryRow(ctx, `
			SELECT conversation_id FROM messages WHERE id = $1 AND status = 'published'`,
			messageID).Scan(&conversationID); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return platform.NotFound("message not found")
			}
			return err
		}
		if _, err := authorize(ctx, tx, actor, orgID, conversationID); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO message_reactions (message_id, user_id, kind) VALUES ($1, $2, $3)
			ON CONFLICT DO NOTHING`, messageID, actor.UserID, kind)
		return err
	})
}

// ── Helpers ───────────────────────────────────────────────────────────

func attachDocuments(ctx context.Context, tx pgx.Tx, actor platform.Actor, in SendInput, messageID uuid.UUID) error {
	if len(in.DocumentIDs) == 0 {
		return nil
	}
	if len(in.DocumentIDs) > 5 {
		return platform.BadRequest("too_many_files", "attach at most five files")
	}
	var projectID *uuid.UUID
	if err := tx.QueryRow(ctx, `SELECT project_id FROM conversations WHERE id = $1`, in.ConversationID).Scan(&projectID); err != nil {
		return err
	}
	for _, documentID := range in.DocumentIDs {
		var versionID uuid.UUID
		err := tx.QueryRow(ctx, `
			SELECT v.id
			  FROM documents d
			  JOIN document_versions v ON v.document_id = d.id
			 WHERE d.id = $1 AND d.organization_id = $2
			   AND ($3::uuid IS NULL OR d.project_id = $3)
			   AND ($4::boolean OR d.created_by = $5)
			 ORDER BY v.number DESC
			 LIMIT 1`, documentID, in.OrganizationID, projectID, actor.Staff, in.AuthorID).Scan(&versionID)
		if err != nil {
			if err == pgx.ErrNoRows {
				return platform.BadRequest("invalid_attachment", "that file cannot be attached to this conversation")
			}
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO message_attachments (organization_id, message_id, document_id, version_id)
			VALUES ($1, $2, $3, $4)`, in.OrganizationID, messageID, documentID, versionID); err != nil {
			return err
		}
	}
	return nil
}

func loadAttachments(ctx context.Context, tx pgx.Tx, messages []Message) error {
	if len(messages) == 0 {
		return nil
	}
	ids := make([]string, len(messages))
	index := map[uuid.UUID]int{}
	for i, message := range messages {
		ids[i] = message.ID.String()
		index[message.ID] = i
	}
	rows, err := tx.Query(ctx, `
		SELECT a.message_id, a.document_id, a.version_id, d.title, v.filename, v.scan_status
		  FROM message_attachments a
		  JOIN documents d ON d.id = a.document_id
		  JOIN document_versions v ON v.id = a.version_id
		 WHERE a.message_id = ANY($1::uuid[])`, ids)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var messageID uuid.UUID
		var item Attachment
		if err := rows.Scan(&messageID, &item.DocumentID, &item.VersionID, &item.Title, &item.Filename, &item.ScanStatus); err != nil {
			return err
		}
		i := index[messageID]
		messages[i].Attachments = append(messages[i].Attachments, item)
	}
	return rows.Err()
}

func encodeCursor(t time.Time, id uuid.UUID) string {
	raw := t.UTC().Format(time.RFC3339Nano) + "|" + id.String()
	return base64.RawURLEncoding.EncodeToString([]byte(raw))
}

func decodeCursor(raw string) (time.Time, uuid.UUID, bool, error) {
	if raw == "" {
		return time.Time{}, uuid.Nil, false, nil
	}
	decoded, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil {
		return time.Time{}, uuid.Nil, false, err
	}
	ts, idStr, ok := strings.Cut(string(decoded), "|")
	if !ok {
		return time.Time{}, uuid.Nil, false, errors.New("bad cursor")
	}
	t, err := time.Parse(time.RFC3339Nano, ts)
	if err != nil {
		return time.Time{}, uuid.Nil, false, err
	}
	id, err := uuid.Parse(idStr)
	if err != nil {
		return time.Time{}, uuid.Nil, false, err
	}
	return t, id, true, nil
}

func auditKind(kind string) string {
	if kind == "staff" {
		return "staff"
	}
	return "user"
}

func truncate(s string, n int) string {
	runes := []rune(s)
	if len(runes) <= n {
		return s
	}
	return string(runes[:n-1]) + "…"
}
