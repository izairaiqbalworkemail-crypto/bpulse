import { notFound } from "next/navigation";

import { ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { saveArticle } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";
import panel from "@/components/admin/ProjectAuthoring.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectHandbook({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function submit(
    recordId: string | undefined,
    expectedRevision: string | undefined,
    formData: FormData
  ) {
    "use server";
    return saveArticle({
      engagementId: id,
      id: recordId,
      expectedRevision,
      slug: String(formData.get("slug") ?? ""),
      title: String(formData.get("title") ?? ""),
      category: String(formData.get("category") ?? "guide"),
      body: String(formData.get("body") ?? ""),
      internalNote: String(formData.get("internalNote") ?? ""),
      publish: formData.get("publish") === "on",
    });
  }

  const entries = project.articles;
  function editor(entry?: (typeof entries)[number]) {
    const fieldId = (key: string) => (entry ? key + "-" + entry.id : key);
    return (
      <ActionForm
        action={submit.bind(null, entry?.id, entry?.updatedAt.toISOString())}
        className={panel.editor}
        resetOnSuccess={!entry}
        submitLabel={entry ? "Save changes" : "Save article"}
      >
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-title")}>
            Title
          </label>
          <input
            id={fieldId("a-title")}
            name="title"
            defaultValue={entry?.title ?? ""}
            className={styles.input}
            required
            maxLength={160}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-slug")}>
            Article ID · defaults to the title
          </label>
          <input
            id={fieldId("a-slug")}
            name="slug"
            defaultValue={entry?.slug}
            className={styles.input}
            maxLength={80}
            placeholder="changing-opening-hours"
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-category")}>
            Category
          </label>
          <select
            id={fieldId("a-category")}
            name="category"
            defaultValue={entry?.category ?? "guide"}
            className={styles.input}
          >
            <option value="guide">Guide</option>
            <option value="how_to">How to</option>
            <option value="reference">Reference</option>
            <option value="release">Release</option>
            <option value="maintenance">Maintenance</option>
            <option value="question">Common question</option>
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-publish")}>
            Publish
          </label>
          <select
            id={fieldId("a-publish")}
            name="publish"
            defaultValue={entry?.status === "published" ? "on" : "off"}
            className={styles.input}
          >
            <option value="off">Keep as draft</option>
            <option value="on">Publish</option>
          </select>
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-body")}>
            Article
          </label>
          <textarea
            id={fieldId("a-body")}
            name="body"
            defaultValue={entry?.body ?? ""}
            className={styles.textarea}
            rows={6}
            required
            maxLength={20000}
          />
        </div>
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.fieldLabel} htmlFor={fieldId("a-internal")}>
            Internal note (never shown to the client)
          </label>
          <textarea
            id={fieldId("a-internal")}
            name="internalNote"
            defaultValue={entry?.internalNote ?? ""}
            className={styles.textarea}
            rows={2}
            maxLength={4000}
          />
        </div>
      </ActionForm>
    );
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Write a handbook article</h2>
          <p className={styles.sectionNote}>
            Only published articles appear in this project’s handbook. Internal notes stay private.
          </p>
        </div>
        {editor()}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Articles</h2>
          <p className={styles.sectionNote}>
            {project.articles.filter((article) => article.status === "published").length} published
          </p>
        </div>
        {entries.length ? (
          entries.map((entry) => (
            <details className={panel.row} key={entry.id}>
              <summary>
                <span className={panel.title}>{entry.title}</span>
                <span className={panel.meta}>
                  {[
                    entry.status === "published" ? "Published" : "Draft",
                    entry.category.replaceAll("_", " "),
                    displayDate(entry.updatedAt),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className={panel.edit}>Edit</span>
              </summary>
              {editor(entry)}
            </details>
          ))
        ) : (
          <p className={styles.sectionNote}>No articles yet.</p>
        )}
      </section>
    </>
  );
}
