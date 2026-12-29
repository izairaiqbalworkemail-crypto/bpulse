import { Briefs } from "./Brief";
import { useEffect, useState } from "react";



import {
  ApiError,
  getConversations,
  getWorkspaceNotifications,
  postWorkspaceNotificationsByIdRead,
  type Notification,
  type Overview,
  type ProjectSummary,
} from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  humanize,
  Icon,
  PageHeader,
  ProgressBar,
  relativeTime,
  SectionHeader,
  Skeleton,
  toneForStatus,
  useAsync,
} from "@ui";

import type { View } from "../App";

export function Today({
  overview,
  projects,
  onNavigate,
  onOpenProject,
  onOpenHref,
  onReload,
}: {
  overview: Overview | null;
  projects: ProjectSummary[];
  onNavigate: (view: View) => void;
  onOpenProject: (projectId: string, deliverableId?: string, documentId?: string, versionId?: string) => void;
  onOpenHref?: (href: string | undefined) => void;
  onReload: () => void;
}) {
  const notifications = useAsync(async () => {
    const page = await getWorkspaceNotifications();
    return page.notifications ?? [];
  }, []);

  const conversations = useAsync(async () => {
    const page = await getConversations();
    return page.conversations ?? [];
  }, []);

  useEffect(() => {
    const onLive = () => {
      notifications.reload();
      conversations.reload();
      onReload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [notifications, conversations, onReload]);

  const active = projects.filter((project) => project.stage === "active" || project.stage === "scoping");
  const needsYou = (notifications.data ?? []).filter((item) => !item.read).slice(0, 5);

  const since = overview?.previous_seen_at ?? null;
  const changed = since
    ? {
        updates: (overview?.recent_updates ?? []).filter(
          (update) => update.published_at && new Date(update.published_at) > new Date(since),
        ).length,
        messages: overview?.unread_conversations ?? 0,
        notifications: (notifications.data ?? []).filter(
          (item) => new Date(item.created_at ?? 0) > new Date(since),
        ).length,
      }
    : null;
  const changedTotal = changed ? changed.updates + changed.messages + changed.notifications : 0;

  // Until the overview exists, hold the page with a stable skeleton: the
  // brief bar and spotlight otherwise mount above the grid after data
  // arrives and shove everything down (measured CLS 0.33).
  if (!overview) {
    return (
      <>
        <PageHeader eyebrow="Today" title="Where your product stands" />
        <div className="stack stack--lg" aria-busy="true">
          <Card>
            <Skeleton lines={2} />
          </Card>
          <Card>
            <Skeleton lines={4} />
          </Card>
        </div>
      </>
    );
  }

  const markRead = async (id: string) => {
    notifications.setData((current) =>
      (current ?? []).map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
    await postWorkspaceNotificationsByIdRead(id).catch(() => undefined);
  };

  return (
    <>
      <PageHeader
        eyebrow="Today"
        title="Where your product stands"
        description={
          projects.length === 0
            ? "Your workspace is ready. Nothing here is estimated."
            : `${projects.length} project${projects.length === 1 ? "" : "s"}, ${
                overview?.milestones ?? 0
              } milestone${overview?.milestones === 1 ? "" : "s"} still open.`
        }
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={onReload}>
              Refresh
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onNavigate("inbox")}>
              <Icon name="inbox" size={14} />
              Inbox
            </Button>
            <Button variant="primary" size="sm" onClick={() => onNavigate("projects")} arrow>
              Projects
            </Button>
          </>
        }
      />

      <Briefs />
      {since && changed ? (
        <div className="today-brief">
          <div className="today-brief__row">
            <span className="today-brief__label">
              <Icon name="clock" size={14} />
              Since you were last here {relativeTime(since)}
            </span>
            {changedTotal === 0 ? (
              <span className="today-brief__empty">Nothing has changed.</span>
            ) : (
              <span className="today-brief__badges">
                {changed.updates > 0 ? <Badge tone="blue">{changed.updates} update{changed.updates === 1 ? "" : "s"}</Badge> : null}
                {changed.messages > 0 ? <Badge tone="violet">{changed.messages} unread conversation{changed.messages === 1 ? "" : "s"}</Badge> : null}
                {changed.notifications > 0 ? <Badge tone="neutral">{changed.notifications} notice{changed.notifications === 1 ? "" : "s"}</Badge> : null}
              </span>
            )}
          </div>
        </div>
      ) : null}

      {overview?.next_review ? (
        <Card as="section" className="today-spotlight" padded>
          <div className="today-spotlight__row">
            <span className="today-spotlight__icon" aria-hidden="true">
              <Icon name="delivery" size={18} />
            </span>
            <div className="today-spotlight__text">
              <p className="today-spotlight__title">
                {(overview.open_reviews ?? 0) > 1
                  ? `${overview.open_reviews} deliveries are waiting for your review`
                  : "A delivery is waiting for your review"}
              </p>
              <p className="today-spotlight__body">
                “{overview.next_review.title}” (version {overview.next_review.number}) on{" "}
                {overview.next_review.project_name} is ready. Preview it, try the demonstration,
                then approve it or ask for changes — nothing moves on without you.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenProject(overview.next_review!.project_id, overview.next_review!.deliverable_id, undefined, overview.next_review!.version_id)}
              arrow
            >
              Review now
            </Button>
          </div>
        </Card>
      ) : null}

      {notifications.error ? <p className="notice notice--warn today-error">{notifications.error}</p> : null}

      <div className="today-grid">
        <div className="stack stack--lg">
          <section>
            <SectionHeader
              title="Active work"
              description="Stage and health come from the studio. Progress counts published milestones only."
              action={
                active.length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => onNavigate("projects")}>
                    All projects
                  </Button>
                ) : null
              }
            />
            {projects.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Icon name="projects" size={18} />}
                  title="No project is visible yet"
                  body="When the studio starts work, the project appears here with its roadmap, updates and deliveries. Nothing is shown before it is real."
                />
              </Card>
            ) : (
              <div className="stack">
                {active.length === 0 ? (
                  <Card>
                    <p className="muted">No project is currently active.</p>
                  </Card>
                ) : (
                  active.map((project) => (
                    <ProjectCard key={project.id} project={project} onOpen={() => onOpenProject(project.id)} />
                  ))
                )}
              </div>
            )}
          </section>

          <section>
            <SectionHeader
              title="Latest updates"
              description="The studio's written record of what changed, newest first."
              action={
                (overview?.recent_updates ?? []).length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => onNavigate("projects")}>
                    All updates
                  </Button>
                ) : null
              }
            />
            <Card padded={false}>
              {(overview?.recent_updates ?? []).length === 0 ? (
                <EmptyState
                  icon={<Icon name="sparkle" size={18} />}
                  title="No updates published yet"
                  body="When the studio publishes progress against a project, it appears here with an author and a time."
                />
              ) : (
                <ol className="feed">
                  {(overview?.recent_updates ?? []).map((update) => (
                    <li key={update.id} className="feed__item">
                      <span className="feed__dot" aria-hidden="true" />
                      <div className="feed__body">
                        <p className="feed__title">{update.title}</p>
                        <p className="feed__summary">{update.summary}</p>
                        <p className="feed__meta">
                          <span>{update.project_name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{update.author_name || "Studio"}</span>
                          <span aria-hidden="true">·</span>
                          <span>{relativeTime(update.published_at)}</span>
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </section>
        </div>

        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Needs you" description="Unread notices, oldest first." />
            <Card padded={false}>
              {notifications.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                  <Skeleton lines={2} />
                </div>
              ) : needsYou.length === 0 ? (
                <EmptyState
                  icon={<Icon name="check" size={18} />}
                  title="Nothing needs you"
                  body="Every notice in your workspace has been read."
                />
              ) : (
                <ul className="notice-list">
                  {needsYou.map((item) => (
                    <li key={item.id} className="notice-list__item">
                      <button
                        type="button"
                        className="notice-list__text notice-list__open"
                        onClick={() => {
                          void markRead(item.id);
                          if (onOpenHref) onOpenHref(item.href ?? undefined);
                          else {
                            const projectId = item.href?.match(/\/projects\/([0-9a-f-]+)/i)?.[1];
                            if (projectId) onOpenProject(projectId);
                            else if (item.href?.includes("/inbox")) onNavigate("inbox");
                          }
                        }}
                      >
                        <p className="notice-list__title">{item.title}</p>
                        {item.body ? <p className="notice-list__body">{item.body}</p> : null}
                        <p className="notice-list__meta">{relativeTime(item.created_at)}</p>
                      </button>
                      <Button variant="ghost" size="sm" className="row-action" onClick={() => void markRead(item.id)}>
                        Mark read
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader title="Upcoming milestones" description="Next dated work across your projects." />
            <Card padded={false}>
              {(overview?.upcoming_milestones ?? []).length === 0 ? (
                <EmptyState title="Nothing scheduled" body="No milestone is currently planned or in progress." />
              ) : (
                <ul className="notice-list">
                  {(overview?.upcoming_milestones ?? []).map((milestone) => (
                    <li key={milestone.id} className="notice-list__item">
                      <div className="notice-list__text">
                        <p className="notice-list__title">{milestone.title}</p>
                        <p className="notice-list__meta">
                          {milestone.project_name}
                          {milestone.target_at ? ` · ${formatDay(milestone.target_at)}` : " · no date"}
                          {milestone.is_estimate ? " · estimate" : ""}
                        </p>
                      </div>
                      <Badge tone={toneForStatus(milestone.status)} dot>
                        {humanize(milestone.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader
              title="Important conversations"
              description="Your most recent threads."
              action={
                <Button variant="ghost" size="sm" onClick={() => onNavigate("inbox")}>
                  Inbox
                </Button>
              }
            />
            <Card padded={false}>
              {conversations.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                </div>
              ) : (conversations.data ?? []).length === 0 ? (
                <EmptyState
                  icon={<Icon name="inbox" size={18} />}
                  title="No conversations yet"
                  body="When the studio replies to a request, the thread appears here."
                />
              ) : (
                <ul className="notice-list">
                  {(conversations.data ?? []).slice(0, 3).map((conversation) => (
                    <li key={conversation.id} className="notice-list__item">
                      <div className="notice-list__text">
                        <p className="notice-list__title">
                          {conversation.topic || "Project conversation"}
                          {conversation.unread ? <span className="unread-pip" role="img" aria-label="unread" /> : null}
                        </p>
                        <p className="notice-list__body">{conversation.last_message_preview || "No messages yet."}</p>
                        <p className="notice-list__meta">
                          {conversation.last_message_author ? `${conversation.last_message_author} · ` : ""}
                          {relativeTime(conversation.last_message_at)}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => onNavigate("inbox")}>
                        Open
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>
      </div>
    </>
  );
}

function ProjectCard({ project, onOpen }: { project: ProjectSummary; onOpen: () => void }) {
  const total = project.milestones_total ?? 0;
  const done = project.milestones_done ?? 0;
  const percent = total > 0 ? (done / total) * 100 : 0;

  return (
    <Card as="article" className="project-card" interactive>
      <div className="project-card__head">
        <div className="project-card__identity">
          <p className="project-card__name">{project.name}</p>
          <p className="project-card__ref mono">{project.reference}</p>
        </div>
        <div className="cluster" style={{ gap: 6 }}>
          <Badge tone={toneForStatus(project.health)} dot>
            {humanize(project.health)}
          </Badge>
          <Badge tone="neutral">{humanize(project.stage)}</Badge>
        </div>
      </div>

      {project.summary ? <p className="project-card__summary">{project.summary}</p> : null}

      <div className="project-card__progress">
        <ProgressBar
          value={percent}
          label={`${project.name}: ${done} of ${total} milestones complete`}
          tone={project.health === "at_risk" || project.health === "blocked" ? "amber" : "blue"}
        />
        <span className="project-card__count tabular">
          {done}/{total}
        </span>
      </div>

      <div className="project-card__foot">
        <span className="muted">
          {total === 0 ? "No milestones published" : `${total - done} still open`}
        </span>
        <Button variant="ghost" size="sm" onClick={onOpen}>
          Open
          <Icon name="arrowRight" size={14} />
        </Button>
      </div>
    </Card>
  );
}

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export type { Notification };
