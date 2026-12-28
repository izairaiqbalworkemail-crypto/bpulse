import { notFound } from "next/navigation";
import Link from "next/link";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { getClientRecord } from "@/lib/platform/admin-queries";
import { displayDate, timeAgo } from "@/lib/admin/format";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ClientProfile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const record = await getClientRecord((await params).id);
  if (!record) notFound();
  const { client, memberships, requests, engagements, notifications } = record;
  return (
    <>
      <AdminPageHead
        eyebrow="Client profile"
        title={client.displayName || client.email}
        lede={[
          client.displayName ? client.email : null,
          client.verifiedAt
            ? "Verified " + displayDate(client.verifiedAt)
            : "Email unverified",
          "Joined " + displayDate(client.createdAt),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <Link href="/admin/clients" className={styles.buttonQuiet}>
            All clients
          </Link>
        }
      />
      <div className={styles.desk}>
        <div>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Projects</h2>
            {engagements.length ? (
              engagements.map((project) => {
                const base = "/admin/projects/" + project.engagementId;
                return (
                  <div className={styles.record} key={project.engagementId}>
                    <strong>
                      <Link href={base}>{project.name}</Link>
                    </strong>
                    <p className={styles.sectionNote}>
                      {project.stage} · {project.visibility} · {project.role}
                    </p>
                    <div className={styles.formActions}>
                      <Link href={base + "/documents"} className={styles.link}>
                        Documents
                      </Link>
                      <Link
                        href={base + "/deliverables"}
                        className={styles.link}
                      >
                        Deliverables
                      </Link>
                      <Link href={base + "/people"} className={styles.link}>
                        Access
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className={styles.empty}>No projects linked.</p>
            )}
          </section>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Recent enquiries</h2>
            {requests.length ? (
              requests.map((request) => (
                <div className={styles.record} key={request.id}>
                  <strong>
                    {request.type} · {displayDate(request.createdAt)}
                  </strong>
                  <p className={styles.sectionNote}>
                    {[
                      request.status,
                      request.outcome,
                      request.qualification,
                      request.owner ?? "Unassigned",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className={styles.formActions}>
                    <Link
                      className={styles.link}
                      href={"/admin/inbox?id=" + request.id}
                    >
                      Enquiry details
                    </Link>
                    {request.conversation && (
                      <Link
                        className={styles.link}
                        href={"/admin/conversations/" + request.id}
                      >
                        Conversation
                      </Link>
                    )}
                    <Link
                      className={styles.link}
                      href={"/admin/pipeline?lead=" + request.id}
                    >
                      Lead and internal notes
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <p className={styles.empty}>No enquiries linked.</p>
            )}
          </section>
        </div>
        <div>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Memberships</h2>
            {memberships.length ? (
              memberships.map((m) => (
                <div key={m.organizationId} className={styles.record}>
                  <strong>{m.organizationName}</strong>
                  <p>
                    {m.role} · {m.status}
                  </p>
                </div>
              ))
            ) : (
              <p className={styles.empty}>No organization memberships.</p>
            )}
          </section>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Recent notifications</h2>
            <div className={styles.tableWrap}>
              {notifications.length ? (
                notifications.map((n) => (
                  <div className={styles.metric} key={n.id}>
                    <span>
                      {n.title}
                      <small>
                        {n.readAt ? "Read" : "Unread"} ·{" "}
                        {timeAgo(n.createdAt.toISOString())}
                      </small>
                    </span>
                  </div>
                ))
              ) : (
                <p className={styles.empty}>No notifications yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
