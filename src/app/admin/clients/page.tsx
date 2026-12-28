import Link from "next/link";

import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { CreateEngagementForm } from "@/components/admin/CreateEngagementForm";
import { displayDate } from "@/lib/admin/format";
import { listClients, listUnlinkedSubmissions } from "@/lib/platform/admin-queries";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const [clients, unlinked] = await Promise.all([listClients(), listUnlinkedSubmissions()]);

  return (
    <>
      <AdminPageHead
        eyebrow="Delivery"
        title="Clients"
        lede="Every person who can sign in to the workspace, the organization they belong to, and the projects they can see. Access is granted by an explicit membership, never by an email domain."
      />

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Start a project</h2>
          <p className={styles.sectionNote}>
            Create a project from an enquiry, or from scratch. The enquiry’s client
            becomes the project owner and the request is linked automatically.
          </p>
        </div>
        <CreateEngagementForm
          candidates={unlinked.map((row) => ({
            id: row.id,
            label: `${row.email ?? "no email"} · ${row.type} · ${displayDate(row.createdAt)}`,
          }))}
        />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>People</h2>
          <p className={styles.sectionNote}>{clients.length} client accounts</p>
        </div>
        {clients.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Organization</th>
                  <th scope="col">Projects</th>
                  <th scope="col">Requests</th>
                  <th scope="col">Verified</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td data-field="Name" className={styles.cellStrong}>{client.displayName ?? "—"}</td>
                    <td data-field="Email" className={styles.cellMono}>{client.email}</td>
                    <td data-field="Organization">{client.organization ?? <span className={styles.cellMute}>None</span>}</td>
                    <td data-field="Projects">{client.engagementCount}</td>
                    <td data-field="Requests">{client.requestCount}</td>
                    <td data-field="Verified">{client.verifiedAt ? displayDate(client.verifiedAt) : <span className={styles.cellMute}>Not verified</span>}</td>
                    <td data-field="Action" className={styles.cellActions}>
                      <Link className={styles.link} href={"/admin/clients/" + client.id}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No clients yet</p>
            <p className={styles.emptyBody}>A client appears here after their first verified sign-in.</p>
          </div>
        )}
      </section>
    </>
  );
}
