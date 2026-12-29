import { useState, type FormEvent } from "react";
import {
  postAdminProjectsByIdMilestones,
  postAdminProjectsByIdMilestonesByMilestoneId,
  type Milestone,
  type MilestoneInput,
  type ProjectMember,
} from "@api";
import { Button, Dialog, Field, Input, Select, Textarea } from "@ui";

export function MilestoneEditor({ projectId, orgId, members, milestones, current, close, saved }: {
  projectId: string;
  orgId: string;
  members: ProjectMember[];
  milestones: Milestone[];
  current?: Milestone;
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const original = current?.target_at?.slice(0, 10) ?? "";
  const [date, setDate] = useState(original);
  const delayed = Boolean(original && date > original);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const plan: MilestoneInput = {
      title: value("title"),
      objective: value("objective"),
      criteria: value("criteria"),
      status: value("status"),
      evidence: value("evidence"),
      owner_id: value("owner") || null,
      dependency_id: value("dependency") || null,
      target_at: date === original ? current?.target_at : date ? new Date(date).toISOString() : null,
      is_estimate: value("commitment") === "proposed",
      reason: value("reason"),
      recovery: value("recovery"),
      revision: current?.revision,
    };
    setBusy(true);
    setError("");
    try {
      const options = { query: { org: orgId } };
      if (current) await postAdminProjectsByIdMilestonesByMilestoneId(projectId, current.id, plan, options);
      else await postAdminProjectsByIdMilestones(projectId, plan, options);
      saved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish the plan.");
      setBusy(false);
    }
  }

  return (
    <Dialog open title={current ? "Revise milestone" : "Publish a milestone"} onDismiss={close}>
      <form className="stack" onSubmit={publish}>
        <Field label="Milestone title"><Input name="title" required maxLength={160} defaultValue={current?.title} /></Field>
        <Field label="Business objective"><Textarea name="objective" required rows={2} defaultValue={current?.objective} /></Field>
        <Field label="Acceptance criteria"><Textarea name="criteria" required rows={2} defaultValue={current?.criteria} /></Field>
        <Field label="Responsible person">
          <Select name="owner" defaultValue={current?.owner_id ?? ""}>
            <option value="">Unassigned</option>
            {members.filter(m => m.visibility === "published").map(m => <option key={m.user_id} value={m.user_id}>{m.name || m.email}</option>)}
          </Select>
        </Field>
        <Field label="Depends on">
          <Select name="dependency" defaultValue={current?.dependency_id ?? ""}>
            <option value="">No dependency</option>
            {milestones.filter(m => m.id !== current?.id).map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={current?.status ?? "planned"}>
            <option value="planned">Planned</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="deferred">Deferred</option>
          </Select>
        </Field>
        <Field label="Target date"><Input type="date" required={Boolean(original)} value={date} onChange={e => setDate(e.target.value)} /></Field>
        <Field label="Commitment">
          <Select name="commitment" defaultValue={current?.is_estimate === false ? "confirmed" : "proposed"}>
            <option value="proposed">Proposed date</option>
            <option value="confirmed">Confirmed date</option>
          </Select>
        </Field>
        {delayed && <>
          <Field label="Reason for delay"><Textarea required rows={2} name="reason" /></Field>
          <Field label="Recovery plan"><Textarea required rows={2} name="recovery" /></Field>
        </>}
        <Field label="Progress evidence" optional><Textarea rows={2} name="evidence" defaultValue={current?.evidence} /></Field>
        {error && <p role="alert">{error}</p>}
        <div className="cluster">
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Publishing…" : "Publish milestone"}</Button>
          <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}
