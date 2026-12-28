import { notFound } from "next/navigation";

import { ActionButton } from "@/components/admin/ActionForm";
import { DocumentUpload } from "@/components/admin/DocumentUpload";
import { FileRecord } from "@/app/workspace/projects/[id]/documents/FileRecord";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { documentUploadMiB } from "@/lib/platform/storage";
import { setDocumentStatus } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectDocuments({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  const limitMiB = documentUploadMiB();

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
          <h2 className={styles.sectionTitle}>Upload a file</h2>
          <p className={styles.sectionNote}>
            Up to {limitMiB} MB per file. Every upload stays private until you
            clear it.
          </p>
        </div>
        <DocumentUpload engagementId={id} limitMiB={limitMiB} />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Documents</h2>
          <p className={styles.sectionNote}>
            {
              project.documents.filter((doc) => doc.status === "available")
                .length
            }{" "}
            visible ·{" "}
            {
              project.documents.filter((doc) => doc.status === "quarantined")
                .length
            }{" "}
            awaiting review
          </p>
        </div>
        {project.documents.length ? (
          project.documents.map((document) => (
            <FileRecord
              key={document.id}
              staff
              file={document}
              actions={
                <>
                  {document.status === "quarantined" ? (
                    <ActionButton
                      action={clear.bind(null, document.id)}
                      label="Clear for client"
                      confirm={`Have you checked “${document.name}” for sensitive content? Share version ${document.version} with everyone on this project?`}
                    />
                  ) : null}
                  {document.status !== "revoked" ? (
                    <ActionButton
                      action={revoke.bind(null, document.id)}
                      label="Revoke"
                      tone="danger"
                      confirm={`Permanently remove “${document.name}” version ${document.version}? This will also remove its previews.`}
                    />
                  ) : null}
                </>
              }
            />
          ))
        ) : (
          <p className={styles.sectionNote}>
            Upload a document or project screenshot to review it here.
          </p>
        )}
      </section>
    </>
  );
}
