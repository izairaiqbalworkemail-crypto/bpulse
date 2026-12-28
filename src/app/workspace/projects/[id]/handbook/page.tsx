import { formatDay } from "@/lib/workspace/format";
import { notFound } from "next/navigation";

import { currentClient } from "@/lib/workspace/security";
import { getClientHandbook } from "@/lib/platform/queries";
import { HandbookSearch } from "@/components/workspace/HandbookSearch";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL: Record<string, string> = {
  guide: "Guide",
  how_to: "How to",
  reference: "Reference",
  release: "Release",
  maintenance: "Maintenance",
  question: "Common question",
};

export default async function HandbookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getClientHandbook(client.id);
  if (!data) notFound();

  // The handbook is studio-wide plus the articles published for this project.
  // An article for another project is never in the list.
  const articles = data.articles.filter(
    (article) => article.engagementId === null || article.engagementId === id
  );

  return (
    <>
      <p className={styles.entryText} style={{ padding: "14px 0 10px" }}>
        How your product works, how to operate it, and what changed.
      </p>

      {articles.length ? (
        <HandbookSearch
          articles={articles.map((article) => ({
            id: article.id,
            title: article.title,
            category: CATEGORY_LABEL[article.category] ?? article.category,
            body: article.body,
            updated: formatDay(article.updatedAt),
          }))}
        />
      ) : (
        <section className={styles.empty}>
          <p className={styles.emptyTitle}>The handbook is being written</p>
          <p className={styles.emptyBody}>
            Guides, operating instructions and release notes appear here as the
            studio publishes them.
          </p>
        </section>
      )}
    </>
  );
}
