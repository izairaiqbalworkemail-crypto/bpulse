import { desc, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { submissions } from "@/lib/db/schema";
import { currentClient } from "@/lib/workspace/security";
import { syncRequests } from "@/lib/workspace/kept";
import { listClientReplies } from "@/lib/workspace/replies";
import Access from "./Access";
import { SignOut } from "./SignOut";
import styles from "./workspace.module.css";

export const dynamic = "force-dynamic";

const titles = new Map(
  Object.entries({
    "project-enquiry": "Project enquiry",
    contact: "Studio enquiry",
    "mission-builder": "Project plan",
    "second-chair": "Second chair",
    direct: "Specialist enquiry",
    "pulse-check": "Pulse check",
    start: "New project",
    rescue: "Project rescue",
    work: "Project enquiry",
    about: "Studio enquiry",
    read: "Preliminary read",
    "check-intake": "Project check",
    "match-email": "Project match",
  }),
);

type StatusLine = { label: string; next: string; response: string };

const progress = new Map<string, StatusLine>([
  ["received", { label: "Received", next: "The studio is reading your request.", response: "A reply within one business day." }],
  ["triaged", { label: "Under review", next: "A person is reviewing the detail you sent.", response: "A reply within one business day." }],
  ["contacted", { label: "Reply sent", next: "Our reply is in your inbox and below.", response: "No action needed from you." }],
  ["awaiting_client", { label: "Your reply needed", next: "Answer the studio’s latest email to continue.", response: "Waiting on you." }],
  ["qualified", { label: "Under review", next: "The studio is preparing next steps.", response: "Within two business days." }],
  ["closed", { label: "Closed", next: "Contact the studio if you need more help.", response: "No action needed." }],
  ["active", { label: "In progress", next: "Your representative emails you with updates.", response: "Updates by email." }],
  ["paused", { label: "Paused", next: "Contact the studio to discuss resuming work.", response: "No action needed." }],
  ["completed", { label: "Completed", next: "Contact the studio if you have a follow-up.", response: "No action needed." }],
  ["archived", { label: "Closed", next: "Contact the studio if you need more help.", response: "No action needed." }],
]);

const fallback: StatusLine = {
  label: "Received",
  next: "The studio is reading your request.",
  response: "A reply within one business day.",
};

function day(value: Date | string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt((await searchParams).page ?? "", 10) || 1),
  );

  // The client projection is deliberately four columns: never the payload,
  // notes, read tokens, budget or staff outcome.
  const rows = await getDb()
    .select({
      id: submissions.id,
      created: submissions.createdAt,
      type: submissions.type,
      status: submissions.status,
    })
    .from(submissions)
    .where(eq(submissions.clientId, client.id))
    .orderBy(desc(submissions.createdAt), desc(submissions.id))
    .offset((page - 1) * 20)
    .limit(21);

  const requests = rows.slice(0, 20);
  const [projects, replies] = await Promise.all([
    syncRequests(
      client,
      requests.map((row) => row.id),
    ),
    listClientReplies(client.id),
  ]);

  const repliesBySubmission = new Map<string, typeof replies>();
  for (const reply of replies) {
    const list = repliesBySubmission.get(reply.submissionId) ?? [];
    list.push(reply);
    repliesBySubmission.set(reply.submissionId, list);
  }

  const delayed = projects.size < requests.length;

  return (
    <section className={styles.desk}>
      <div className={styles.row}>
        <p>{client.email}</p>
        <SignOut />
      </div>

      <div className={styles.row}>
        <div>
          <p className={styles.label}>Your workspace</p>
          <h1>Your requests</h1>
        </div>
        <a className={styles.primary} href="/contact">
          New enquiry <span aria-hidden="true">↗</span>
        </a>
      </div>

      {delayed && requests.length > 0 ? (
        <p role="status" className={styles.note}>
          Project detail is temporarily unavailable. Your requests below are still accurate.
        </p>
      ) : null}

      {requests.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.label}>Nothing here yet</p>
          <h2>No requests on this page.</h2>
          <p>
            Send the studio a note and it will appear here with its status, your
            representative and every reply.
          </p>
          <a className={styles.primary} href="/contact">
            Start an enquiry <span aria-hidden="true">↗</span>
          </a>
        </div>
      ) : (
        <ol>
          {requests.map((row) => {
            const project = projects.get(row.id);
            const status = progress.get(project?.status ?? row.status) ?? fallback;
            const thread = repliesBySubmission.get(row.id) ?? [];
            return (
              <li key={row.id}>
                <div className={styles.row}>
                  <div>
                    <p className={styles.label}>
                      {day(row.created)} · {row.id.slice(0, 8)}
                    </p>
                    <h2>{titles.get(row.type) ?? "Studio request"}</h2>
                  </div>
                  <span className={styles.status}>{status.label}</span>
                </div>

                <dl>
                  <div>
                    <dt>Responsible</dt>
                    <dd>{project?.representative ?? "To be assigned"}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{status.next}</dd>
                  </div>
                  <div>
                    <dt>Response</dt>
                    <dd>{status.response}</dd>
                  </div>
                </dl>

                {thread.length > 0 ? (
                  <div className={styles.replies}>
                    <p className={styles.label}>Studio replies</p>
                    {thread.map((reply) => (
                      <article key={reply.id} className={styles.reply}>
                        <p className={styles.replySubject}>{reply.subject}</p>
                        <p className={styles.replyBody}>{reply.body}</p>
                        <p className={styles.replyDate}>{day(reply.createdAt)}</p>
                      </article>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}

      <nav className={styles.row}>
        <div className={styles.pager}>
          {page > 1 ? <a href={"/workspace?page=" + (page - 1)}>Newer requests</a> : null}
          {rows.length > 20 ? <a href={"/workspace?page=" + (page + 1)}>Older requests</a> : null}
        </div>
        <a href="mailto:contact@bpulse.dev">Contact the studio</a>
      </nav>
    </section>
  );
}
