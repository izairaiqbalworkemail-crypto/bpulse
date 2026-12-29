import { useEffect, useRef } from "react";

import { Icon } from "./icons";
import { Avatar, Button, EmptyState, Skeleton, absoluteTime, clockTime, cx, dayLabel, isSameDay } from "./primitives";

/**
 * The conversation surface, shared by the customer workspace and the staff
 * studio. It renders what it is given: grouping, day separators and delivery
 * state are presentation, not policy.
 */

export type StreamMessage = {
  id: string;
  author: string;
  /** True when the message belongs to the person reading it. */
  mine: boolean;
  body: string;
  createdAt: string;
  status?: "sent" | "pending" | "failed" | "withdrawn";
  onRetry?: () => void;
  attachments?: { name: string; href: string; status?: string }[];
};

function isContinuation(previous: StreamMessage | undefined, current: StreamMessage): boolean {
  if (!previous) return false;
  if (previous.author !== current.author) return false;
  if (!isSameDay(previous.createdAt, current.createdAt)) return false;
  const gap = Math.abs(new Date(current.createdAt).getTime() - new Date(previous.createdAt).getTime());
  return gap < 5 * 60 * 1000;
}

export function MessageStream({
  items,
  loading,
  error,
  onRetryLoad,
  emptyTitle = "No messages yet",
  emptyBody,
  scrollKey,
  selfLabel = "You",
  otherLabel = "Studio",
}: {
  items: StreamMessage[];
  loading?: boolean;
  error?: string;
  onRetryLoad?: () => void;
  emptyTitle?: string;
  emptyBody?: string;
  /** Change this to force a scroll to the newest message. */
  scrollKey?: unknown;
  selfLabel?: string;
  otherLabel?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [scrollKey, items.length, loading]);

  return (
    <div className="pane__body" ref={scrollRef} tabIndex={0} aria-label="Messages">
      {loading ? (
        <div className="stack stack--sm">
          <Skeleton lines={2} />
          <Skeleton lines={3} />
          <Skeleton lines={2} />
        </div>
      ) : error && items.length === 0 ? (
        <EmptyState
          icon={<Icon name="alert" size={18} />}
          title="Could not load this conversation"
          body={error}
          action={
            onRetryLoad ? (
              <Button variant="secondary" size="sm" onClick={onRetryLoad}>
                Try again
              </Button>
            ) : null
          }
        />
      ) : items.length === 0 ? (
        <EmptyState icon={<Icon name="inbox" size={18} />} title={emptyTitle} body={emptyBody} />
      ) : (
        <div className="stream">
          {items.map((message, index) => {
            const previous = items[index - 1];
            const newDay = !previous || !isSameDay(previous.createdAt, message.createdAt);
            const grouped = isContinuation(previous, message);

            return (
              <div key={message.id} className="msg-wrap">
                {newDay ? <p className="day-rule">{dayLabel(message.createdAt)}</p> : null}
                <article
                  className={cx(
                    "msg",
                    message.mine && "msg--mine",
                    grouped && "msg--continued",
                    message.status === "failed" && "msg--failed",
                    message.status === "pending" && "msg--pending",
                  )}
                >
                  {grouped ? (
                    <span />
                  ) : (
                    <span className="msg__avatar">
                      <Avatar name={message.author} size="sm" />
                    </span>
                  )}
                  <div className="msg__main">
                    {grouped ? null : (
                      <div className="msg__meta">
                        <span className="msg__author">{message.author}</span>
                        <span className="msg__role">{message.mine ? selfLabel : otherLabel}</span>
                        <span className="msg__time" title={absoluteTime(message.createdAt)}>
                          {clockTime(message.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className="msg__bubble">
                      <p className="msg__body">{message.body}</p>
                      {message.attachments?.length ? (
                        <ul className="msg__files">
                          {message.attachments.map((file) => (
                            <li key={file.href}>
                              <a href={file.href}>{file.name}</a>
                              {file.status && file.status !== "clean" ? (
                                <span className="msg__status"> · {file.status === "pending" ? "Scanning" : "Unavailable"}</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    {message.status === "withdrawn" ? (
                      <span className="msg__status">Withdrawn by its author</span>
                    ) : null}
                    {message.status === "pending" ? <span className="msg__status">Sending…</span> : null}
                    {message.status === "failed" ? (
                      <span className="msg__status">
                        Not sent
                        {message.onRetry ? (
                          <>
                            {" · "}
                            <button type="button" className="btn btn--link" onClick={message.onRetry}>
                              Retry
                            </button>
                          </>
                        ) : null}
                      </span>
                    ) : null}
                    {message.status === "sent" && message.mine ? (
                      <span className="msg__status">Sent</span>
                    ) : null}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Composer({
  value,
  onChange,
  onSend,
  sending,
  placeholder,
  hint,
  disabled,
  error,
  onDismissError,
  onAttach,
  attachLabel,
  canSend,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  sending?: boolean;
  placeholder: string;
  hint?: React.ReactNode;
  disabled?: boolean;
  error?: string;
  onDismissError?: () => void;
  onAttach?: () => void;
  attachLabel?: string;
  canSend?: boolean;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const grow = (element: HTMLTextAreaElement) => {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  };

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      {error ? (
        <p className="notice notice--warn composer__error">
          {error}{" "}
          {onDismissError ? (
            <button type="button" className="btn btn--link" onClick={onDismissError}>
              Dismiss
            </button>
          ) : null}
        </p>
      ) : null}
      <div className="composer__box">
        <textarea
          ref={inputRef}
          className="composer__input"
          value={value}
          placeholder={placeholder}
          aria-label="Message"
          maxLength={10000}
          rows={1}
          disabled={disabled}
          onChange={(event) => {
            onChange(event.target.value);
            grow(event.target);
          }}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              event.preventDefault();
              onSend();
            }
          }}
        />
        <div className="composer__bar">
          {onAttach ? (
            <button type="button" className="btn btn--link composer__attach" onClick={onAttach} disabled={disabled || sending}>
              {attachLabel || "Attach a file"}
            </button>
          ) : (
            <span className="composer__hint">
              {hint ?? (
                <>
                  <kbd>⌘</kbd> <kbd>↵</kbd> to send
                </>
              )}
            </span>
          )}
          <Button
            type="submit"
            size="sm"
            loading={sending}
            disabled={disabled || sending || !(canSend ?? Boolean(value.trim()))}
          >
            Send
          </Button>
        </div>
      </div>
    </form>
  );
}

export function ThreadRow({
  title,
  subtitle,
  preview,
  who,
  time,
  unread,
  current,
  onOpen,
}: {
  title: string;
  /** Kept for callers that need it; not rendered as its own line. */
  subtitle?: string;
  preview: string;
  who: string;
  time: string;
  unread: boolean;
  current: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={cx("thread", unread && "thread__unread")}
      aria-current={current ? "true" : undefined}
      onClick={onOpen}
    >
      <Avatar name={who} size="sm" />
      <span className="thread__main">
        <span className="thread__top">
          <span className="thread__title">{title}</span>
          <span className="thread__time">{time}</span>
        </span>
        <span className="thread__preview">{preview}</span>
      </span>
      <span className={cx("thread__dot", !unread && "thread__dot--read")} aria-hidden="true" />
    </button>
  );
}

/** Groups server messages and local ones into one chronological stream. */
export function mergeStream(
  server: Array<{ id: string; author: string; mine: boolean; body: string; createdAt: string; status?: StreamMessage["status"] }>,
  local: Array<{ id: string; author: string; mine: boolean; body: string; createdAt: string; status?: StreamMessage["status"]; onRetry?: () => void }>,
): StreamMessage[] {
  const all: StreamMessage[] = [...server, ...local];
  return all.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}
