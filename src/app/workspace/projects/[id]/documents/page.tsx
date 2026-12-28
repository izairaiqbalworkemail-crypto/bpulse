import { notFound } from "next/navigation";

import { SectionRule } from "@/components/workspace/Workroom";
import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectDocuments } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL: Record<string, string> = {
  general: "General",
  deliverable: "Deliverable",
  design: "Design",
  document: "Document",
  source: "Source",
  handover: "Handover",
};

function size(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default async function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDocuments(client.id, id);
  if (!data) notFound();

  const { documents } = data;

  return (
    <div>
      <SectionRule title="Documents" />
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        Files the studio has shared with you. Only files cleared for clients
        appear here, and each download is authorised to your account.
      </p>

      {documents.length ? (
        documents.map((document) => (
          <a key={document.id} className={styles.docLine} href={"/api/workspace/documents/" + document.id}>
            <span>
              <span className={styles.docName}>{document.name}</span>
              <span className={styles.docMeta}>
                {CATEGORY_LABEL[document.category] ?? document.category}
                {" · "}
                {size(document.byteSize)}
                {" · "}
                {formatDay(document.createdAt)}
                {document.version > 1 ? ` · version ${document.version}` : ""}
              </span>
            </span>
            <span className={styles.docAction}>Download</span>
          </a>
        ))
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          No documents yet. Files the studio shares with you appear here once
          they have been checked and cleared.
        </p>
      )}
    </div>
  );
}
