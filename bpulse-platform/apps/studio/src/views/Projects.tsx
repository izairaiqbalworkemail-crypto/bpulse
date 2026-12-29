import { useEffect, useState } from "react";

import {
  ApiError,
  getAdminProjectsById,
  getProjectsById,
  getEnquiries,
  getProjects,
  postAdminProjects,
  postAdminProjectsByIdMembers,
  postAdminProjectsByIdUpdates,
  updateProjectStatus,
  type AdminProjectDetail,
  type ProjectMember,
  postAdminProjectsByIdMembersByUserIdRevoke,
  type Enquiry,
  type Milestone,
  type ProjectSummary,
} from "@api";

import { MilestoneEditor } from "./MilestoneEditor";
import { DecisionsPanel, DeliverablesPanel } from "./DeliveryPanel";
import { DocumentsPanel, HandoverPanel } from "./WorkroomPanels";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Icon,
  Input,
  PageHeader,
  ProgressBar,
  SearchInput,
  SectionHeader,
  Select,
  Skeleton,
  Textarea,
  absoluteTime,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
  useToast,
} from "@ui";

export function Projects({
  founder,canManage,canInvite,
  orgId,
  openId: requestedId,
  onOpenConsumed,
}: {
  orgId: string;
  founder:boolean;canManage:boolean;canInvite:boolean;
  openId?: string | null;
  onOpenConsumed?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (requestedId) {
      setOpenId(requestedId);
      onOpenConsumed?.();
    }
  }, [requestedId, onOpenConsumed]);

  const projects = useAsync<ProjectSummary[]>(
    async () => {
      const page = await getProjects({ query: orgId ? { org: orgId } : {} });
      return page.projects ?? [];
    },
    [orgId],
  );

  useEffect(() => {
    const onLive = () => {
      void projects.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [projects]);

  if (openId) {
    return <ProjectDetail canManage={canManage} canInvite={canInvite} id={openId} orgId={orgId} onBack={() => setOpenId(null)} />;
  }

  const visible = (projects.data ?? []).filter((project) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      project.name.toLowerCase().includes(term) ||
      project.reference.toLowerCase().includes(term)
    );
  });

  return (
    <>
      <PageHeader
        eyebrow="Work"
        title="Projects"
        description="Every project in this organization, with its stage, health and milestone progress."
        actions={canManage &&
          <Button variant="primary" onClick={() => setCreateOpen(true)} arrow disabled={!orgId}>
            New project
          </Button>
        }
      />

      <div className="clients-bar">
        <SearchInput
          label="Search projects"
          placeholder="Search name or reference"
          value={query}
          onChange={setQuery}
          className="clients-bar__search"
        />
        <Badge tone="neutral">
          {visible.length} project{visible.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <Card padded={false}>
        {projects.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
            <Skeleton lines={2} />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Icon name="projects" size={18} />}
            title={query ? "No project matches" : "No projects yet"}
            body={query ? "Try a different search." : "Start a project from an enquiry when the work is agreed."}
            action={
              !query && canManage ? (
                <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
                  Start a project
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap" tabIndex={0} aria-label="Projects">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">Stage</th>
                  <th scope="col">Health</th>
                  <th scope="col">Milestones</th>
                  <th scope="col" className="table__end">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((project) => {
                  const total = project.milestones_total ?? 0;
                  const done = project.milestones_done ?? 0;
                  return (
                    <tr key={project.id}>
                      <td>
                        <span className="table__primary">{project.name}</span>
                        <span className="table__secondary mono">{project.reference}</span>
                      </td>
                      <td>
                        <Badge tone="neutral">{humanize(project.stage)}</Badge>
                      </td>
                      <td>
                        <Badge tone={toneForStatus(project.health)} dot>
                          {humanize(project.health)}
                        </Badge>
                      </td>
                      <td style={{ minWidth: 120 }}>
                        <div className="cell-progress">
                          <ProgressBar
                            value={total > 0 ? (done / total) * 100 : 0}
                            label={`${project.name}: ${done} of ${total} milestones complete`}
                            tone={project.health === "at_risk" || project.health === "blocked" ? "amber" : "blue"}
                          />
                          <span className="tabular muted">
                            {done}/{total}
                          </span>
                        </div>
                      </td>
                      <td className="table__end">
                        <Button variant="ghost" size="sm" onClick={() => setOpenId(project.id)}>
                          Open
                          <Icon name="arrowRight" size={13} />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CreateProjectDialog founder={founder}
        open={createOpen}
        orgId={orgId}
        onDismiss={() => setCreateOpen(false)}
        onDone={(project) => {
          setCreateOpen(false);
          void projects.reload();
          setOpenId(project.id);
        }}
      />
    </>
  );
}

function ProjectDetail({ id, orgId, onBack,canManage,canInvite }: {canManage:boolean;canInvite:boolean; id: string; orgId: string; onBack: () => void }) {
  const toast = useToast();
  const detail = useAsync<AdminProjectDetail>(
    async () => getAdminProjectsById(id, { query: orgId ? { org: orgId } : {} }),
    [id, orgId],
  );
  const [editing, setEditing] = useState<Milestone | "new" | null>(null);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);

  const [removing,setRemoving] = useState<ProjectMember | null>(null);
  const [revoking,setRevoking] = useState(false);
  const [revokeError,setRevokeError] = useState("");
  async function revoke() {
    if (!removing || revoking) return;
    setRevoking(true);
    try {
      await postAdminProjectsByIdMembersByUserIdRevoke(id,removing.user_id,{query:{org:orgId}});
      setRemoving(null);
      void detail.reload();
      toast("success","Project access removed");
    } catch (err) {
      setRevokeError(err instanceof Error ? err.message : "Could not remove access. Try again.");
    } finally { setRevoking(false); }
  }

  const project = detail.data?.project;
  const members = detail.data?.members ?? [];
  const updates = detail.data?.updates ?? [];

  const milestoneDetail = useAsync<Milestone[]>(async () => {
    const page = await getProjectsById(id, { query: orgId ? { org: orgId } : {} });
    return page.milestones ?? [];
  }, [id, orgId]);
  const milestones = milestoneDetail.data ?? [];

  useEffect(() => {
    const onLive = () => {
      void detail.reload();
      void milestoneDetail.reload();
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [detail, milestoneDetail]);

  return (
    <>
      <Button variant="ghost" size="sm" className="back-link" onClick={onBack}>
        <Icon name="arrowLeft" size={15} />
        All projects
      </Button>

      {(detail.loading && !detail.data) || !project ? (
        <Card>
          <div className="stack stack--sm">
            <Skeleton lines={3} />
          </div>
        </Card>
      ) : (
        <>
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
              </>
            }
            actions={
              <>
                {canManage && <Button variant="secondary" onClick={() => setMemberOpen(true)}>
                  <Icon name="plus" size={14} />
                  Add member
                </Button>}
                <Button variant="primary" onClick={() => setUpdateOpen(true)} arrow>
                  Publish update
                </Button>
              </>
            }
          />

          <div className="detail-grid">
            <div className="stack stack--lg">
              <DeliverablesPanel projectId={id} orgId={orgId} milestones={milestones} />

              <DocumentsPanel projectId={id} orgId={orgId} />

              <section>
                <SectionHeader title="Roadmap" action={
                  <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>Add milestone</Button>
                } />
                {editing && <MilestoneEditor
                  projectId={id}
                  orgId={orgId}
                  current={editing === "new" ? undefined : editing}
                  milestones={milestones}
                  members={members}
                  close={() => setEditing(null)}
                  saved={() => {
                    setEditing(null);
                    milestoneDetail.reload();
                    toast("success", "Milestone published");
                  }}
                />}
                <Card padded={false}>
                  {milestones.length === 0 ? (
                    <EmptyState title="No milestones" body="This project has no roadmap rows yet." />
                  ) : (
                    <ul className="notice-list">
                      {milestones.map((milestone) => (
                        <li key={milestone.id} className="notice-list__item">
                          <div className="notice-list__text">
                            <p className="notice-list__title">{milestone.title}</p>
                            <p className="notice-list__meta">{humanize(milestone.status)}{milestone.owner && ` · ${milestone.owner}`}
                              {milestone.target_at && ` · ${milestone.target_at.slice(0,10)} (${milestone.is_estimate ? "proposed" : "confirmed"})`}
                            </p>
                          </div>
                          <Button size="sm" variant="ghost" aria-label={`Revise ${milestone.title}`} onClick={() => setEditing(milestone)}>
                            Revise
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                {canManage && <div className="row" style={{ gap: 8, marginTop: 12 }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void updateProjectStatus(id, { health: "on_track" }, orgId || undefined)
                        .then(() => {
                          void detail.reload();
                          toast("success", "Marked on track");
                        })
                        .catch((error: unknown) => toast("danger", "Status not updated", error instanceof Error ? error.message : undefined));
                    }}
                  >
                    Mark on track
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void updateProjectStatus(id, { health: "at_risk" }, orgId || undefined)
                        .then(() => {
                          void detail.reload();
                          toast("success", "Marked at risk");
                        })
                        .catch((error: unknown) => toast("danger", "Status not updated", error instanceof Error ? error.message : undefined));
                    }}
                  >
                    Mark at risk
                  </Button>
                </div>}
              </section>

              <section>
                <SectionHeader title="Updates" description="Client-visible notes appear on the customer's Today screen." />
                <Card padded={false}>
                  {updates.length === 0 ? (
                    <EmptyState title="No updates yet" body="Publish the first note when something changes." />
                  ) : (
                    <ol className="feed">
                      {updates.map((update) => (
                        <li key={update.id} className="feed__item">
                          <span className="feed__dot" aria-hidden="true" />
                          <div className="feed__body">
                            <p className="feed__title">
                              {update.title}
                              {!update.client_visible ? <Badge tone="violet">Internal</Badge> : null}
                            </p>
                            <p className="feed__summary">{update.body}</p>
                            <p className="feed__meta">
                              <span>{update.author_name || "Studio"}</span>
                              <span aria-hidden="true">·</span>
                              <span title={absoluteTime(update.published_at)}>
                                {relativeTime(update.published_at)}
                              </span>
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
                <SectionHeader
                  title="Team"
                  action={
                    <Button variant="ghost" size="sm" onClick={() => void detail.reload()}>
                      Refresh
                    </Button>
                  }
                />
                <Card padded={false}>
                  {members.length === 0 ? (
                    <EmptyState title="No members" body="Grant access to a person to add them." />
                  ) : (
                    <ul className="notice-list">
                      {members.map((member) => (
                        <li key={member.user_id} className="notice-list__item">
                          <Avatar name={member.name || member.email} size="sm" />
                          <div className="notice-list__text">
                            <p className="notice-list__title">{member.name || member.email}</p>
                            <p className="notice-list__meta">
                              {humanize(member.role)}
                              {member.visibility === "internal" ? " · internal" : ""}
                            </p>
                            {canManage && <Button variant="ghost" size="sm"
                              aria-label={"Remove access for " + (member.name || member.email)}
                              onClick={() => {setRevokeError("");setRemoving(member);}}>
                              Remove access
                            </Button>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </section>

              <DecisionsPanel projectId={id} orgId={orgId} members={members} milestones={milestones} updates={updates} />

              <HandoverPanel projectId={id} orgId={orgId} />

              <section>
                <SectionHeader title="Record" />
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
                      <dt className="kv__label">Members</dt>
                      <dd className="kv__value tabular">{members.length}</dd>
                    </div>
                    <div className="kv__row">
                      <dt className="kv__label">Updates</dt>
                      <dd className="kv__value tabular">{updates.length}</dd>
                    </div>
                  </dl>
                </Card>
              </section>
            </div>
          </div>
        </>
      )}

      <PublishUpdateDialog
        open={updateOpen}
        projectId={id}
        orgId={orgId}
        milestones={milestones}
        onDismiss={() => setUpdateOpen(false)}
        onDone={() => {
          setUpdateOpen(false);
          void detail.reload();
          toast("success", "Update published");
        }}
      />

      {removing && <Dialog open title="Remove project access?" onDismiss={()=>{if(!revoking)setRemoving(null);}}>
        <div className="stack">
          <p><strong>{removing.name || removing.email}</strong> will lose access to <strong>{project?.name}</strong> and its conversations, reviews and files.</p>
          <p className="muted">If this is their last assignment here, their organization membership will also end. Separate Studio permissions remain in effect.</p>
          {revokeError && <p role="alert">{revokeError}</p>}
          <div className="cluster">
            <Button variant="secondary" disabled={revoking} onClick={()=>setRemoving(null)}>Cancel</Button>
            <Button disabled={revoking} onClick={()=>void revoke()}>Remove access</Button>
          </div>
        </div>
      </Dialog>}

      <AddMemberDialog canInvite={canInvite}
        open={memberOpen}
        projectId={id}
        orgId={orgId}
        onDismiss={() => setMemberOpen(false)}
        onDone={() => {
          setMemberOpen(false);
          void detail.reload();
          toast("success", "Assignment saved", "New members appear after they accept the email invitation.");
        }}
      />
    </>
  );
}

function PublishUpdateDialog({
  open,
  projectId,
  orgId,
  milestones,
  onDismiss,
  onDone,
}: {
  open: boolean;
  projectId: string;
  orgId: string;
  milestones: Milestone[];
  onDismiss: () => void;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [clientVisible, setClientVisible] = useState(true);
  const [why, setWhy] = useState("");
  const [canTest, setCanTest] = useState("");
  const [limitations, setLimitations] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [technical, setTechnical] = useState("");
  const [milestoneId, setMilestoneId] = useState("");
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAdminProjectsByIdUpdates(
        projectId,
        {
          title,
          body,
          client_visible: clientVisible,
          why,
          can_test: canTest,
          limitations,
          next_action: nextAction,
          technical,
          ...(milestoneId ? { milestone_id: milestoneId } : {}),
        },
        { query: orgId ? { org: orgId } : {} },
      );
      setTitle("");
      setBody("");
      setWhy("");
      setCanTest("");
      setLimitations("");
      setNextAction("");
      setTechnical("");
      setMilestoneId("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not publish the update.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Publish an update"
      description="An update is the written record. It cannot be edited after publication."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="publish-update" loading={busy} disabled={!title.trim() || body.trim().length < 10}>
            Publish
          </Button>
        </>
      }
    >
      <form id="publish-update" className="stack" onSubmit={submit}>
        <Field label="Title">
          <Input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What changed" />
        </Field>
        <Field label="What changed" hint="In the client's language. This is the entry's core.">
          <Textarea
            required
            rows={4}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write the update…"
          />
        </Field>
        <Field label="What the client can test" optional hint="A concrete action they can take today.">
          <Textarea rows={2} value={canTest} onChange={(event) => setCanTest(event.target.value)} />
        </Field>
        {milestones.length > 0 ? (
          <Field label="Milestone" optional>
            <Select value={milestoneId} onChange={(event) => setMilestoneId(event.target.value)}>
              <option value="">No milestone</option>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {!more ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setMore(true)}>
            Add why, limitations and next steps
          </Button>
        ) : (
          <>
            <Field label="Why we did this" optional>
              <Textarea rows={2} value={why} onChange={(event) => setWhy(event.target.value)} />
            </Field>
            <Field label="Known limitations" optional hint="What does not work yet. Honesty here builds trust.">
              <Textarea rows={2} value={limitations} onChange={(event) => setLimitations(event.target.value)} />
            </Field>
            <Field label="What happens next" optional>
              <Textarea rows={2} value={nextAction} onChange={(event) => setNextAction(event.target.value)} />
            </Field>
            <Field label="In technical terms" optional hint="For the client's technical readers.">
              <Textarea rows={2} value={technical} onChange={(event) => setTechnical(event.target.value)} />
            </Field>
          </>
        )}
        <label className="check">
          <input
            type="checkbox"
            className="check__box"
            checked={clientVisible}
            onChange={(event) => setClientVisible(event.target.checked)}
          />
          <span className="check__text">
            <span className="check__label">Visible to the client</span>
            <span className="check__hint">Unchecked keeps it internal to the studio.</span>
          </span>
        </label>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}

function AddMemberDialog({
  canInvite,open,
  projectId,
  orgId,
  onDismiss,
  onDone,
}: {
  canInvite:boolean;
  open: boolean;
  projectId: string;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"engineer" | "stakeholder">("stakeholder");
  const [invite, setInvite] = useState(canInvite);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAdminProjectsByIdMembers(
        projectId,
        { email, name, role, invite:canInvite && invite },
        { query: orgId ? { org: orgId } : {} },
      );
      setEmail("");
      setName("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not grant access.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Grant project access"
      description="Current members receive access immediately. New members must accept their email invitation."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="add-member" loading={busy} disabled={!email.trim()}>
            Grant access
          </Button>
        </>
      }
    >
      <form id="add-member" className="stack" onSubmit={submit}>
        <Field label="Email">
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@company.com"
          />
        </Field>
        <Field label="Name" optional>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" />
        </Field>
        <Field label="Role">
          <Select value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
            <option value="stakeholder">Stakeholder (client side)</option>
            <option value="engineer">Engineer</option>
          </Select>
        </Field>
        {canInvite ? <label className="check">
          <input
            type="checkbox"
            className="check__box"
            checked={invite}
            onChange={(event) => setInvite(event.target.checked)}
          />
          <span className="check__text">
            <span className="check__label">Invite new organization members</span>
            <span className="check__hint">A single-use invitation is emailed when needed.</span>
          </span>
        </label> : <p className="muted">Choose an active organization member. An administrator can invite new people.</p>}
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}

function CreateProjectDialog({
  founder,
  open,
  orgId,
  onDismiss,
  onDone,
}: {
  open: boolean;
  orgId: string;
  onDismiss: () => void;
  founder:boolean;
  onDone: (project: ProjectSummary) => void;
}) {
  const enquiries = useAsync<Enquiry[]>(
    async () => {
      if (!open || !founder) return [];
      const page = await getEnquiries();
      return page.enquiries ?? [];
    },
    [open,founder],
  );

  const [name, setName] = useState("");
  const [reference, setReference] = useState("");
  const [summary, setSummary] = useState("");
  const [stage, setStage] = useState("scoping");
  const [enquiryId, setEnquiryId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!orgId) {
      setError("Choose an organization first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = await postAdminProjects({
        organization_id: orgId,
        name,
        reference,
        summary,
        stage,
        ...(enquiryId ? { enquiry_id: enquiryId } : {}),
      });
      setName("");
      setReference("");
      setSummary("");
      setEnquiryId("");
      onDone(created as ProjectSummary);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the project.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Start a project"
      description="It is created inside the selected organization. Attaching an enquiry keeps the customer's history connected to the work it became."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="create-project" loading={busy} disabled={!name.trim()}>
            Create project
          </Button>
        </>
      }
    >
      <form id="create-project" className="stack" onSubmit={submit}>
        <Field label="Name">
          <Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Project name" />
        </Field>
        <Field label="Reference" optional hint="Leave empty to derive one from the name.">
          <Input
            value={reference}
            maxLength={40}
            onChange={(event) => setReference(event.target.value)}
            placeholder="ATL-1"
          />
        </Field>
        <Field label="Summary" optional>
          <Textarea rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="What this project is" />
        </Field>
        <Field label="Stage">
          <Select value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="scoping">Scoping</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="launched">Launched</option>
            <option value="closed">Closed</option>
          </Select>
        </Field>
        <Field label="Attach an enquiry" optional>
          <Select value={enquiryId} onChange={(event) => setEnquiryId(event.target.value)}>
            <option value="">No enquiry</option>
            {(enquiries.data ?? []).map((enquiry) => (
              <option key={enquiry.id} value={enquiry.id}>
                {enquiry.reference} · {enquiry.name}
              </option>
            ))}
          </Select>
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
