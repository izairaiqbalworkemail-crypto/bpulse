import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { currentClient } from "@/lib/workspace/security";
import { firstName, formatDay } from "@/lib/workspace/format";
import { listSubmissionRows, readRequests } from "@/lib/workspace/projection";
import { getProjectOverview, listClientProjects } from "@/lib/platform/queries";
import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";
import { ProjectOverview, stages } from "@/components/workspace/ProjectOverview";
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
        subject: clientReplies.subject,
        body: clientReplies.body,
        read: clientReplies.readAt,
        at: clientReplies.createdAt,
      })
      .from(clientReplies)
      .where(and(eq(clientReplies.clientId, client.id), eq(clientReplies.senderType, "studio")))
      .orderBy(desc(clientReplies.createdAt))
      .limit(1),
  ]);
  const primary = projects[0];
  const data = primary && (await getProjectOverview(client.id, primary.id));
  const name = firstName(client.displayName);
  const greeting = name ? `Welcome back, ${name}` : "Your workspace";
  const message = messages[0];
  const inbox = message && (
    <Link className={s.inbox} href={"/workspace/requests/" + message.id}>
      <Icon name="message" />
      <span>
        <strong>{message.read ? "Latest message" : "Unread message"}</strong>
        <small>{message.subject || message.body}</small>
      </span>
      <time>{formatDay(message.at)}</time>
      <Icon name="chevron" />
    </Link>
  );
  if (!data) {
    const views = await readRequests(client.id, await listSubmissionRows(client.id, 5, 0));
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
          <Link className={s.item} key={view.id} href={"/workspace/requests/" + view.id}>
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
            <Link href={"/workspace/projects/" + primary.id}>{primary.name}</Link>
          </h1>
          <span>{stages[primary.stage]}</span>
          {projects.length > 1 && (
            <Link className={s.switch} href="/workspace/projects">
              All projects ({projects.length}) <Icon name="arrow" />
            </Link>
          )}
        </div>
      </header>
      <ProjectOverview data={data} home>
        {inbox}
      </ProjectOverview>
    </>
  );
}
