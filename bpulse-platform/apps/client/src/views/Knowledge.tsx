import { useEffect, useMemo, useState } from "react";

import { getKnowledge, getKnowledgeBySlug, type KnowledgeArticle, type KnowledgeCategory } from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  PageHeader,
  SearchInput,
  Skeleton,
  useAsync,
  useToast,
} from "@ui";

function shortDate(iso: string | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function Knowledge({ projectId }: { projectId?: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [openSlug, setOpenSlug] = useState<string | null>(null);

  const index = useAsync(async () => {
    const page = await getKnowledge({ query: query.trim() ? { q: query.trim() } : {} });
    const categories = page.categories ?? [];
    if (!projectId) return categories;
    return categories.map(category => ({
      ...category,
      articles: (category.articles ?? []).filter(article => article.project_id === projectId),
    })).filter(category => category.articles.length > 0);
  }, [query, projectId]);

  useEffect(() => {
    const onLive = () => {
      void index.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [index]);

  const categories = index.data ?? [];
  const total = useMemo(
    () => categories.reduce((sum, entry) => sum + (entry.articles?.length ?? 0), 0),
    [categories],
  );

  const shown = useMemo(() => {
    if (category === "all") return categories;
    return categories.filter((entry) => entry.slug === category);
  }, [categories, category]);

  if (openSlug) {
    return <ArticleView slug={openSlug} onBack={() => setOpenSlug(null)} />;
  }

  return (
    <>
      {!projectId && <PageHeader
        eyebrow="Knowledge"
        title="How the platform works"
        description="Published by the studio. Search across every article, or browse a category."
      />}

      <div className="knowledge">
        <aside className="knowledge__nav" aria-label="Browse knowledge">
          <SearchInput
            label="Search knowledge"
            placeholder="Search articles"
            value={query}
            onChange={setQuery}
          />
          <nav aria-label="Knowledge categories">
            <ul className="knowledge__cats">
              <li>
                <button
                  type="button"
                  className={`knowledge__cat ${category === "all" ? "is-active" : ""}`}
                  aria-current={category === "all" ? "true" : undefined}
                  onClick={() => setCategory("all")}
                >
                  All articles
                  <span className="knowledge__count">{total}</span>
                </button>
              </li>
              {categories.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={`knowledge__cat ${category === entry.slug ? "is-active" : ""}`}
                    aria-current={category === entry.slug ? "true" : undefined}
                    onClick={() => setCategory(entry.slug)}
                  >
                    {entry.title}
                    <span className="knowledge__count">{(entry.articles?.length ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="knowledge__body">
          {index.loading ? (
            <div className="stack stack--sm">
              <Skeleton lines={2} />
              <Skeleton lines={2} />
              <Skeleton lines={2} />
            </div>
          ) : index.error ? (
            <Card>
              <EmptyState
                icon={<Icon name="alert" size={18} />}
                title="Could not load the knowledge base"
                body={index.error}
                action={
                  <Button variant="secondary" size="sm" onClick={() => void index.reload()}>
                    Try again
                  </Button>
                }
              />
            </Card>
          ) : shown.length === 0 || total === 0 ? (
            <Card>
              <EmptyState
                icon={<Icon name="knowledge" size={18} />}
                title={query ? "No article matches that search" : "No knowledge published yet"}
                body={
                  query
                    ? "Try a shorter phrase, or browse all articles."
                    : "When the studio publishes a guide, it appears here."
                }
                action={
                  query ? (
                    <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  ) : null
                }
              />
            </Card>
          ) : (
            <div className="stack stack--lg">
              {shown.map((entry) => (
                <CategorySection key={entry.id} category={entry} onOpen={setOpenSlug} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function CategorySection({
  category,
  onOpen,
}: {
  category: KnowledgeCategory;
  onOpen: (slug: string) => void;
}) {
  const articles = category.articles ?? [];
  if (articles.length === 0) return null;

  return (
    <section>
      <div className="section-head">
        <div className="section-head__text">
          <h2 className="section-head__title">{category.title}</h2>
          {category.description ? <p className="section-head__desc">{category.description}</p> : null}
        </div>
      </div>
      <Card padded={false}>
        <ul className="article-list">
          {articles.map((article) => (
            <li key={article.id}>
              <button type="button" className="article-list__item" onClick={() => onOpen(article.slug)}>
                <span className="article-list__text">
                  <span className="article-list__title">{article.title}</span>
                  <span className="article-list__summary">{article.summary}</span>
                  <span className="article-list__meta">
                    {article.author_name || "Studio"}
                    <span aria-hidden="true">·</span>
                    {article.reading_minutes} min read
                    <span aria-hidden="true">·</span>
                    updated {shortDate(article.updated_at)}
                  </span>
                </span>
                <Icon name="chevronRight" size={15} />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function ArticleView({ slug, onBack }: { slug: string; onBack: () => void }) {
  const article = useAsync<{ article?: KnowledgeArticle }>(() => getKnowledgeBySlug(slug), [slug]);

  const toast = useToast();
  const [exporting,setExporting] = useState(false);
  useEffect(() => {
    const refresh = () => article.reload();
    window.addEventListener("bpulse:workspace",refresh);
    return () => window.removeEventListener("bpulse:workspace",refresh);
  }, [article.reload]);

  async function download() {
    setExporting(true);
    try {
      // Fetch again so a revoked participant or withdrawn article cannot
      // be exported from the copy currently on screen.
      const {article: current} = await getKnowledgeBySlug(slug);
      if (!current || current.status !== "published" || current.id !== article.data?.article?.id) {
        throw new Error("Article unavailable");
      }
      const text = [current.title, current.summary, current.body,current.technical,current.decision,current.deliverable,current.author_name, current.updated_at]
        .filter(Boolean).join("\n\n");
      const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
      const link = document.createElement("a");
      link.href = url;
      link.download = "guide-" + current.id + ".txt";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url),30000);
    } catch {
      article.reload();
      toast("danger","Could not download this guide","Check your access and try again.");
    } finally { setExporting(false); }
  }

  if (article.loading && !article.data) {
    return (
      <div className="stack stack--lg">
        <Skeleton className="skeleton--title" lines={1} />
        <Card>
          <div className="stack stack--sm">
            <Skeleton lines={6} />
          </div>
        </Card>
      </div>
    );
  }

  if (article.error || !article.data?.article) {
    return (
      <>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <Icon name="arrowLeft" size={15} />
          Knowledge
        </Button>
        <Card className="page-notice">
          <EmptyState
            icon={<Icon name="alert" size={18} />}
            title="Could not open this article"
            body={article.error || "It may have been unpublished."}
            action={
              <Button variant="secondary" size="sm" onClick={onBack}>
                Back to knowledge
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const entry = article.data.article;

  return (
    <article className="article">
      <Button variant="ghost" size="sm" className="back-link" onClick={onBack}>
        <Icon name="arrowLeft" size={15} />
        Knowledge
      </Button>

      <header className="article__head">
        <div className="cluster" style={{ gap: 8 }}>
          <Badge tone="neutral">{entry.category_title || "Knowledge"}</Badge>
          <span className="muted">{entry.reading_minutes} min read</span>
          <Button variant="secondary" size="sm" loading={exporting} onClick={() => void download()}>Download guide</Button>
        </div>
        <h1 className="article__title">{entry.title}</h1>
        {entry.summary ? <p className="article__lede">{entry.summary}</p> : null}
        <p className="article__byline">
          {entry.author_name || "Studio"} · updated {shortDate(entry.updated_at)}
        </p>
      </header>

      <div className="prose article__body">
        {entry.body.split(/\n{2,}/).map((paragraph, index) => {
          const heading = paragraph.match(/^\*\*(.+)\*\*$/);
          if (heading?.[1]) {
            return <h3 key={index}>{heading[1]}</h3>;
          }
          return <p key={index}>{paragraph}</p>;
        })}
      </div>
      {entry.technical && <details><summary>Technical detail</summary><p>{entry.technical}</p></details>}
      {entry.decision && <p>Related decision · {entry.decision}</p>}
      {entry.deliverable && <p>Related delivery · {entry.deliverable}</p>}
    </article>
  );
}
