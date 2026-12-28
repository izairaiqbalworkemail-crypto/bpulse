import { sql, type SQLWrapper } from "drizzle-orm";

// A request stays private to its submitting client and the studio. For linked
// threads require access to every project, since replies can discuss any of them.
export function permittedThread(clientId: string, submission: SQLWrapper) {
  return sql`not exists (
  select 1 from engagement_requests er
  where er.submission_id=${submission} and er.client_id=${clientId}
  and not exists (
    select 1 from engagements e
    join client_memberships cm on cm.organization_id=e.organization_id and cm.status='active'
    join engagement_participants ep on ep.engagement_id=e.id and ep.client_id=cm.client_id
    where e.id=er.engagement_id and e.visibility='published' and cm.client_id=${clientId}
  )
 )`;
}
