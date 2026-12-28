import { ProjectCollection } from "@/components/workspace/ProjectCollection";
import { notFound } from "next/navigation";

import { currentClient } from "@/lib/workspace/security";
import { FileRecord } from "./FileRecord";
import { getProjectDocuments } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectDocuments(client.id, id);
  if (!data) notFound();

  const { documents } = data;

  return (
    <div>
      {documents.length ? (
        <ProjectCollection
          kind="files"
          entries={documents.map((document) => ({
            id: document.id,
            name: document.name,
            category: document.category,
            keywords: "version " + document.version,
            content: <FileRecord key={document.id} file={document} />,
          }))}
        />
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          When your team shares a document or screenshot, you can download it
          here.
        </p>
      )}
    </div>
  );
}
