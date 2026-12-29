package notifications

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
)

// EventNotification is the generic outbox payload: identifiers only. The
// title, body and recipient address are resolved at send time, so a revoked
// recipient is suppressed and no personal data sits in the queue.
type EventNotification struct {
	OrganizationID uuid.UUID `json:"organization_id"`
	EventType      string    `json:"event_type"`
	NotificationID uuid.UUID `json:"notification_id"`
	RecipientID    uuid.UUID `json:"recipient_id"`
}

// HandleEventNotification emails one in-app notification to its recipient.
// It serves every event type the relay routes to email.event_notification.
func (e *Emailer) HandleEventNotification(ctx context.Context, payload []byte) error {
	var in EventNotification
	if err := json.Unmarshal(payload, &in); err != nil {
		return fmt.Errorf("decode event payload: %w", err)
	}
	if in.NotificationID == uuid.Nil || in.RecipientID == uuid.Nil {
		return errors.New("event payload is incomplete")
	}

	var (
		recipientEmail string
		title, body    string
		href           string
	)

	err := e.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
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

		// The notification row is the source of truth. If it is gone or the
		// recipient's membership was revoked, nothing is sent.
		if err := tx.QueryRow(ctx, `
			SELECT n.title, coalesce(n.body, ''), coalesce(n.href, '')
			  FROM notifications n
			  JOIN users u ON u.id=n.user_id AND u.status='active'
             WHERE n.id=$1 AND n.user_id=$2 AND n.organization_id=$3
               AND coalesce(n.event_type,$4)=$4 AND n.project_id IS NOT NULL
               AND (public.bp_project_reader($3,n.project_id,$2) OR EXISTS(
                   SELECT FROM studio_grants g WHERE g.organization_id=$3 AND g.user_id=$2 AND g.revoked_at IS NULL))
               AND (n.resource_type <> 'document' OR EXISTS(
                   SELECT FROM documents d WHERE d.id=n.resource_id AND d.status='published'))`,
			in.NotificationID, in.RecipientID, in.OrganizationID, in.EventType).Scan(&title, &body, &href); err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return errSuppressed
			}
			return err
		}
		emailOK := in.EventType != "reminder.optional"
		if err := tx.QueryRow(ctx, `
			SELECT email FROM notification_preferences
			 WHERE user_id = $1 AND organization_id = $2 AND event_type = $3`,
			in.RecipientID, in.OrganizationID, in.EventType).Scan(&emailOK); err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		if !emailOK {
			return errSuppressed
		}
		return nil
	})
	if errors.Is(err, errSuppressed) {
		return e.recordEventDelivery(ctx, in, "", "", "suppressed", "recipient, notice or preference no longer valid")
	}
	if err != nil {
		return err
	}

	link := e.cfg.BaseURL + href
	providerID, sendErr := e.mailer.Send(ctx, platform.Mail{
		IdempotencyKey: "notification/" + in.NotificationID.String(),
		To:             recipientEmail,
		Subject:        strings.Join(strings.Fields(title), " "),
		Template:       "event_notification",
		Tags: map[string]string{
			"notification": in.NotificationID.String(),
			"event":        strings.ReplaceAll(in.EventType, ".", "_"),
		},
		Text: fmt.Sprintf(`%s

%s

Open your workspace:
%s

Breakthrough Pulse`, title, body, link),
		HTML: fmt.Sprintf(`<p><strong>%s</strong></p>
<p>%s</p>
<p><a href="%s">Open your workspace</a></p>
<p>Breakthrough Pulse</p>`, html.EscapeString(title), html.EscapeString(body), html.EscapeString(link)),
	})

	if sendErr != nil {
		_ = e.recordEventDelivery(ctx, in, recipientEmail, "", "failed", sendErr.Error())
		return fmt.Errorf("send event email: %w", sendErr)
	}
	return e.recordEventDelivery(ctx, in, recipientEmail, providerID, "accepted", "")
}

func (e *Emailer) recordEventDelivery(ctx context.Context, in EventNotification, recipient, providerID, status, lastError string) error {
	return e.db.StaffSystem(ctx, func(ctx context.Context, tx pgx.Tx) error {
		if err := lockReceipt(ctx, tx, providerID); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO email_deliveries
				(organization_id, notification_id, template, recipient, subject,
				 provider_message_id, status, attempts, last_error, sent_at)
			VALUES ($1, $2, 'event_notification', $3, $4, NULLIF($5, ''), $6, 1,
			        NULLIF($7, ''), CASE WHEN $6 IN ('accepted','delivered') THEN now() ELSE NULL END)
			ON CONFLICT (notification_id) WHERE notification_id IS NOT NULL
			DO UPDATE SET status = EXCLUDED.status,
			              provider_message_id = COALESCE(EXCLUDED.provider_message_id, email_deliveries.provider_message_id),
			              attempts = email_deliveries.attempts + 1,
			              last_error = EXCLUDED.last_error,
			              sent_at = COALESCE(EXCLUDED.sent_at, email_deliveries.sent_at),
			              updated_at = now()
       WHERE email_deliveries.status IN ('queued','failed') AND email_deliveries.provider_message_id IS NULL`,
			in.OrganizationID, in.NotificationID, recipient,
			in.EventType+" notification", providerID, status, lastError)
		if err != nil || providerID == "" {
			return err
		}
		return replayReceipts(ctx, tx, providerID)
	})
}
