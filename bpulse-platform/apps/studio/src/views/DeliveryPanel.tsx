// The studio side of Gate 3: create a deliverable, submit versions for
// review, watch the client's verdicts, and keep the decision record.
import { useEffect, useState } from "react";

import {
  ApiError,
  getProjectsByIdDocuments,
  getProjectsByIdDeliverables,
  getProjectsByIdDecisions,
  postAdminDeliverablesByIdVersions,
  postAdminProjectsByIdDeliverables,
  postAdminProjectsByIdDecisions,
  type Deliverable,
  type Decision,
  type Milestone,
  type ProjectMember,
  type ProjectUpdate,
  postDecisionsByIdTransition,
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

export function DeliverablesPanel({
  projectId,
  orgId,
  milestones,
}: {
  projectId: string;
  orgId: string;
  milestones: Milestone[];
}) {
  const toast = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [submitFor, setSubmitFor] = useState<Deliverable | null>(null);

  const deliverables = useAsync<Deliverable[]>(async () => {
    const page = await getProjectsByIdDeliverables(projectId, {
      query: orgId ? { org: orgId } : {},
    });
    return page.deliverables ?? [];
  }, [projectId, orgId]);

  useEffect(() => {
    const sync = () => deliverables.reload();
    window.addEventListener("bpulse:workspace", sync);
    return () => window.removeEventListener("bpulse:workspace", sync);
  }, [deliverables.reload]);

  return (
    <section>
      <SectionHeader
        title="Deliverables"
        description="Each submission is an immutable version. The client approves the exact version they saw."
        action={
          <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={13} />
            New deliverable
          </Button>
        }
      />
      <Card padded={false}>
        {deliverables.loading && !deliverables.data ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={3} />
          </div>
        ) : (deliverables.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Icon name="delivery" size={18} />}
            title="Nothing submitted yet"
            body="Create a deliverable when work is ready for the client to review."
            action={
              <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
                Submit work for review
              </Button>
            }
          />
        ) : (
          <ul className="deliverable-list">
            {(deliverables.data ?? []).map((deliverable) => {
              const latest = (deliverable.versions ?? [])[0];
              const lastReview = latest?.reviews?.[latest.reviews.length - 1];
              return (
                <li key={deliverable.id} className="deliverable">
                  <div className="deliverable__head">
                    <div className="deliverable__identity">
                      <p className="deliverable__title">{deliverable.title}</p>
                      {deliverable.milestone_title ? (
                        <p className="deliverable__milestone">
                          <Icon name="calendar" size={12} />
                          {deliverable.milestone_title}
                        </p>
                      ) : null}
                    </div>
                    <div className="cluster" style={{ gap: 8 }}>
                      <Badge tone={toneForStatus(deliverable.status)} dot>
                        {humanize(deliverable.status)}
                      </Badge>
                      {deliverable.status !== "approved" ? (
                        <Button variant="ghost" size="sm" onClick={() => setSubmitFor(deliverable)}>
                          Submit new version
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {latest ? (
                    <div className="version">
                      <div className="version__meta">
                        <span className="version__number tabular">Version {latest.number}</span>
                        <span aria-hidden="true">·</span>
                        <span>{latest.submitted_by_name || "Studio"}</span>
                        <span aria-hidden="true">·</span>
                        <span title={absoluteTime(latest.submitted_at)}>
                          {relativeTime(latest.submitted_at)}
                        </span>
                        {latest.demo_url?.startsWith("https://") ? (
                          <a className="version__demo" href={latest.demo_url} target="_blank" rel="noopener noreferrer">
                            Demo
                            <Icon name="external" size={11} />
                          </a>
                        ) : null}
                      </div>
                      <p className="version__changed">{latest.what_changed}</p>
                      {lastReview ? (
                        <p
                          className={`review-verdict review-verdict--${lastReview.action}`}
                        >
                          <Icon name={lastReview.action === "approved" ? "check" : "reply"} size={12} />
                          <span>
                            <strong>{lastReview.actor_name || "Client"}</strong>{" "}
                            {lastReview.action === "approved" ? "approved" : "requested changes"}
                            {lastReview.location && <strong> · {lastReview.location}</strong>}
                            {lastReview.note ? ` — “${lastReview.note}”` : ""}
                          </span>
                        </p>
                      ) : latest.status === "submitted" ? (
                        <p className="version__awaiting">Awaiting the client's review.</p>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <CreateDeliverableDialog key={String(createOpen)}
        open={createOpen}
        projectId={projectId}
        orgId={orgId}
        milestones={milestones}
        onDismiss={() => setCreateOpen(false)}
        onDone={() => {
          setCreateOpen(false);
          void deliverables.reload();
          toast("success", "Submitted for review", "The client can now preview, approve or request changes.");
        }}
      />

      <SubmitVersionDialog key={submitFor?.id ?? "closed"}
        deliverable={submitFor}
        orgId={orgId}
        onDismiss={() => setSubmitFor(null)}
        onDone={() => {
          setSubmitFor(null);
          void deliverables.reload();
          toast("success", "New version submitted", "The previous version is kept, with its feedback.");
        }}
      />
    </section>
  );
}

function EvidencePicker({projectId, orgId, value, onChange}: {
  projectId: string; orgId: string; value: string; onChange: (id:string) => void;
}) {
  const files = useAsync(async () => {
    const {documents} = await getProjectsByIdDocuments(projectId, { query: { org: orgId } });
    return documents.filter(doc => doc.status === "published").flatMap(doc =>
      doc.versions.filter(v => v.scan_status === "clean").map(v => ({
        id:v.id, label:doc.title + " · " + v.filename + " · v" + v.number
      })));
  },[projectId,orgId]);
  return <Field label="Screenshot or evidence" optional hint={files.error || "Publish a scanned file in Documents to include it here."}>
    <Select value={value} onChange={e => onChange(e.target.value)} disabled={files.loading}>
      <option value="">No file</option>
      {files.data?.map(file => <option key={file.id} value={file.id}>{file.label}</option>)}
    </Select>
  </Field>
}

function CreateDeliverableDialog({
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
  const [summary, setSummary] = useState("");
  const [milestoneId, setMilestoneId] = useState("");
  const [whatChanged, setWhatChanged] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [evidence,setEvidence] = useState("");
  const [testingNotes, setTestingNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAdminProjectsByIdDeliverables(
        projectId,
        {
          title,
          summary,
          what_changed: whatChanged,
          demo_url: demoUrl,
          testing_notes: testingNotes, evidence_version_id: evidence || undefined,
          ...(milestoneId ? { milestone_id: milestoneId } : {}),
        },
        { query: orgId ? { org: orgId } : {} },
      );
      setTitle("");
      setSummary("");
      setMilestoneId("");
      setWhatChanged("");
      setDemoUrl("");
      setTestingNotes("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the deliverable.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Submit work for review"
      description="This creates the deliverable and version one. The client sees it immediately."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-deliverable"
            loading={busy}
            disabled={!title.trim() || whatChanged.trim().length < 10}
          >
            Submit version 1
          </Button>
        </>
      }
    >
      <form id="create-deliverable" className="stack" onSubmit={submit}>
        <Field label="Title">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Checkout flow" />
        </Field>
        <Field label="Summary" optional>
          <Input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="One line on what this is" />
        </Field>
        {milestones.length > 0 ? (
          <Field label="Milestone" optional hint="Connect the work to the roadmap item it completes.">
            <Select value={milestoneId} onChange={(e) => setMilestoneId(e.target.value)}>
              <option value="">No milestone</option>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="What changed" hint="What the client is reviewing, in their language.">
          <Textarea
            required
            rows={4}
            value={whatChanged}
            onChange={(e) => setWhatChanged(e.target.value)}
            placeholder="What this version contains…"
          />
        </Field>
        {open && <EvidencePicker projectId={projectId} orgId={orgId} value={evidence} onChange={setEvidence} />}
        <Field label="Demonstration URL" optional>
          <Input
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="https://…"
          />
        </Field>
        <Field label="Testing instructions" optional hint="How the client can try it themselves.">
          <Textarea rows={3} value={testingNotes} onChange={(e) => setTestingNotes(e.target.value)} />
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}

function SubmitVersionDialog({
  deliverable,
  orgId,
  onDismiss,
  onDone,
}: {
  deliverable: Deliverable | null;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const [whatChanged, setWhatChanged] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [evidence,setEvidence] = useState("");
  const [testingNotes, setTestingNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const lastFeedback = (() => {
    const latest = deliverable?.versions?.[0];
    const review = latest?.reviews?.find((r) => r.action === "changes_requested");
    return review?.note ?? "";
  })();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!deliverable) return;
    setBusy(true);
    setError("");
    try {
      await postAdminDeliverablesByIdVersions(
        deliverable.id,
        { what_changed: whatChanged, demo_url: demoUrl, testing_notes: testingNotes, evidence_version_id: evidence || undefined },
        { query: orgId ? { org: orgId } : {} },
      );
      setWhatChanged("");
      setDemoUrl("");
      setTestingNotes("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit the version.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={deliverable !== null}
      onDismiss={onDismiss}
      title={deliverable ? `New version of “${deliverable.title}”` : "New version"}
      description="The current version is kept and marked superseded; its feedback stays on record."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="submit-version" loading={busy} disabled={whatChanged.trim().length < 10}>
            Submit for review
          </Button>
        </>
      }
    >
      <form id="submit-version" className="stack" onSubmit={submit}>
        {lastFeedback ? (
          <p className="notice">
            The client asked: “{lastFeedback}”
          </p>
        ) : null}
        <Field label="What changed" hint="Answer the feedback directly.">
          <Textarea
            required
            rows={4}
            value={whatChanged}
            onChange={(e) => setWhatChanged(e.target.value)}
            placeholder="What this version changes…"
          />
        </Field>
        <Field label="Demonstration URL" optional>
          <Input type="url" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://…" />
        </Field>
        {deliverable && <EvidencePicker projectId={deliverable.project_id} orgId={orgId} value={evidence} onChange={setEvidence} />}
        <Field label="Testing instructions" optional>
          <Textarea rows={3} value={testingNotes} onChange={(e) => setTestingNotes(e.target.value)} />
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}

type DecisionContext = {
  members: ProjectMember[];
  milestones: Milestone[];
  updates: ProjectUpdate[];
};

const nextStage: Record<string, string> = {
  proposed: "discussing",
  accepted: "implemented",
  implemented: "verified",
  verified: "superseded",
};

export function DecisionsPanel({ projectId, orgId, ...context }: DecisionContext & { projectId: string; orgId: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);

  const decisions = useAsync<Decision[]>(async () => {
    const page = await getProjectsByIdDecisions(projectId, {
      query: orgId ? { org: orgId } : {},
    });
    return page.decisions ?? [];
  }, [projectId, orgId]);

  useEffect(() => {
    const refresh = () => decisions.reload();
    window.addEventListener("bpulse:workspace", refresh);
    return () => window.removeEventListener("bpulse:workspace", refresh);
  }, [decisions.reload]);

  async function advance(id: string, state?: string) {
    if (!state) return;
    try {
      await postDecisionsByIdTransition(id, { state }, { query: { org: orgId } });
    } catch (error) {
      toast("danger", "Stage unchanged", error instanceof Error ? error.message : undefined);
    }
    decisions.reload();
  }

  return (
    <section>
      <SectionHeader
        title="Decisions"
        description="Client-visible. Written once, kept forever."
        action={
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <Icon name="plus" size={13} />
            Record
          </Button>
        }
      />
      <Card padded={false}>
        {decisions.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
          </div>
        ) : (decisions.data ?? []).length === 0 ? (
          <EmptyState
            title="No decisions recorded"
            body="Record a decision when one is made, so the project explains itself later."
          />
        ) : (
          <ul className="decision-list">
            {(decisions.data ?? []).map((decision) => (
              <li key={decision.id} className="decision">
                <div className="decision__head">
                  <p className="decision__title">{decision.title}</p>
                  <span className="decision__date" title={absoluteTime(decision.decided_at)}>
                    {relativeTime(decision.decided_at)}
                  </span>
                </div>
                <p className="decision__body">{decision.decision}</p>
                <p className="decision__reason muted">{decision.reason}</p>
                {decision.source && <blockquote>{decision.source}</blockquote>}
                <div className="cluster">
                  <Badge>{humanize(decision.state ?? "recorded")}</Badge>
                  {decision.owner && <span>{decision.owner}</span>}
                  {decision.state && nextStage[decision.state] && (
                    <Button size="sm" variant="secondary" onClick={() => advance(decision.id, nextStage[decision.state!])}>
                      {decision.state === "proposed" ? "Start discussion" : "Mark " + nextStage[decision.state]}
                    </Button>
                  )}
                </div>
                {decision.history?.map(item => <p key={item.state} className="muted">{humanize(item.state)} · {item.actor} · {absoluteTime(item.at)}</p>)}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <RecordDecisionDialog
        {...context}
        open={open}
        projectId={projectId}
        orgId={orgId}
        onDismiss={() => setOpen(false)}
        onDone={() => {
          setOpen(false);
          void decisions.reload();
          toast("success", "Decision recorded");
        }}
      />
    </section>
  );
}

export function RecordDecisionDialog({
  source,
  members, milestones, updates,
  open,
  projectId,
  orgId,
  onDismiss,
  onDone,
}: DecisionContext & {
  source?: {id:string;body:string};
  open: boolean;
  projectId: string;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const deliveries = useAsync(async () => {
    if (!open) return [];
    const page = await getProjectsByIdDeliverables(projectId, { query: { org: orgId } });
    return page.deliverables ?? [];
  }, [open, orgId, projectId]);
  const [owner, setOwner] = useState("");
  const [title, setTitle] = useState("");
  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [alternatives, setAlternatives] = useState("");
  const [implications, setImplications] = useState("");
  const [decidedBy, setDecidedBy] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget as HTMLFormElement);
    const read = (key: string) => String(fields.get(key) ?? "").trim() || undefined;
    setBusy(true);
    setError("");
    try {
      await postAdminProjectsByIdDecisions(
        projectId,
        {
          title,
          decision,
          reason,
          alternatives,
          implications,
          decided_by_name: owner ? undefined : decidedBy,
          owner_id: owner || undefined,
          message_id:source?.id,
          milestone_id: read("milestone"),
          deliverable_id: read("delivery"),
          update_id: read("update"),
          tradeoffs: read("tradeoffs"),
          technical: read("technical"),
          evidence: read("evidence"),
        },
        { query: orgId ? { org: orgId } : {} },
      );
      setTitle("");
      setDecision("");
      setReason("");
      setAlternatives("");
      setImplications("");
      setDecidedBy("");
      setOwner("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not record the decision.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Record a decision"
      description="Choose a stakeholder to request a decision, or document a choice already made."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="record-decision"
            loading={busy}
            disabled={Boolean(source && !owner) || !title.trim() || decision.trim().length < 5 || reason.trim().length < 5}
          >
            {owner || source ? "Publish proposal" : "Record decision"}
          </Button>
        </>
      }
    >
      <form id="record-decision" className="stack" onSubmit={submit}>
        {source && <div><strong>Original message</strong><p>{source.body}</p>
          <p className="muted">Only thread participants can see the original. Everyone on the project can read your proposal.</p></div>}
        <Field label="Title">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Use managed PostgreSQL" />
        </Field>
        <Field label="Decision owner">
          <Select value={owner} onChange={e => setOwner(e.target.value)}>
            <option value="">{source ? "Choose an owner" : "Record an existing decision"}</option>
            {members.filter(m => ["owner", "stakeholder"].includes(m.role) && m.visibility === "published").map(m => <option key={m.user_id} value={m.user_id}>{m.name || m.email}</option>)}
          </Select>
        </Field>
        <Field label={source || owner ? "Proposed solution" : "The decision"}>
          <Textarea required rows={2} value={decision} onChange={(e) => setDecision(e.target.value)} />
        </Field>
        <Field label="Problem and rationale">
          <Textarea required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <Field label="Alternatives considered" optional>
          <Textarea rows={2} value={alternatives} onChange={(e) => setAlternatives(e.target.value)} />
        </Field>
        <Field label="Business implications" optional>
          <Textarea rows={2} value={implications} onChange={(e) => setImplications(e.target.value)} />
        </Field>
        <Field label="Trade-offs" optional><Textarea name="tradeoffs" rows={2} /></Field>
        <Field label="Technical impact" optional><Textarea name="technical" rows={2} /></Field>
        <Field label="Supporting evidence" optional><Textarea name="evidence" rows={2} /></Field>
        <Field label="Milestone" optional><Select name="milestone">
          <option value="">No milestone</option>
          {milestones.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </Select></Field>
        <Field label="Deliverable" optional><Select name="delivery">
          <option value="">No deliverable</option>
          {deliveries.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </Select></Field>
        <Field label="Published update" optional><Select name="update">
          <option value="">No update</option>
          {updates.filter(item => item.client_visible && item.published_at).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </Select></Field>
        {!source && !owner && <Field label="Decided by" optional hint="Defaults to you.">
          <Input value={decidedBy} onChange={(e) => setDecidedBy(e.target.value)} placeholder="Name" />
        </Field>}
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
