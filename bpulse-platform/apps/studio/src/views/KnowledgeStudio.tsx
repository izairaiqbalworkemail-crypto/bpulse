// Studio knowledge authoring: categories, drafts, publication, withdrawal,
// and a client-view preview. The reading side in the client app shows only
// what is published; everything here is the working surface behind it.
import { useEffect, useMemo, useState } from "react";

import {
  ApiError,
  getKnowledge,
  getKnowledgeBySlug,
  getProjectsByIdDecisions,
  getProjectsByIdDeliverables,
  getProjects,
  postAdminKnowledgeArticles,
  postAdminKnowledgeArticlesByIdStatus,
  postAdminKnowledgeCategories,
  type KnowledgeArticle,
  type KnowledgeCategory,
  type ProjectSummary,
} from "@api";
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Icon,
  Input,
  PageHeader,
  SearchInput,
  SectionHeader,
  Select,
  Skeleton,
  Textarea,
  humanize,
  relativeTime,
  useAsync,
  useToast,
} from "@ui";

export function KnowledgeStudio({ orgId }: { orgId: string }) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<KnowledgeArticle | null | "new">(null);
  const [preview, setPreview] = useState<KnowledgeArticle | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const knowledge = useAsync<KnowledgeCategory[]>(async () => {
    if (!orgId) return [];
    const page = await getKnowledge({ query: { org: orgId } });
    return page.categories ?? [];
  }, [orgId]);

  useEffect(() => {
    const onLive = () => {
      void knowledge.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [knowledge]);

  const history = useAsync(async () => {
    if (!preview) return [];
    const result = await getKnowledgeBySlug(preview.slug,{query:{org:orgId}});
    return result.article?.history ?? [];
  },[orgId,preview]);

  const projects = useAsync<ProjectSummary[]>(async () => {
    if (!orgId) return [];
    const page = await getProjects({ query: { org: orgId } });
    return page.projects ?? [];
  }, [orgId]);

  const categories = knowledge.data ?? [];
  const articles = useMemo(() => {
    const term = query.trim().toLowerCase();
    return categories.flatMap((category) =>
      (category.articles ?? [])
        .filter(
          (article) =>
            !term ||
            article.title.toLowerCase().includes(term) ||
            (article.summary ?? "").toLowerCase().includes(term),
        )
        .map((article) => ({ article, category })),
    );
  }, [categories, query]);

  const setStatus = async (article: KnowledgeArticle, publish: boolean) => {
    try {
      await postAdminKnowledgeArticlesByIdStatus(article.id, { publish }, { query: { org: orgId } });
      toast("success", publish ? "Published" : "Withdrawn");
      knowledge.reload();
    } catch (error) {
      toast("danger", "That did not go through", error instanceof ApiError ? error.message : undefined);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Studio"
        title="Knowledge"
        description="The client's learning library. Drafts are invisible to clients; every publish records a revision."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCategoryOpen(true)} disabled={!orgId}>
              New category
            </Button>
            <Button
              variant="primary"
              onClick={() => setEditing("new")}
              disabled={!orgId || categories.length === 0}
              arrow
            >
              Write an article
            </Button>
          </>
        }
      />

      <div className="clients-bar">
        <SearchInput
          label="Search articles"
          placeholder="Search title or summary"
          value={query}
          onChange={setQuery}
          className="clients-bar__search"
        />
        <Badge tone="neutral">
          {articles.length} article{articles.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <Card padded={false}>
        {knowledge.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={3} />
          </div>
        ) : articles.length === 0 ? (
          <EmptyState
            icon={<Icon name="knowledge" size={18} />}
            title={query ? "No article matches" : "No articles yet"}
            body={
              query
                ? "Try a different search."
                : categories.length === 0
                  ? "Create a category first, then write the first article."
                  : "Write the first article. Clients read published articles in their own library."
            }
          />
        ) : (
          <ul className="notice-list">
            {articles.map(({ article, category }) => (
              <li key={article.id} className="notice-list__item">
                <div className="notice-list__text">
                  <p className="notice-list__title">
                    {article.title}
                    {article.status !== "published" ? <Badge tone="violet">Draft</Badge> : null}
                  </p>
                  <p className="notice-list__meta">
                    {category.title}
                    {article.summary ? ` · ${article.summary}` : ""}
                    {" · "}
                    {article.reading_minutes} min read · updated {relativeTime(article.updated_at)}
                    {article.review_on && " · Review " + article.review_on}
                  </p>
                </div>
                <div className="cluster" style={{ gap: 6 }}>
                  <Button variant="ghost" size="sm" onClick={() => setPreview(article)}>
                    Client view
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(article)}>
                    Edit
                  </Button>
                  <Button
                    variant={article.status === "published" ? "ghost" : "secondary"}
                    size="sm"
                    onClick={() => void setStatus(article, article.status !== "published")}
                  >
                    {article.status === "published" ? "Withdraw" : "Publish"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ArticleDialog key={editing === "new" ? "new" : editing?.id ?? "closed"}
        state={editing}
        orgId={orgId}
        categories={categories}
        projects={projects.data ?? []}
        onDismiss={() => setEditing(null)}
        onDone={(published) => {
          setEditing(null);
          knowledge.reload();
          toast("success", published ? "Published" : "Draft saved", published ? undefined : "Clients cannot see drafts.");
        }}
      />

      <Dialog
        open={preview !== null}
        onDismiss={() => setPreview(null)}
        title={preview?.title ?? ""}
        description={`As the client reads it · ${preview?.reading_minutes ?? 1} min read`}
        size="lg"
      >
        {preview ? (
          <article className="article-preview">
            {preview.summary ? <p className="article-preview__summary">{preview.summary}</p> : null}
            <div className="article-preview__body">{preview.body}</div>
            {preview.technical && <details><summary>Technical detail</summary><p>{preview.technical}</p></details>}
            {preview.decision && <p>Related decision · {preview.decision}</p>}
            {preview.deliverable && <p>Related delivery · {preview.deliverable}</p>}
            <p className="article-preview__byline">
              {preview.author_name || "Breakthrough Pulse"}
              {preview.status !== "published" ? " · draft, not visible to clients" : ""}
            </p>
            <h3>Revision history</h3>
            {history.error && <p role="alert">{history.error}</p>}
            {history.data?.map(row=><details key={row.number}>
              <summary>Revision {row.number} · {row.editor} · {row.at?.slice(0,10)}</summary>
              <h4>{row.title}</h4><p>{row.summary}</p><p>{row.body}</p>
              {row.context?.technical && <p>{row.context.technical}</p>}
              {row.context?.review_on && <p>Review date · {row.context.review_on}</p>}
            </details>)}
          </article>
        ) : null}
      </Dialog>

      <CategoryDialog
        open={categoryOpen}
        orgId={orgId}
        onDismiss={() => setCategoryOpen(false)}
        onDone={() => {
          setCategoryOpen(false);
          knowledge.reload();
          toast("success", "Category created");
        }}
      />
    </>
  );
}

function ArticleDialog({
  state,
  orgId,
  categories,
  projects,
  onDismiss,
  onDone,
}: {
  state: KnowledgeArticle | null | "new";
  orgId: string;
  categories: KnowledgeCategory[];
  projects: ProjectSummary[];
  onDismiss: () => void;
  onDone: (published: boolean) => void;
}) {
  const editing = state !== null && state !== "new" ? state : null;
  const open = state !== null;

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [technical,setTechnical] = useState(editing?.technical ?? "");
  const [review,setReview] = useState(editing?.review_on ?? "");
  const [decision,setDecision] = useState(editing?.decision_id ?? "");
  const [delivery,setDelivery] = useState(editing?.deliverable_id ?? "");
  const links = useAsync(async () => {
    if (!projectId || !open) return null;
    const scope = {query:{org:orgId}};
    const [choices,work] = await Promise.all([getProjectsByIdDecisions(projectId,scope),getProjectsByIdDeliverables(projectId,scope)]);
    return {decisions:choices.decisions,deliveries:work.deliverables};
  },[projectId,orgId,open]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seeded, setSeeded] = useState<string | null>(null);

  const seedKey = editing ? editing.id : state === "new" ? "new" : null;
  if (open && seedKey !== seeded) {
    setSeeded(seedKey);
    setTitle(editing?.title ?? "");
    setSummary(editing?.summary ?? "");
    setBody(editing?.body ?? "");
    setCategoryId(editing?.category_id ?? categories[0]?.id ?? "");
    setProjectId(editing?.project_id ?? "");
    setError("");
  }

  const save = async (publish: boolean) => {
    setBusy(true);
    setError("");
    try {
      await postAdminKnowledgeArticles(
        {
          ...(editing ? { article_id: editing.id } : { category_id: categoryId }),
          ...(projectId ? { project_id: projectId } : {}),
          technical,review_on:review,decision_id:decision || null,deliverable_id:delivery || null,
          title,
          summary,
          body,
          publish,
        },
        { query: { org: orgId } },
      );
      onDone(publish);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the article.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title={editing ? "Revise article" : "Write an article"}
      description="Plain language first. The reader is the client, not the engineer."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            loading={busy}
            disabled={title.trim().length < 2 || body.trim().length < 20}
            onClick={() => void save(false)}
          >
            Save draft
          </Button>
          <Button
            type="button"
            loading={busy}
            disabled={title.trim().length < 2 || body.trim().length < 20}
            onClick={() => void save(true)}
          >
            Publish
          </Button>
        </>
      }
    >
      <div className="stack">
        {!editing ? (
          <Field label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.title}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Title">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What a staging environment is" />
        </Field>
        <Field label="Summary" optional hint="One sentence shown in the library list.">
          <Input value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <Field label="Body" hint="Short paragraphs. Define each term the first time it appears.">
          <Textarea required rows={10} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Field label="Technical detail" optional><Textarea rows={3} value={technical} onChange={e=>setTechnical(e.target.value)} /></Field>
        <Field label="Review date" optional><Input type="date" value={review} onChange={e=>setReview(e.target.value)} /></Field>
        {projectId && <>
          <Field label="Related decision" optional><Select value={decision} onChange={e=>setDecision(e.target.value)}>
            <option value="">No decision</option>
            {links.data?.decisions?.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}
          </Select></Field>
          <Field label="Related delivery" optional><Select value={delivery} onChange={e=>setDelivery(e.target.value)}>
            <option value="">No delivery</option>
            {links.data?.deliveries?.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}
          </Select></Field>
          {links.error && <p role="alert">{links.error}</p>}
        </>}
        {!editing && projects.length > 0 ? (
          <Field label="Project" optional hint="Tie the article to one project's learning path.">
            <Select value={projectId} onChange={(e) => {setProjectId(e.target.value);setDecision("");setDelivery("")}}>
              <option value="">Whole library</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </div>
    </Dialog>
  );
}

function CategoryDialog({
  open,
  orgId,
  onDismiss,
  onDone,
}: {
  open: boolean;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAdminKnowledgeCategories({ title, description }, { query: { org: orgId } });
      setTitle("");
      setDescription("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the category.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="New category"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="new-category" loading={busy} disabled={title.trim().length < 2}>
            Create
          </Button>
        </>
      }
    >
      <form id="new-category" className="stack" onSubmit={submit}>
        <Field label="Title">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Your product explained" />
        </Field>
        <Field label="Description" optional>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
