// Package notifications moves outbox events into jobs and sends the email
// that results. Delivery is recorded as its own fact so a provider
// acceptance is never confused with a delivery.
package notifications

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// MessageNotification is the outbox payload for a new message.
type MessageNotification struct {
	OrganizationID uuid.UUID `json:"organization_id"`
	MessageID      uuid.UUID `json:"message_id"`
	ConversationID uuid.UUID `json:"conversation_id"`
	AuthorName     string    `json:"author_name"`
	Excerpt        string    `json:"excerpt"`
	NotificationID uuid.UUID `json:"notification_id"`
	RecipientID    uuid.UUID `json:"recipient_id"`
	RecipientEmail string    `json:"recipient_email"`
}

// Relay promotes pending outbox rows into jobs. An advisory lock means two
// relays can run concurrently without creating duplicate jobs.
type Relay struct {
	db *platform.DB
}

func NewRelay(db *platform.DB) *Relay { return &Relay{db: db} }

// Run promotes one batch and reports how many events it moved.
//
// The work happens in a SECURITY DEFINER function because the outbox is
// append-only for the application role: relaying sets relayed_at, and a
// broad UPDATE grant would let any query silence the queue.
func (r *Relay) Run(ctx context.Context, limit int) (int, error) {
	if limit <= 0 || limit > 500 {
		limit = 200
	}

	var moved int

	err := r.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT public.bp_relay_outbox($1)`, limit).Scan(&moved)
	})
	if err != nil {
		return 0, err
	}

	return moved, nil
}

// Pending reports the unrelayed outbox depth.
func (r *Relay) Pending(ctx context.Context) (int, error) {
	var n int
	err := r.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT count(*)::int FROM outbox_events WHERE relayed_at IS NULL`).Scan(&n)
	})
	return n, err
}

// Emailer sends message notifications and records the outcome.
type Emailer struct {
	db     *platform.DB
	mailer platform.Mailer
	cfg    platform.Config
	now    func() time.Time
}

func NewEmailer(db *platform.DB, mailer platform.Mailer, cfg platform.Config) *Emailer {
	return &Emailer{db: db, mailer: mailer, cfg: cfg, now: time.Now}
}

// HandleMessageNotification is the job handler for one notification.
//
// The payload carries identifiers only. The recipient address and the message
// body are resolved here, under staff context, so personal data is never
// copied into the outbox and the handler never emails a message the recipient
// can no longer open.
func (e *Emailer) HandleMessageNotification(ctx context.Context, payload []byte) error {
	var in MessageNotification
	if err := json.Unmarshal(payload, &in); err != nil {
		return fmt.Errorf("decode payload: %w", err)
	}
	if in.RecipientID == uuid.Nil || in.NotificationID == uuid.Nil {
		return errors.New("notification payload is incomplete")
	}

	var (
		recipientEmail string
		topic          string
		projectName    string
		messageBody    string
		staffName      string
	)

	err := e.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		// The identity must still be verified: a revoked or unverified
		// address is not emailed.
		if err := tx.QueryRow(ctx, `
			SELECT i.email_normalized
			  FROM identities i
			 WHERE i.user_id = $1 AND i.verified_at IS NOT NULL
			 ORDER BY i.created_at
			 LIMIT 1`, in.RecipientID).Scan(&recipientEmail); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return errSuppressed
			}
			return err
		}

		if err := tx.QueryRow(ctx, `
			SELECT coalesce(c.topic, ''),
			       coalesce(p.name, ''),
			       m.body,m.author_name,CASE WHEN m.author_kind='staff' AND EXISTS (
 SELECT FROM studio_grants g WHERE g.user_id=m.author_id AND g.organization_id=m.organization_id AND g.revoked_at IS NULL)
 THEN m.author_name ELSE '' END
 FROM messages m
			  JOIN conversations c ON c.id = m.conversation_id
			  LEFT JOIN projects p ON p.id = c.project_id
			 WHERE m.id = $1 AND m.conversation_id = $2 AND m.status = 'published'`,
			in.MessageID, in.ConversationID).Scan(&topic, &projectName, &messageBody, &in.AuthorName, &staffName); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				// The message was withdrawn. Suppress rather than email a link
				// to something the recipient cannot open.
				return errSuppressed
			}
			return err
		}

		// The recipient must still be a participant. Revocation between send
		// and delivery is honoured here.
		var stillParticipant bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS (
			  SELECT FROM conversation_participants cp JOIN conversations c ON c.id=cp.conversation_id
               JOIN users u ON u.id=cp.user_id
               WHERE c.id=$1 AND cp.user_id=$2 AND cp.left_at IS NULL AND c.organization_id=$3 AND u.status='active'
                 AND (public.bp_project_reader($3,c.project_id,$2) OR EXISTS(
                     SELECT FROM studio_grants g WHERE g.organization_id=$3 AND g.user_id=$2 AND g.revoked_at IS NULL)))`,
			in.ConversationID, in.RecipientID, in.OrganizationID).Scan(&stillParticipant); err != nil {
			return err
		}
		if !stillParticipant {
			return errSuppressed
		}

		emailOK := true
		if err := tx.QueryRow(ctx, `
			SELECT email FROM notification_preferences
			 WHERE user_id = $1 AND organization_id = $2 AND event_type = 'message.created'`,
			in.RecipientID, in.OrganizationID).Scan(&emailOK); err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		if !emailOK {
			return errSuppressed
		}

		return nil
	})
	if errors.Is(err, errSuppressed) {
		return e.recordSuppressed(ctx, in)
	}
	if err != nil {
		return err
	}

	in.RecipientEmail = recipientEmail

	excerpt := messageBody
	if runes := []rune(messageBody); len(runes) > 280 {
		excerpt = string(runes[:279]) + "…"
	}

	contextLine := projectName
	if topic != "" {
		if contextLine != "" {
			contextLine += " · " + topic
		} else {
			contextLine = topic
		}
	}

	subject := fmt.Sprintf("%s sent you a message", in.AuthorName)
	if projectName != "" {
		subject = fmt.Sprintf("[%s] %s sent you a message", projectName, in.AuthorName)
	}

	link := fmt.Sprintf("%s/inbox/%s", e.cfg.BaseURL, in.ConversationID)

	providerID, sendErr := e.mailer.Send(ctx, platform.Mail{
		IdempotencyKey: "notification/" + in.NotificationID.String(),
		To:             in.RecipientEmail, StaffName: staffName,
		Subject:  strings.Join(strings.Fields(subject), " "),
		Template: "message_notification",
		Tags: map[string]string{
			"notification": in.NotificationID.String(),
			"conversation": in.ConversationID.String(),
		},
		Text: fmt.Sprintf(`%s

%s sent you a message%s.

%s

Open the conversation:
%s

Breakthrough Pulse`,
			contextLine, in.AuthorName, contextSuffix(topic), excerpt, link),
		HTML: fmt.Sprintf(`<p><strong>%s</strong></p>
<p>%s sent you a message%s.</p>
<blockquote>%s</blockquote>
<p><a href="%s">Open the conversation</a></p>
<p>Breakthrough Pulse</p>`,
			html.EscapeString(contextLine), html.EscapeString(in.AuthorName), html.EscapeString(contextSuffix(topic)), html.EscapeString(excerpt), html.EscapeString(link)),
	})

	if sendErr != nil {
		// Record the failure, then return it so the job retries. The message
		// itself is already committed and stays visible in the portal.
		_ = e.recordDelivery(ctx, in, "", "failed", sendErr.Error())
		return fmt.Errorf("send notification email: %w", sendErr)
	}

	return e.recordDelivery(ctx, in, providerID, "accepted", "")
}

var errSuppressed = errors.New("notification suppressed")

func contextSuffix(topic string) string {
	if topic == "" {
		return ""
	}
	return " about " + topic
}

// recordDelivery upserts the delivery row. The unique index on
// notification_id makes a retried job update the same row instead of
// creating a second delivery record.
func (e *Emailer) recordDelivery(ctx context.Context, in MessageNotification, providerID, status, lastError string) error {
	return e.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		if err := lockReceipt(ctx, tx, providerID); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO email_deliveries
				(organization_id, notification_id, message_id, template, recipient, subject,
				 provider_message_id, status, attempts, last_error, sent_at)
			VALUES ($1, $2, $3, 'message_notification', $4, $5, NULLIF($6, ''), $7, 1,
			        NULLIF($8, ''), CASE WHEN $7 IN ('accepted','delivered') THEN now() ELSE NULL END)
			ON CONFLICT (notification_id) WHERE notification_id IS NOT NULL
			DO UPDATE SET status = EXCLUDED.status,
			              provider_message_id = COALESCE(EXCLUDED.provider_message_id, email_deliveries.provider_message_id),
			              attempts = email_deliveries.attempts + 1,
			              last_error = EXCLUDED.last_error,
			              sent_at = COALESCE(EXCLUDED.sent_at, email_deliveries.sent_at),
			              updated_at = now()
       WHERE email_deliveries.status IN ('queued','failed') AND email_deliveries.provider_message_id IS NULL`,
			in.OrganizationID, in.NotificationID, in.MessageID, in.RecipientEmail,
			"message notification", providerID, status, lastError)
		if err != nil || providerID == "" {
			return err
		}
		return replayReceipts(ctx, tx, providerID)
	})
}

func (e *Emailer) recordSuppressed(ctx context.Context, in MessageNotification) error {
	return e.recordDelivery(ctx, in, "", "suppressed", "message no longer visible")
}

// RecordResendEvent commits the receipt and its effect together. The caller
// verifies the signature. Store only the provider reference, never the mail body.
func (e *Emailer) RecordResendEvent(ctx context.Context, key, kind, providerID, status string) error {
	return e.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		if err := lockReceipt(ctx, tx, providerID); err != nil {
			return err
		}
		tag, err := tx.Exec(ctx, `INSERT INTO inbound_events
    (provider,event_key,event_type,payload,status,processed_at)
    VALUES ('resend',$1,$2,jsonb_build_object('email_id',$3::text,'delivery_status',$4::text),'processed',now())
    ON CONFLICT (provider,event_key) DO NOTHING`, key, kind, providerID, status)
		if err != nil || tag.RowsAffected() == 0 || providerID == "" || status == "" {
			return err
		}
		return applyReceipt(ctx, tx, providerID, status)
	})
}

func lockReceipt(ctx context.Context, tx pgx.Tx, id string) error {
	if id == "" {
		return nil
	}
	_, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtextextended($1,321))`, id)
	return err
}

func replayReceipts(ctx context.Context, tx pgx.Tx, id string) error {
	rows, err := tx.Query(ctx, `SELECT payload->>'delivery_status' FROM inbound_events
   WHERE provider='resend' AND payload->>'email_id'=$1 AND payload->>'delivery_status'<>''
   ORDER BY received_at,id`, id)
	if err != nil {
		return err
	}
	statuses, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return err
	}
	for _, status := range statuses {
		if err := applyReceipt(ctx, tx, id, status); err != nil {
			return err
		}
	}
	return nil
}

func applyReceipt(ctx context.Context, tx pgx.Tx, providerID, status string) error {
	// A late acceptance cannot erase a delivery or failure. Complaints
	// can still arrive after delivery.
	_, err := tx.Exec(ctx, `UPDATE email_deliveries
    SET status=$2,
        final_at=CASE WHEN $2 IN ('delivered','bounced','complained','failed','suppressed')
                      THEN now() ELSE final_at END,
        updated_at=now()
    WHERE provider='resend' AND provider_message_id=$1 AND status<>$2
      AND (status IN ('queued','accepted')
        OR (status='delayed' AND $2<>'accepted')
        OR (status='delivered' AND $2='complained'))`, providerID, status)
	return err
}

// Delivery is one row of the delivery ledger.
type Delivery struct {
	ID        uuid.UUID  `json:"id"`
	Recipient string     `json:"recipient"`
	Template  string     `json:"template"`
	Status    string     `json:"status"`
	Attempts  int        `json:"attempts"`
	LastError string     `json:"last_error"`
	SentAt    *time.Time `json:"sent_at"`
	CreatedAt time.Time  `json:"created_at"`
}

// ListDeliveries returns the delivery ledger, newest first.
func (e *Emailer) ListDeliveries(ctx context.Context, orgID uuid.UUID, limit int) ([]Delivery, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	var out []Delivery

	err := e.db.Tenant(ctx, orgID, platform.Actor{Staff: true}, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, recipient, template, status, attempts,
			       coalesce(last_error, ''), sent_at, created_at
			  FROM email_deliveries
			 WHERE organization_id = $1
			 ORDER BY created_at DESC
			 LIMIT $2`, orgID, limit)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var d Delivery
			if err := rows.Scan(&d.ID, &d.Recipient, &d.Template, &d.Status, &d.Attempts,
				&d.LastError, &d.SentAt, &d.CreatedAt); err != nil {
				return err
			}
			out = append(out, d)
		}
		return rows.Err()
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}
