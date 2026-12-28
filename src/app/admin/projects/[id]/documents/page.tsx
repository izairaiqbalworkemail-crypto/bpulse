import { notFound } from "next/navigation";

import { ActionButton } from "@/components/admin/ActionForm";
import { DocumentUpload } from "@/components/admin/DocumentUpload";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { setDocumentStatus } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectDocuments({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function clear(documentId: string) {
    "use server";
    return setDocumentStatus({ documentId, status: "available" });
  }

  async function revoke(documentId: string) {
    "use server";
    return setDocumentStatus({ documentId, status: "revoked" });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Upload a document</h2>
          <p className={styles.sectionNote}>
            Files are private. Nothing is visible to the client until it is
            cleared here.
          </p>
        </div>
        <DocumentUpload engagementId={id} />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Documents</h2>
          <p className={styles.sectionNote}>
            {project.documents.filter((doc) => doc.status === "available").length} visible ·{" "}
            {project.documents.filter((doc) => doc.status === "quarantined").length} awaiting review
          </p>
        </div>
        {project.documents.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">Category</th>
                  <th scope="col">Size</th>
                  <th scope="col">State</th>
                  <th scope="col">Uploaded</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {project.documents.map((document) => (
                  <tr key={document.id}>
                    <td className={styles.cellStrong}>{document.name}</td>
                    <td>{document.category}</td>
                    <td className={styles.cellMono}>{Math.round(document.byteSize / 1024)} KB</td>
                    <td>
                      <span
                        className={
                          document.status === "available"
                            ? styles.badgeGood
                            : document.status === "quarantined"
                              ? styles.badgeHot
                              : styles.badgeQuiet
                        }
                      >
                        {document.status}
                      </span>
                    </td>
                    <td className={styles.cellMute}>{displayDate(document.createdAt)}</td>
                    <td className={styles.cellActions}>
                      {document.status !== "available" ? (
                        <ActionButton action={clear.bind(null, document.id)} label="Clear for client" />
                      ) : null}
                      {document.status !== "revoked" ? (
                        <ActionButton action={revoke.bind(null, document.id)} label="Revoke" tone="danger" confirm="Remove this file from the client workspace?" />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No documents uploaded yet.</p>
        )}
      </section>
    </>
  );
}
