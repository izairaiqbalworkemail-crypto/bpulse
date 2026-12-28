import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveArticle } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectHandbook({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(formData: FormData) {
    "use server";
    return saveArticle({
      engagementId: id,
      slug: String(formData.get("slug") ?? ""),
      title: String(formData.get("title") ?? ""),
      category: String(formData.get("category") ?? "guide"),
      body: String(formData.get("body") ?? ""),
      internalNote: String(formData.get("internalNote") ?? ""),
      publish: formData.get("publish") === "on",
    });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Write a handbook article</h2>
          <p className={styles.sectionNote}>
            Internal notes are never shown to the client. Only a published
            article reaches the handbook.
          </p>
        </div>
        <ActionForm action={submit} submitLabel="Save article">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="a-title">Title</label>
            <input id="a-title" name="title" className={styles.input} required maxLength={160} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="a-slug">Slug</label>
            <input id="a-slug" name="slug" className={styles.input} required maxLength={80} placeholder="changing-opening-hours" />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="a-category">Category</label>
            <select id="a-category" name="category" className={styles.input} defaultValue="guide">
              <option value="guide">Guide</option>
              <option value="how_to">How to</option>
              <option value="reference">Reference</option>
              <option value="release">Release</option>
              <option value="maintenance">Maintenance</option>
              <option value="question">Common question</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="a-publish">Publish</label>
            <select id="a-publish" name="publish" className={styles.input} defaultValue="off">
              <option value="off">Keep as draft</option>
              <option value="on">Publish</option>
            </select>
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="a-body">Article</label>
            <textarea id="a-body" name="body" className={styles.textarea} rows={6} required maxLength={20000} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.fieldLabel} htmlFor="a-internal">Internal note (never shown to the client)</label>
            <textarea id="a-internal" name="internalNote" className={styles.textarea} rows={2} maxLength={4000} />
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Articles</h2>
          <p className={styles.sectionNote}>
            {project.articles.filter((article) => article.status === "published").length} published
          </p>
        </div>
        {project.articles.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Category</th>
                  <th scope="col">State</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Internal note</th>
                </tr>
              </thead>
              <tbody>
                {project.articles.map((article) => (
                  <tr key={article.id}>
                    <td className={styles.cellStrong}>{article.title}</td>
                    <td>{article.category}</td>
                    <td>
                      <span className={article.status === "published" ? styles.badgeGood : styles.badge}>
                        {article.status}
                      </span>
                    </td>
                    <td className={styles.cellMute}>{displayDate(article.updatedAt)}</td>
                    <td className={styles.cellMute}>{article.internalNote ? "present (private)" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No articles yet.</p>
        )}
      </section>
    </>
  );
}
