import { Dialog } from "./overlays";
import { Field, Textarea } from "./primitives";
import { useState, useLayoutEffect, useEffect, useRef } from "react";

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
  role?: string;
  saved?: boolean;
  replyTo?: string | null;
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
  controls,
  onPropose,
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
  onPropose?: (message: StreamMessage) => void;
  controls: ReturnType<typeof import("./useThread").useThread>["controls"];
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
  const [request,setRequest]=useState<{source:StreamMessage;operation:string}>();
  const [sending,setSending]=useState(false);
  const [failure,setFailure]=useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const bottom = useRef(true);
  const anchor = useRef<{height:number;top:number} | null>(null);
  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!node || loading) return;
    if (anchor.current) {
      node.scrollTop = anchor.current.top + node.scrollHeight - anchor.current.height;
      anchor.current = null;
    } else if (bottom.current) node.scrollTop = node.scrollHeight;
  }, [scrollKey, items.length, loading]);

  return (
    <>
    {request && <Dialog open title="Create request" onDismiss={()=>{if(!sending)setRequest(undefined)}}>
      <form className="stack" onSubmit={async event=>{
        event.preventDefault();
        if(sending)return;
        const values=new FormData(event.currentTarget);
        setSending(true);setFailure("");
        try{
          await controls.request(request.source.id,request.operation,String(values.get("outcome")),String(values.get("criteria")));
          setRequest(undefined);
        }catch(err){setFailure(err instanceof Error?err.message:"Could not send the request. Try again.")}
        finally{setSending(false)}
      }}>
        <p className="muted">This request stays in the conversation and links to the original message.</p>
        <blockquote className="thread-quote" style={{overflowWrap:"anywhere"}}>{request.source.body.slice(0,200)}</blockquote>
        <Field label="Requested outcome"><Textarea name="outcome" required maxLength={600} rows={2}/></Field>
        <Field label="Acceptance criteria"><Textarea name="criteria" required maxLength={1200} rows={3}/></Field>
        {failure && <p role="alert">{failure}</p>}
        <Button type="submit" loading={sending}>Send request</Button>
      </form>
    </Dialog>}
    <div className="thread-search" ref={controls.pane}>
      <input type="search" aria-label="Find in conversation" placeholder="Find in conversation"
        value={controls.query} maxLength={64} onChange={e=>controls.setQuery(e.target.value)} />
      <Button variant="ghost" size="sm" aria-pressed={controls.saved} onClick={()=>controls.setSaved(!controls.saved)}>
        {controls.saved ? "Show all" : "Saved"}
      </Button>
    </div>
    <div className="pane__body" ref={scrollRef} onScroll={e=>{const el=e.currentTarget;bottom.current=el.scrollHeight-el.clientHeight-el.scrollTop<48}} tabIndex={0} aria-label="Messages">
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
        <EmptyState icon={<Icon name="inbox" size={18} />} title={controls.query || controls.saved ? "No matching messages" : emptyTitle} body={controls.query || controls.saved ? "Try another search or show all messages." : emptyBody} />
      ) : (
        <div className="stream">
          {controls.more && <Button size="sm" variant="ghost" onClick={()=>{
            const node = scrollRef.current;
            if(node) anchor.current = {height:node.scrollHeight,top:node.scrollTop};
            void controls.more?.();
          }}>Earlier messages</Button>}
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
                        <span className="msg__role">{message.mine ? selfLabel : message.role ?? otherLabel}</span>
                        <span className="msg__time" title={absoluteTime(message.createdAt)}>
                          {clockTime(message.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className="msg__bubble">
                      {message.replyTo && <blockquote className="thread-quote">
                        {items.find(item=>item.id===message.replyTo)?.body.slice(0,180) ?? "Reply to an earlier message"}
                      </blockquote>}
                      <p className="msg__body">{message.body}</p>
                      {message.attachments?.length ? (
                        <ul className="msg__files">
                          {message.attachments.map((file) => (
                            <li key={file.href}>
                              {file.status === "clean" ? <a href={file.href}>{file.name}</a> : file.name}
                              {file.status && file.status !== "clean" ? (
                                <span className="msg__status"> · {file.status === "pending" ? "Scanning" : "Unavailable"}</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    {!message.id.startsWith("local-") && <div className="thread-actions">
                      <button type="button" onClick={()=>controls.setReply(message)}>Reply</button>
                      <button type="button" onClick={()=>{setFailure("");setRequest({source:message,operation:crypto.randomUUID()})}}>Create request</button>
                      {onPropose && <button type="button" onClick={()=>onPropose(message)}>Propose decision</button>}
                      <button type="button" aria-pressed={message.saved} onClick={()=>void controls.toggle(message)}>{message.saved ? "Unsave" : "Save"}</button>
                    </div>}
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
    {controls.reply && <div className="thread-search">
      <span role="status">Replying to {controls.reply.author} · {controls.reply.body.slice(0,100)}</span>
      <Button size="sm" variant="ghost" onClick={()=>controls.setReply(undefined)}>Cancel reply</Button>
    </div>}
    </>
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
        {hint && onAttach && <span className="composer__hint" role="status">{hint}</span>}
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
