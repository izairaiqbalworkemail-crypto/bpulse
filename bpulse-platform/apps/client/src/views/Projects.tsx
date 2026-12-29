import { useEffect, useState } from "react";

import {
  getConversations,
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

import { Knowledge } from "./Knowledge";
import { DecisionsSection, DeliverablesSection } from "./Delivery";
import { DocumentsSection, HandoverSection, JournalEntry, groupByWeek } from "./Workroom";

export function Projects({
  projects,
  onOpenHref,
  onReload,
  openId: requestedId,
  focusDeliverableId,
  focusVersionId,
  focusDocumentId,
  onOpenConsumed,
}: {
  projects: ProjectSummary[];
  onOpenHref: (href: string) => void;
  onReload: () => void;
  openId?: string | null;
  focusDeliverableId?: string | null;
  focusVersionId?: string | null;
  focusDocumentId?: string | null;
  onOpenConsumed?: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  const [linked, setLinked] = useState(false);

  // A deep link (Today's review spotlight) opens the named project once.
  useEffect(() => {
    if (requestedId) {
      setLinked(true);
      setOpenId(requestedId);
      onOpenConsumed?.();
    }
  }, [requestedId, onOpenConsumed]);

  if (openId) {
    return (
      <ProjectDetailView
        key={openId}
        id={openId}
        onOpenHref={onOpenHref}
        requested={linked || requestedId === openId}
        focusDeliverableId={linked ? focusDeliverableId : null}
        focusVersionId={linked ? focusVersionId : null}
        focusDocumentId={linked ? focusDocumentId : null}
        onBack={() => { setLinked(false); setOpenId(null); }}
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

const sections = ["Overview", "Roadmap", "Activity", "Deliverables", "Decisions", "Knowledge", "Documents"] as const;
type RoomSection = typeof sections[number];

function ProjectDetailView({
  onOpenHref,
  requested,
  id,
  focusDeliverableId,
  focusVersionId,
  focusDocumentId,
  onBack,
}: {
  id: string;
  onOpenHref: (href: string) => void;
  requested: boolean;
  focusDeliverableId?: string | null;
  focusVersionId?: string | null;
  focusDocumentId?: string | null;
  onBack: () => void;
}) {
  const destination = focusDeliverableId ? "Deliverables" : focusDocumentId ? "Documents" : "Overview";
  const [section, setSection] = useState<RoomSection>(requested ? destination : "Overview");
  useEffect(() => {
    if (requested) setSection(destination);
  }, [requested, destination]);

  const threads = useAsync(async () => {
    const page = await getConversations();
    return (page.conversations ?? []).filter(thread => thread.project_id === id);
  }, [id]);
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
      threads.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [detail, updates, members, threads]);

  const project = detail.data?.project;
  const milestones = detail.data?.milestones ?? [];
  const done = milestones.filter((milestone) => milestone.status === "completed").length;
  const percent = milestones.length > 0 ? (done / milestones.length) * 100 : 0;

  const recent = updates.data?.[0];
  const active = milestones.filter(m => m.status !== "completed");
  const next = active.find(m => m.status === "in_progress") ?? active[0];
  const delays = active.filter(m => m.reason || m.status === "deferred" || (m.target_at && !m.is_estimate && m.target_at.slice(0,10) < new Date().toISOString().slice(0,10)));

  if (detail.loading && !detail.data) {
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
        eyebrow={`Product Room · ${project.reference}`}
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

      <nav className="room-nav" aria-label="Product Room">
        {sections.map(item => (
          <button key={item} type="button" aria-current={section === item ? "page" : undefined} onClick={() => setSection(item)}>
            {item}
          </button>
        ))}
      </nav>
      <div className="detail-grid room-content">
        <div className="stack stack--lg">
          {section === "Overview" && <>
            <section>
              <SectionHeader title="Up next" action={<Button variant="ghost" size="sm" onClick={() => setSection("Roadmap")}>Roadmap <Icon name="arrowRight" size={14} /></Button>} />
              {next ? <Card className="room-next">
                <Badge tone={toneForStatus(next.status)}>{humanize(next.status)}</Badge>
                <h3>{next.title}</h3>
                {next.objective && <p>{next.objective}</p>}
                <p className="muted">{next.owner ?? "Unassigned"} · {next.target_at ? `${next.is_estimate ? "Proposed" : "Confirmed"} ${next.target_at.slice(0, 10)}` : "Date pending"}</p>
                <ProgressBar value={percent} label={`${done} of ${milestones.length} milestones complete`} />
              </Card> : <Card><EmptyState title={done ? "All published milestones complete" : "The roadmap is being prepared"} /></Card>}
            </section>
            {delays.length > 0 && <section>
              <SectionHeader title="Schedule changes" />
              {delays.map(item => <Card key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.reason || (item.status === "deferred" ? "Deferred" : "Past the confirmed date")}</p>
                <p className="muted">{item.recovery || "Recovery plan pending"}</p>
              </Card>)}
            </section>}
            <section>
              <SectionHeader title="Latest activity" action={<Button variant="ghost" size="sm" onClick={() => setSection("Activity")}>Journal <Icon name="arrowRight" size={14} /></Button>} />
              {updates.error ? <p role="alert">{updates.error}</p> : recent ?
                <Card><JournalEntry update={recent} /></Card> : <Card>{updates.loading ? "Loading updates…" : "No published updates yet."}</Card>}
            </section>
            <HandoverSection projectId={id} />
          </>}
          {section === "Roadmap" && <section>
            <SectionHeader
              title="Roadmap"
              description="Proposed dates are estimates. Confirmed dates are commitments."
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
                                timeZone: "UTC",
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "No date published"}
                          {milestone.target_at && (milestone.is_estimate ? " · proposed" : " · confirmed")}
                          {milestone.completed_at ? ` · completed ${relativeTime(milestone.completed_at)}` : ""}
                        </p>
                        {milestone.objective && <p>{milestone.objective}</p>}
                        <p className="muted">{milestone.owner ?? "Unassigned"}{milestone.dependency && ` · Depends on ${milestone.dependency}`}</p>
                        {milestone.criteria && <p><strong>Acceptance</strong> {milestone.criteria}</p>}
                        {milestone.evidence && <p><strong>Evidence</strong> {milestone.evidence}</p>}
                        {milestone.reason && <p><strong>Revised from {milestone.previous_at?.slice(0,10)}</strong> · {milestone.reason}</p>}
                        {milestone.recovery && <p><strong>Recovery</strong> {milestone.recovery}</p>}
                        {Boolean(milestone.history?.length) && <details>
                          <summary>Change history</summary>
                          {milestone.history?.map(change => <p key={change.revision}>
                            {change.changed_at?.slice(0,10)} · {change.title} · {humanize(change.status ?? "")}
                            {change.target_at && ` · ${change.is_estimate ? "Proposed" : "Confirmed"} ${change.target_at.slice(0,10)}`}
                            {change.evidence && ` · ${change.evidence}`}
                          </p>)}
                        </details>}
                      </div>
                      <Badge tone={toneForStatus(milestone.status)}>{humanize(milestone.status)}</Badge>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </section>}

          {section === "Deliverables" && <DeliverablesSection
            projectId={id}
            focusId={focusDeliverableId}
            focusVersionId={focusVersionId}
          />}

          {section === "Activity" && <section>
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
          </section>}
          {section === "Documents" && <DocumentsSection projectId={id} focusId={focusDocumentId} />}
          {section === "Decisions" && <DecisionsSection projectId={id} />}
          {section === "Knowledge" && <Knowledge projectId={id} />}
        </div>
        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Project conversations" />
            <Card padded={false}>
              {threads.error ? <p role="alert">{threads.error}</p> : threads.data?.length ?
                threads.data.map(thread => (
                  <button key={thread.id} className="room-thread" onClick={() => onOpenHref("/inbox/" + thread.id)}>
                    <strong>{thread.topic || "Project conversation"}</strong>
                    {thread.unread ? <Badge tone="blue">{thread.unread} unread</Badge> : null}
                    <span>{thread.last_message_preview}</span>
                  </button>
                )) : <EmptyState title={threads.loading ? "Loading discussions…" : "No project conversations yet"} />}
            </Card>
          </section>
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


        </div>
      </div>
    </>
  );
}
