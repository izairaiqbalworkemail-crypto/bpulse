import Link from "next/link";
import { Icon } from "@/components/workspace/Icon";
import { formatDay, formatDateTime } from "@/lib/workspace/format";
import { messagePreview } from "@/lib/workspace/message-preview";
import type { RequestView } from "@/lib/workspace/projection";
import s from "./RequestHome.module.css";

type Message = {
  id: string;
  sender: string;
  body: string;
  unread: number;
  at: Date;
};

export function RequestHome({
  greeting,
  views,
  message,
  hasProjects,
}: {
  greeting: string;
  views: RequestView[];
  message?: Message;
  hasProjects: boolean;
}) {
  const focus =
    views.find((v) => v.status === "awaiting_client") ??
    views.find((v) => v.id === message?.id) ??
    views[0];
  const path = (id: string) => "/workspace/requests/" + id;
  return (
    <div className={s.home}>
      <section className={s.hero}>
        <div>
          <h1>{greeting}</h1>
          <p>
            {focus
              ? [
                  focus.title + " · " + focus.line.label,
                  focus.line.next,
                  focus.representativeName
                    ? "Contact " + focus.representativeName + "."
                    : null,
                  focus.replyBy
                    ? "Reply expected by " + formatDay(focus.replyBy) + "."
                    : null,
                ]
                  .filter(Boolean)
                  .join(" ")
              : "Share your idea with the studio to get started."}
          </p>
          <div className={s.actions}>
            <Link href="/contact">
              <Icon name="plus" /> New request
            </Link>
            {focus && (
              <Link href={path(focus.id) + "#message"}>
                <Icon name="message" /> Message studio
              </Link>
            )}
          </div>
        </div>
      </section>
      <div className={s.grid}>
        <div>
          <section className={s.panel}>
            <header>
              <h2>Recent requests</h2>
              <Link href="/workspace/inbox">
                Inbox <Icon name="arrow" />
              </Link>
            </header>
            {views.length ? (
              views.map((v) => (
                <Link className={s.row} href={path(v.id)} key={v.id}>
                  <span className={s.tile}>
                    <Icon name={v.type === "build" ? "project" : "requests"} />
                  </span>
                  <span>
                    <strong>{v.title}</strong>
                    <small>
                      {v.reference} · {formatDay(v.createdAt)}
                    </small>
                  </span>
                  <span
                    className={s.status}
                    data-action={v.status === "awaiting_client"}
                  >
                    {v.line.label}
                    {!v.sync.fresh || v.sync.state === "failed"
                      ? " · Sync pending"
                      : ""}
                  </span>
                  <Icon name="chevron" />
                </Link>
              ))
            ) : (
              <p>
                Once you send a request, its status and replies will appear
                here.
              </p>
            )}
          </section>
          {message && (
            <section className={s.panel}>
              <header>
                <h2>Latest conversation</h2>
                {message.unread > 0 && (
                  <span className={s.status}>{message.unread} unread</span>
                )}
              </header>
              <Link className={s.note} href={path(message.id)}>
                <span>
                  <strong>
                    {message.sender === "client" ? "You" : "Studio"}
                  </strong>{" "}
                  <time dateTime={message.at.toISOString()}>
                    {formatDateTime(message.at)}
                  </time>
                </span>
                <span>{messagePreview(message.body)}</span>
                <b>
                  Open conversation <Icon name="arrow" />
                </b>
              </Link>
            </section>
          )}
        </div>
        <aside>
          <section className={s.panel}>
            <header>
              <h2>Project access</h2>
              <Icon name="project" />
            </header>
            <p>
              {hasProjects
                ? "Select a project to see its latest available details."
                : "No project is linked to this account yet. When the studio shares one, you’ll find it here."}
            </p>
            {!hasProjects && (
              <ul>
                <li>
                  <Icon name="roadmap" /> Roadmap & milestones
                </li>
                <li>
                  <Icon name="delivery" /> Deliveries & approvals
                </li>
                <li>
                  <Icon name="documents" /> Files & handover
                </li>
              </ul>
            )}
            <Link
              className={s.help}
              href={
                hasProjects
                  ? "/workspace/projects"
                  : focus
                    ? path(focus.id) + "#message"
                    : "/contact"
              }
            >
              {hasProjects
                ? "View projects"
                : focus
                  ? "Ask about project access"
                  : "Contact the studio"}{" "}
              <Icon name="arrow" />
            </Link>
          </section>
          <Link className={s.pref} href="/workspace/account#preferences">
            <Icon name="bell" /> Notification settings <Icon name="chevron" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
