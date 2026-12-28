import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { messagePreview } from "@/lib/workspace/message-preview";
import { currentClient } from "@/lib/workspace/security";
import { firstName, formatDay, formatDateTime } from "@/lib/workspace/format";
import { listSubmissionRows, readRequests } from "@/lib/workspace/projection";
import { getProjectOverview, listClientProjects } from "@/lib/platform/queries";
import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";
import {
  ProjectOverview,
  stages,
} from "@/components/workspace/ProjectOverview";
import { VisitMarker } from "@/components/workspace/VisitMarker";
import { Icon } from "@/components/workspace/Icon";
import Access from "./Access";
import s from "@/components/workspace/overview.module.css";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const client = await currentClient();
  if (!client) return <Access />;
  const [projects, messages] = await Promise.all([
    listClientProjects(client.id),
    getDb()
      .select({
        id: clientReplies.submissionId,
        sender: clientReplies.senderType,
        body: clientReplies.body,
        unread:
          sql<number>`count(*) filter (where ${clientReplies.senderType} = 'studio' and ${clientReplies.readAt} is null) over (partition by ${clientReplies.submissionId})`.mapWith(
            Number
          ),
        at: clientReplies.createdAt,
      })
      .from(clientReplies)
      .where(eq(clientReplies.clientId, client.id))
      .orderBy(desc(clientReplies.createdAt), desc(clientReplies.id))
      .limit(1),
  ]);
  const primary = projects[0];
  const data = primary && (await getProjectOverview(client.id, primary.id));
  const name = firstName(client.displayName);
  const greeting = name ? `Hello, ${name}` : "Your workspace";
  const message = messages[0];
  const inbox = message && (
    <Link className={s.inbox} href={"/workspace/requests/" + message.id}>
      <Icon name="message" />
      <span>
        <strong>
          Latest message
          {message.unread > 0 && (
            <span className={s.unread}>{message.unread} unread</span>
          )}
        </strong>
        <small>
          {message.sender === "client" ? "You" : "Studio"} ·{" "}
          {messagePreview(message.body)}
        </small>
        <time dateTime={message.at.toISOString()}>
          {formatDateTime(message.at)}
        </time>
      </span>
      <Icon name="chevron" />
    </Link>
  );
  if (!data) {
    const views = await readRequests(
      client.id,
      await listSubmissionRows(client.id, 5, 0)
    );
    return (
      <div className={s.enquiry}>
        <VisitMarker />
        <h1>{greeting}</h1>
        <p>
          {views.length
            ? "Follow your enquiry and talk directly with the studio."
            : "Tell the studio what you’re planning to build."}
        </p>
        {inbox}
        {views.map((view) => (
          <Link
            className={s.item}
            key={view.id}
            href={"/workspace/requests/" + view.id}
          >
            <span>
              <strong>{view.title}</strong>
              <small>
                {view.line.label} · {formatDay(view.createdAt)}
              </small>
            </span>
            <Icon name="chevron" />
          </Link>
        ))}
        {views.length ? (
          <Link href="/workspace/requests" className={s.primary}>
            View all requests <Icon name="arrow" />
          </Link>
        ) : (
          <a href="/contact" className={s.primary}>
            Start a request <Icon name="arrow" />
          </a>
        )}
      </div>
    );
  }
  return (
    <>
      <VisitMarker />
      <header className={s.welcome}>
        <p>{greeting}</p>
        <div>
          <h1>
            <Link href={"/workspace/projects/" + primary.id}>
              {primary.name}
            </Link>
          </h1>
          <span>{stages[primary.stage]}</span>
          {projects.length > 1 && (
            <Link className={s.switch} href="/workspace/projects">
              All projects ({projects.length}) <Icon name="arrow" />
            </Link>
          )}
        </div>
      </header>
      {primary.stage === "completed" && (
        <Link
          className={s.archive}
          href={"/workspace/projects/" + primary.id + "/handover"}
        >
          Review your handover checklist <Icon name="arrow" />
        </Link>
      )}
      <ProjectOverview data={data} home>
        {inbox}
      </ProjectOverview>
    </>
  );
}
