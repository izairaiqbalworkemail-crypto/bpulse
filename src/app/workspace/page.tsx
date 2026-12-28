import { permittedThread } from "@/lib/workspace/thread-access";
import { and, desc, eq, sql } from "drizzle-orm";
import { currentClient } from "@/lib/workspace/security";
import { firstName } from "@/lib/workspace/format";
import { listSubmissionRows, readRequests } from "@/lib/workspace/projection";
import {
  listClientProjects,
  getClientLastSeen,
  activitySince,
} from "@/lib/platform/queries";
import { getDb } from "@/lib/db";
import { clientReplies } from "@/lib/db/schema";
import { VisitMarker } from "@/components/workspace/VisitMarker";
import { RequestHome } from "./RequestHome";
import { Today } from "./Today";
import Access from "./Access";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const client = await currentClient();
  if (!client) return <Access />;
  const [projects, since] = await Promise.all([
    listClientProjects(client.id),
    getClientLastSeen(client.id),
  ]);
  const name = firstName(client.displayName);
  const greeting = name ? `Hello, ${name}` : "Your workspace";
  if (projects.length) {
    const recent = since ? await activitySince(client.id, since) : null;
    return (
      <>
        <VisitMarker />
        <Today projects={projects} recent={recent} since={since} />
      </>
    );
  }
  const [messages, rows] = await Promise.all([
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
      .where(
        and(
          eq(clientReplies.clientId, client.id),
          permittedThread(client.id, clientReplies.submissionId)
        )
      )
      .orderBy(desc(clientReplies.createdAt), desc(clientReplies.id))
      .limit(1),
    listSubmissionRows(client.id, 5, 0),
  ]);
  return (
    <>
      <VisitMarker />
      <RequestHome
        greeting={greeting}
        views={await readRequests(client.id, rows)}
        message={messages[0]}
        hasProjects={false}
      />
    </>
  );
}
