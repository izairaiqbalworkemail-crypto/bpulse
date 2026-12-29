import { useEffect, useState } from "react";

import {
  getProjectsById,
  getProjectsByIdMembers,
  getProjectsByIdUpdates,
  type ProjectDetail,
  type ProjectMember,
  type ProjectSummary,
  type ProjectUpdate,
} from "@api";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  humanize,
  Icon,
  PageHeader,
  ProgressBar,
  SectionHeader,
  Skeleton,
  absoluteTime,
  relativeTime,
  toneForStatus,
  useAsync,
} from "@ui";

import { DecisionsSection, DeliverablesSection } from "./Delivery";
import { DocumentsSection, HandoverSection, JournalEntry, groupByWeek } from "./Workroom";

export function Projects({
  projects,
  onReload,
  openId: requestedId,
  focusDeliverableId,
  focusVersionId,
  focusDocumentId,
  onOpenConsumed,
}: {
  projects: ProjectSummary[];
  onReload: () => void;
  openId?: string | null;
  focusDeliverableId?: string | null;
  focusVersionId?: string | null;
  focusDocumentId?: string | null;
  onOpenConsumed?: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  // A deep link (Today's review spotlight) opens the named project once.
  useEffect(() => {
    if (requestedId) {
      setOpenId(requestedId);
      onOpenConsumed?.();
    }
  }, [requestedId, onOpenConsumed]);

  if (openId) {
    return (
      <ProjectDetailView
        id={openId}
        focusDeliverableId={focusDeliverableId}
        focusVersionId={focusVersionId}
        focusDocumentId={focusDocumentId}
        onBack={() => setOpenId(null)}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Projects"
        title="Your projects"
        description="Stage, health and progress. A milestone counts only when the studio has published it."
        actions={
          <Button variant="secondary" onClick={onReload}>
            Refresh
          </Button>
        }
      />

      {projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Icon name="projects" size={18} />}
            title="No project is visible yet"
            body="When the studio starts work, the project appears here with its roadmap, updates and deliveries."
          />
        </Card>
      ) : (
        <div className="project-list">
          {projects.map((project) => (
            <ProjectRow key={project.id} project={project} onOpen={() => setOpenId(project.id)} />
          ))}
        </div>
      )}
    </>
  );
}

function ProjectRow({ project, onOpen }: { project: ProjectSummary; onOpen: () => void }) {
  const total = project.milestones_total ?? 0;
  const done = project.milestones_done ?? 0;
  const percent = total > 0 ? (done / total) * 100 : 0;

  return (
    <Card as="article" className="project-row" interactive padded>
      <div className="project-row__head">
        <div className="project-row__identity">
          <h2 className="project-row__name">{project.name}</h2>
          <p className="project-row__ref mono">{project.reference}</p>
        </div>
        <div className="cluster" style={{ gap: 6 }}>
          <Badge tone={toneForStatus(project.health)} dot>
            {humanize(project.health)}
          </Badge>
          <Badge tone="neutral">{humanize(project.stage)}</Badge>
        </div>
      </div>

      {project.summary ? <p className="project-row__summary">{project.summary}</p> : null}

      <div className="project-row__progress">
        <ProgressBar
          value={percent}
          label={`${project.name}: ${done} of ${total} milestones complete`}
          tone={project.health === "at_risk" || project.health === "blocked" ? "amber" : "blue"}
        />
        <span className="project-row__count tabular">
          {done}/{total} milestones
        </span>
      </div>

      <div className="project-row__foot">
        <span className="muted">
          {total === 0
            ? "No milestones published yet."
            : total - done === 0
              ? "All milestones complete."
              : `${total - done} still open.`}
        </span>
        <Button variant="ghost" size="sm" onClick={onOpen}>
          Open project
          <Icon name="arrowRight" size={14} />
        </Button>
      </div>
    </Card>
  );
}

function ProjectDetailView({
  id,
  focusDeliverableId,
  focusVersionId,
  focusDocumentId,
  onBack,
}: {
  id: string;
  focusDeliverableId?: string | null;
  focusVersionId?: string | null;
  focusDocumentId?: string | null;
  onBack: () => void;
}) {
  const detail = useAsync<ProjectDetail>(() => getProjectsById(id), [id]);
  const updates = useAsync<ProjectUpdate[]>(async () => {
    const page = await getProjectsByIdUpdates(id);
    return page.updates ?? [];
  }, [id]);
  const members = useAsync<ProjectMember[]>(async () => {
    const page = await getProjectsByIdMembers(id);
    return page.members ?? [];
  }, [id]);

  useEffect(() => {
    const onLive = () => {
      detail.reload();
      updates.reload();
      members.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [detail, updates, members]);

  const project = detail.data?.project;
  const milestones = detail.data?.milestones ?? [];
  const done = milestones.filter((milestone) => milestone.status === "completed").length;
  const percent = milestones.length > 0 ? (done / milestones.length) * 100 : 0;

  if (detail.loading) {
    return (
      <div className="stack stack--lg">
        <Skeleton className="skeleton--title" lines={1} />
        <Card>
          <div className="stack stack--sm">
            <Skeleton lines={3} />
          </div>
        </Card>
      </div>
    );
  }

  if (detail.error || !project) {
    return (
      <>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <Icon name="arrowLeft" size={15} />
          All projects
        </Button>
        <Card className="page-notice">
          <EmptyState
            icon={<Icon name="alert" size={18} />}
            title="Could not open this project"
            body={detail.error || "It may have been closed or your access may have changed."}
            action={
              <Button variant="secondary" size="sm" onClick={onBack}>
                Back to projects
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <Button variant="ghost" size="sm" className="back-link" onClick={onBack}>
        <Icon name="arrowLeft" size={15} />
        All projects
      </Button>

      <PageHeader
        eyebrow={project.reference}
        title={project.name}
        description={project.summary || undefined}
        meta={
          <>
            <Badge tone={toneForStatus(project.health)} dot>
              {humanize(project.health)}
            </Badge>
            <Badge tone="neutral">{humanize(project.stage)}</Badge>
            <span className="muted">
              {done} of {milestones.length} milestones complete
            </span>
          </>
        }
        actions={
          <Button variant="secondary" onClick={() => void detail.reload()}>
            Refresh
          </Button>
        }
      />

      <div className="detail-grid">
        <div className="stack stack--lg">
          <section>
            <SectionHeader
              title="Roadmap"
              description="A date marked as an estimate is a forecast, not a commitment."
            />
            <Card padded={false}>
              <div className="progress-block">
                <ProgressBar
                  value={percent}
                  label={`${done} of ${milestones.length} milestones complete`}
                  tone={project.health === "at_risk" || project.health === "blocked" ? "amber" : "blue"}
                />
              </div>
              {milestones.length === 0 ? (
                <EmptyState title="No milestones published" body="The studio has not published a roadmap for this project yet." />
              ) : (
                <ol className="timeline">
                  {milestones.map((milestone) => (
                    <li key={milestone.id} className={`timeline__item timeline__item--${milestone.status}`}>
                      <span className="timeline__marker" aria-hidden="true">
                        {milestone.status === "completed" ? <Icon name="check" size={11} /> : null}
                      </span>
                      <div className="timeline__body">
                        <p className="timeline__title">{milestone.title}</p>
                        <p className="timeline__meta">
                          {milestone.target_at
                            ? new Date(milestone.target_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "No date published"}
                          {milestone.is_estimate ? " · estimate" : ""}
                          {milestone.completed_at ? ` · completed ${relativeTime(milestone.completed_at)}` : ""}
                        </p>
                      </div>
                      <Badge tone={toneForStatus(milestone.status)}>{humanize(milestone.status)}</Badge>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </section>

          <DeliverablesSection
            projectId={id}
            focusId={focusDeliverableId}
            focusVersionId={focusVersionId}
          />

          <section>
            <SectionHeader
              title="Journal"
              description="How your product is being built: what changed, why, and what you can try. Corrections are new entries."
            />
            {updates.loading ? (
              <Card>
                <div className="stack stack--sm">
                  <Skeleton lines={3} />
                </div>
              </Card>
            ) : (updates.data ?? []).length === 0 ? (
              <Card>
                <EmptyState title="No entries yet" body="When the studio publishes progress, the story starts here." />
              </Card>
            ) : (
              <div className="journal">
                {groupByWeek(updates.data ?? []).map((week) => (
                  <div key={week.label} className="journal-week">
                    <p className="journal-week__label">
                      {week.label}
                      <span className="journal-week__count tabular">
                        {week.entries.length} {week.entries.length === 1 ? "entry" : "entries"}
                      </span>
                    </p>
                    <Card padded={false}>
                      {week.entries.map((update) => (
                        <JournalEntry key={update.id} update={update} />
                      ))}
                    </Card>
                  </div>
                ))}
              </div>
            )}
          </section>

          <DocumentsSection projectId={id} focusId={focusDocumentId} />

          <DecisionsSection projectId={id} />

          <HandoverSection projectId={id} />
        </div>

        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Team" description="People with access to this project." />
            <Card padded={false}>
              {(members.data ?? []).length === 0 ? (
                <EmptyState title="No team published" body="Access is granted per person, per project." />
              ) : (
                <ul className="notice-list">
                  {(members.data ?? []).map((member) => (
                    <li key={member.user_id} className="notice-list__item">
                      <Avatar name={member.name || member.email} size="sm" />
                      <div className="notice-list__text">
                        <p className="notice-list__title">{member.name || member.email}</p>
                        <p className="notice-list__meta">
                          {humanize(member.role)}
                          {member.visibility === "internal" ? " · internal" : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader title="Project record" />
            <Card>
              <dl className="kv">
                <div className="kv__row">
                  <dt className="kv__label">Reference</dt>
                  <dd className="kv__value mono">{project.reference}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Stage</dt>
                  <dd className="kv__value">{humanize(project.stage)}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Health</dt>
                  <dd className="kv__value">{humanize(project.health)}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Milestones</dt>
                  <dd className="kv__value tabular">
                    {done} of {milestones.length}
                  </dd>
                </div>
              </dl>
            </Card>
          </section>
        </div>
      </div>
    </>
  );
}
