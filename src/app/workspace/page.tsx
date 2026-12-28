import { desc,eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { submissions } from "@/lib/db/schema";
import { currentClient } from "@/lib/workspace/security";
import { syncRequests } from "@/lib/workspace/kept";
import Access from "./Access";
import { SignOut } from "./SignOut";
import styles from "./workspace.module.css";

const titles = new Map(Object.entries({
  "project-enquiry":"Project enquiry",contact:"Studio enquiry","mission-builder":"Project plan",
  "second-chair":"Second chair",direct:"Specialist enquiry","pulse-check":"Pulse check",
  start:"New project",rescue:"Project rescue",work:"Project enquiry",about:"Studio enquiry",
  read:"Preliminary read","check-intake":"Project check","match-email":"Project match",
}));
const progress = new Map(Object.entries({
  received:["Received","The studio will review your request and reply by email."],
  triaged:["Under review","We’re reviewing your request. Watch for our email."],
  contacted:["Reply sent","Check your inbox for our reply."],
  awaiting_client:["Your reply needed","Reply to the studio’s latest email to continue."],
  qualified:["Under review","The studio will email you about next steps."],
  closed:["Closed","Contact the studio if you need more help."],
  active:["In progress","Your representative will email you with updates."],
  paused:["Paused","Contact the studio to discuss resuming work."],
  completed:["Completed","Contact the studio if you have a follow-up."],
  archived:["Closed","Contact the studio if you need more help."],
}));

export default async function Workspace({searchParams}:{searchParams:Promise<{page?:string}>}) {
  const client = await currentClient();
  if (!client) return <Access/>;
  const page = Math.max(1,Math.min(100000,Number.parseInt((await searchParams).page ?? "",10) || 1));
  // Never select the raw payload, notes, read tokens, budget, or staff outcomes here.
  const rows = await getDb().select({id:submissions.id,created:submissions.createdAt,
    type:submissions.type,status:submissions.status}).from(submissions)
    .where(eq(submissions.clientId,client.id)).orderBy(desc(submissions.createdAt),desc(submissions.id))
    .offset((page-1)*20).limit(21);
  const requests = rows.slice(0,20);
  const projects = await syncRequests(client,requests.map(row=>row.id));
  return <section className={styles.desk}>
    <div className={styles.row}><p>{client.email}</p>
      <SignOut/>
    </div>
    <div className={styles.row}>
      <h1>Your requests</h1><a className={styles.primary} href="/contact">New enquiry <span aria-hidden="true">↗</span></a>
    </div>
    {projects.size < requests.length && <p role="status">Showing studio records. Project updates are temporarily unavailable.</p>}
    {requests.length === 0 && <p>No requests on this page.</p>}
    <ol>{requests.map(row=>{
      const project = projects.get(row.id);
      const [status,next] = progress.get(project?.status ?? row.status) ?? progress.get("received")!;
      return <li key={row.id}>
        <div className={styles.row}>
          <div><p className={styles.label}>{row.created.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})} · {row.id.slice(0,8)}</p>
            <h2>{titles.get(row.type) ?? "Studio request"}</h2></div>
          <span className={styles.status}>{status}</span>
        </div>
        <dl>
          <div><dt>Representative</dt><dd>{project?.representative ?? "To be assigned"}</dd></div>
          <div><dt>Next step</dt><dd>{next}</dd></div>
        </dl>
      </li>;
    })}</ol>
    <nav className={styles.row}>
      {page>1 && <a href={"/workspace?page="+(page-1)}>Newer requests</a>}
      {rows.length>20 && <a href={"/workspace?page="+(page+1)}>Older requests</a>}
      <a href="mailto:contact@bpulse.dev">Contact the studio</a>
    </nav>
  </section>;
}
