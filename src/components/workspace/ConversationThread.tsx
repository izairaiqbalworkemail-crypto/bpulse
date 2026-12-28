import { formatDay, formatTime } from "@/lib/workspace/format";
import type { ConversationMessage } from "@/lib/workspace/conversation";
import { MessageTools } from "./MessageTools";
import { messagePreview } from "@/lib/workspace/message-preview";
import s from "./Mailbox.module.css";

export function ConversationThread({
  messages,
  unreadIds,
  staff = false,
  clientName,
}: {
  messages: ConversationMessage[];
  unreadIds: Set<string>;
  staff?: boolean;
  clientName?: string | null;
}) {
  const parents = new Map(messages.map((m) => [m.id, m]));
  if (!messages.length)
    return (
      <p className={s.noResults}>
        {staff
          ? "Send a reply to start this conversation."
          : "Send a message to start the conversation."}
      </p>
    );
  return (
    <ol className={s.thread}>
      {messages.map((message, index) => {
        const parent = message.replyTo && parents.get(message.replyTo);
        const previous = messages[index - 1];
        const date = formatDay(message.createdAt);
        const showDate = !previous || formatDay(previous.createdAt) !== date;
        const studio = message.senderType === "studio";
        const unread = unreadIds.has(message.id);
        const grouped =
          !showDate &&
          previous.senderType === message.senderType &&
          previous.author === message.author &&
          unread === unreadIds.has(previous.id) &&
          new Date(message.createdAt).valueOf() -
            new Date(previous.createdAt).valueOf() <
            300000;
        const sender = studio
          ? staff
            ? "Studio · " + message.author
            : "The studio"
          : staff
            ? clientName || "Client"
            : "You";
        return (
          <li key={message.id}>
            {showDate && <p className={s.day}>{date}</p>}
            <article
              id={"msg-" + message.id}
              data-unread={unread ? message.id : undefined}
              data-grouped={grouped}
              className={s.bubble}
            >
              {!grouped && (
                <span
                  className={s.avatar}
                  data-studio={studio}
                  aria-hidden="true"
                >
                  {studio
                    ? "bp"
                    : (clientName || sender).slice(0, 1).toUpperCase()}
                </span>
              )}
              <header>
                {!grouped && <strong>{sender}</strong>}
                <time dateTime={message.createdAt}>
                  {formatTime(message.createdAt)} UTC
                </time>
                {unread && <span className={s.count}>New</span>}
              </header>
              {message.subject && <strong>{message.subject}</strong>}
              {parent && (
                <a className={s.quote} href={"#msg-" + parent.id}>
                  In reply to {messagePreview(parent.body)}
                </a>
              )}
              <p>{message.body}</p>
              {staff ? (
                message.acknowledged && <small>Client acknowledged</small>
              ) : (
                <MessageTools
                  id={message.id}
                  studio={studio}
                  saved={!!message.saved}
                  acknowledged={!!message.acknowledged}
                />
              )}
            </article>
          </li>
        );
      })}
      <li id="conversation-end" aria-hidden="true" />
    </ol>
  );
}
