import { useState } from "react";
import { getWorkspaceEnquiries, postEnquiries, putWorkspaceEnquiriesByIdBrief, type BriefAnswers, type Enquiry } from "@api";
import { Badge, Button, Card, Dialog, Field, Input, Textarea, humanize, useAsync } from "@ui";

export function PublicEnquiry() {
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const consent = data.has("consent");
    setBusy(true);
    setError("");
    try {
      const response = await postEnquiries({
        name: String(data.get("name")), email: String(data.get("email")),
        message: String(data.get("message")), workspace_consent: consent,
      });
      setSent("Enquiry " + response.reference + " received. " + (consent
        ? "Check your email to verify your address and start a project brief."
        : "The team will reply by email. You can close this page."));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the enquiry.");
    } finally { setBusy(false); }
  }

  return <main className="auth">
    <Card className="auth__card">
      <h1 className="auth__title">Tell us about your product</h1>
      {sent ? <p role="status">{sent}</p> : <form className="stack" onSubmit={send}>
        <Field label="Your name"><Input name="name" autoComplete="name" minLength={2} maxLength={120} required /></Field>
        <Field label="Email address"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="What would you like to build?"><Textarea name="message" rows={4} minLength={10} maxLength={8000} required /></Field>
        <label><input type="checkbox" name="consent" /> I want a workspace account to follow this enquiry. Email me a verification link.</label>
        <p className="muted">You can send an enquiry without an account.</p>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" loading={busy}>Send enquiry</Button>
      </form>}
      <a href="/">Back to sign in</a>
    </Card>
  </main>;
}

const steps = [
  [["vision","Product vision"],["objectives","Business objectives"]],
  [["audience","Target audience"],["stakeholders","Stakeholders and responsibilities"]],
  [["technology","Current technology"],["documentation","Existing documentation"]],
  [["requirements","Requirements"],["expectations","Budget and delivery expectations"]],
] as const;

export function Briefs() {
  const history = useAsync(async () => (await getWorkspaceEnquiries()).enquiries ?? [], []);
  if (history.error) return <Card><p role="alert">{history.error}</p><Button onClick={history.reload}>Reload enquiries</Button></Card>;
  return <>{history.data?.filter(e => e.workspace_consent && !e.project_id && !["lost","closed"].includes(e.status))
    .map(e => <Brief key={e.id} enquiry={e} refresh={history.reload} />)}</>;
}

function Brief({enquiry,refresh}: {enquiry: Enquiry; refresh: () => void}) {
  const [open,setOpen] = useState(false);
  const [step,setStep] = useState(0);
  const [answers,setAnswers] = useState<BriefAnswers>(enquiry.answers ?? {});
  const [revision,setRevision] = useState(enquiry.revision ?? 0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [saved,setSaved] = useState("");
  const review = step === steps.length;
  const active = enquiry.status !== "won";
  async function save(submit:boolean, advance:boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await putWorkspaceEnquiriesByIdBrief(enquiry.id,{answers,revision,submit});
      setRevision(result.revision);
      setSaved(submit ? "Brief shared with the assessment team." : "Draft saved.");
      if (advance) setStep(step + 1);
      else { setOpen(false); refresh(); }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your draft.");
    } finally {setBusy(false);}
  }
  return <Card className="stack">
    <div className="cluster"><Badge>{humanize(enquiry.status)}</Badge><span className="mono">{enquiry.reference}</span></div>
    <h2>Project brief</h2>
    <p>{enquiry.message}</p>
    <p className="muted">{!active ? "Project agreed. Open Projects to see your current assignments." : enquiry.submitted
      ? "Your brief is with the studio. The team will contact you about the assessment."
      : "Add what you know. Your draft stays private until you share it."}</p>
    <div className="cluster">
      {active && !enquiry.submitted && <Button onClick={()=>setOpen(true)}>{revision ? "Resume brief" : "Start brief"}</Button>}
      <Button variant="ghost" onClick={refresh}>Check status</Button>
      <span role="status">{saved}</span>
    </div>
    {open && <Dialog open onDismiss={()=>setOpen(false)} title={review ? "Review your brief" : "Project brief · " + (step+1) + " of " + steps.length}>
      <div className="stack">
        <p className="muted">Leave out credentials and private access links.</p>
        {review ? steps.flat().map(([key,label]) => answers[key] && <div key={key}><strong>{label}</strong><p style={{overflowWrap:"anywhere"}}>{answers[key]}</p></div>)
          : steps[step]?.map(([key,label])=><Field key={key} label={label} optional={key !== "vision"}>
            <Textarea rows={4} value={answers[key] ?? ""} maxLength={2500} disabled={busy}
              onChange={e=>{setAnswers({...answers,[key]:e.target.value});setSaved("")}} />
          </Field>)}
        {review && <p>Sharing sends these answers to the studio for assessment and closes the draft.</p>}
        {error && <p role="alert">{error}</p>}
        <div className="cluster">
          {step>0 && <Button variant="ghost" disabled={busy} onClick={()=>setStep(step-1)}>Back</Button>}
          <Button variant="secondary" disabled={busy} onClick={()=>save(false,false)}>Save and close</Button>
          <Button loading={busy} disabled={!answers.vision?.trim()} onClick={()=>save(review,!review)}>{review ? "Share brief" : "Save and continue"}</Button>
        </div>
      </div>
    </Dialog>}
  </Card>;
}
