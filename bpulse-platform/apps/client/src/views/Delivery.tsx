// Deliverables and the decision record inside a project.
//
// A review always names an exact version: the approve button carries the
// version id it was rendered for, so a submission that lands mid-review
// turns into a visible conflict, never a silent approval of unseen work.
import { useEffect, useState } from "react";

import {
  documentDownloadUrl,
  getProjectsByIdDeliverables,
  getProjectsByIdDecisions,
  postDeliverablesByIdVersionsByVersionIdReview,
  type Deliverable,
  type DeliverableVersion,
  type Decision,
  postDecisionsByIdTransition,
} from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Icon,
  SectionHeader,
  Skeleton,
  Textarea,
  absoluteTime,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
  useToast,
} from "@ui";

export function DeliverablesSection({
  projectId,
  focusId,
  focusVersionId,
}: {
  projectId: string;
  focusId?: string | null;
  focusVersionId?: string | null;
}) {
  const deliverables = useAsync<Deliverable[]>(async () => {
    const page = await getProjectsByIdDeliverables(projectId);
    return page.deliverables ?? [];
  }, [projectId]);

  useEffect(() => {
    const onLive = () => deliverables.reload();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [deliverables]);

  useEffect(() => {
    if (!focusId) return;
    const node =
      (focusVersionId ? document.getElementById(`version-${focusVersionId}`) : null) ??
      document.getElementById(`deliverable-${focusId}`);
    node?.scrollIntoView({ block: "center" });
    node?.focus();
  }, [focusId, focusVersionId, deliverables.data]);

  return (
    <section>
      <SectionHeader
        title="Deliverables"
        description="Work submitted for your review. Approval names the exact version you saw."
      />
      <Card padded={false}>
        {deliverables.error ? <EmptyState title="Could not load deliveries" body={deliverables.error} action={<Button onClick={deliverables.reload}>Retry</Button>} /> : deliverables.loading && !deliverables.data ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={3} />
          </div>
        ) : (deliverables.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Icon name="delivery" size={18} />}
            title="Nothing awaiting review"
            body="When the studio submits work for review, it appears here with a demo, testing notes and its full version history."
          />
        ) : (
          <ul className="deliverable-list">
            {(deliverables.data ?? []).map((deliverable) => (
              <DeliverableItem
                key={deliverable.versions?.[0]?.id ?? deliverable.id}
                deliverable={deliverable}
                focusVersionId={focusVersionId}
                onChanged={() => void deliverables.reload()}
              />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

function DeliverableItem({
  deliverable,
  focusVersionId,
  onChanged,
}: {
  deliverable: Deliverable;
  focusVersionId?: string | null;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [compare, setCompare] = useState("");
  const [location, setLocation] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const versions = deliverable.versions ?? [];
  const latest = versions[0];
  const earlier = versions.slice(1);
  const previous = earlier.find(item => item.id === compare);
  const reviewable = latest && latest.status === "submitted";

  useEffect(() => {
    if (focusVersionId && versions.slice(1).some((version) => version.id === focusVersionId)) {
      setShowHistory(true);
    }
  }, [focusVersionId, versions]);

  async function review(action: "approved" | "changes_requested") {
    if (!latest || busy) return;
    setBusy(true);
    try {
      await postDeliverablesByIdVersionsByVersionIdReview(deliverable.id, latest.id, {
        action,
        location: action === "changes_requested" ? location : undefined,
        note: action === "changes_requested" ? note : "",
      });
      toast(
        "success",
        action === "approved"
          ? `Version ${latest.number} approved`
          : "Changes requested",
        action === "approved"
          ? `Your approval of “${deliverable.title}” is recorded.`
          : "The studio has your feedback and will submit a new version.",
      );
      setRequesting(false);
      setNote("");
      onChanged();
    } catch (error) {
      toast("danger", "That did not go through", error instanceof Error ? error.message : undefined);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="deliverable" id={`deliverable-${deliverable.id}`} tabIndex={-1}>
      <div className="deliverable__head">
        <div className="deliverable__identity">
          <p className="deliverable__title">{deliverable.title}</p>
          {deliverable.summary ? <p className="deliverable__summary">{deliverable.summary}</p> : null}
          {deliverable.milestone_title ? (
            <p className="deliverable__milestone">
              <Icon name="calendar" size={12} />
              {deliverable.milestone_title}
            </p>
          ) : null}
        </div>
        <Badge tone={toneForStatus(deliverable.status)} dot>
          {humanize(deliverable.status)}
        </Badge>
      </div>

      {latest ? (
        <div className="version" id={`version-${latest.id}`} tabIndex={-1}>
          <div className="version__meta">
            <span className="version__number tabular">Version {latest.number}</span>
            <span aria-hidden="true">·</span>
            <span>{latest.submitted_by_name || "Studio"}</span>
            <span aria-hidden="true">·</span>
            <span title={absoluteTime(latest.submitted_at)}>{relativeTime(latest.submitted_at)}</span>
          </div>
          {earlier.length > 0 && <Field label="Compare with">
            <select className="input" value={compare} onChange={e=>setCompare(e.target.value)}>
              <option value="">Current version only</option>
              {earlier.map(v=><option key={v.id} value={v.id}>Version {v.number}</option>)}
            </select>
          </Field>}
          <div className={previous ? "review-pair" : undefined}>
          {previous && <div>
            <strong>Version {previous.number}</strong>
            <p className="version__changed">{previous.what_changed}</p>
            {previous.testing_notes && <p className="version__testing">{previous.testing_notes}</p>}
            <Evidence version={previous} />
            <ReviewTrail version={previous} />
          </div>}
          <div>
          {previous && <strong>Version {latest.number}</strong>}
          <p className="version__changed">{latest.what_changed}</p>
          {latest.testing_notes ? (
            <p className="version__testing">
              <span className="version__testing-label">How to test</span>
              {latest.testing_notes}
            </p>
          ) : null}

          <Evidence version={latest} onPin={reviewable ? point => {setLocation(point);setRequesting(true)} : undefined} />
          </div>
          </div>
          <div className="version__actions">
            {latest.demo_url?.startsWith("https://") ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.open(latest.demo_url, "_blank", "noopener,noreferrer")}
              >
                Open the demonstration
                <Icon name="external" size={13} />
              </Button>
            ) : null}
            {reviewable ? (
              <>
                <Button size="sm" disabled={busy} onClick={() => void review("approved")}>
                  <Icon name="check" size={13} />
                  Approve version {latest.number}
                </Button>
                {!requesting ? (
                  <Button variant="ghost" size="sm" onClick={() => setRequesting(true)}>
                    Request changes
                  </Button>
                ) : null}
              </>
            ) : null}
          </div>

          {requesting && reviewable ? (
            <form
              className="version__request"
              onSubmit={(event) => {
                event.preventDefault();
                void review("changes_requested");
              }}
            >
              <Field label="Where in this version" optional hint="Name the screen, step or area. Leave out credentials.">
                <input className="input" maxLength={240} value={location} onChange={e=>setLocation(e.target.value)} />
              </Field>
              <Field label="What should change" hint="The studio will respond with a new version.">
                <Textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  required
                  minLength={5}
                  placeholder="The confirmation step hides the total on mobile…"
                />
              </Field>
              <div className="cluster" style={{ gap: 8 }}>
                <Button size="sm" type="submit" disabled={busy || note.trim().length < 5}>
                  Send to the studio
                </Button>
                <Button variant="ghost" size="sm" type="button" onClick={() => setRequesting(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}

          <ReviewTrail version={latest} />
        </div>
      ) : null}

      {earlier.length > 0 ? (
        <div className="deliverable__history">
          <button
            type="button"
            className="deliverable__history-toggle"
            aria-expanded={showHistory}
            onClick={() => setShowHistory((open) => !open)}
          >
            <Icon name="chevronDown" size={13} style={{ transform: showHistory ? "rotate(180deg)" : undefined }} />
            {showHistory ? "Hide earlier versions" : `${earlier.length} earlier ${earlier.length === 1 ? "version" : "versions"}`}
          </button>
          {showHistory ? (
            <ol className="version-history">
              {earlier.map((version) => (
                <li key={version.id} id={`version-${version.id}`} className="version-history__item" tabIndex={-1}>
                  <div className="version__meta">
                    <span className="version__number tabular">Version {version.number}</span>
                    <Badge tone={toneForStatus(version.status)}>{humanize(version.status)}</Badge>
                    <span title={absoluteTime(version.submitted_at)}>{relativeTime(version.submitted_at)}</span>
                  </div>
                  <p className="version__changed">{version.what_changed}</p>
                  <Evidence version={version} />
                  <ReviewTrail version={version} />
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function Evidence({version, onPin}: {version: DeliverableVersion; onPin?: (point:string)=>void}) {
  const [failed,setFailed] = useState(false);
  if (!version.document_id || !version.evidence_version_id) return null;
  const url = documentDownloadUrl(version.document_id, version.evidence_version_id);
  const isImage = ["image/png","image/jpeg","image/webp"].includes(version.content_type ?? "");
  const image = isImage && !failed && <img loading="lazy" alt={version.filename || "Review screenshot"}
    src={documentDownloadUrl(version.document_id, version.evidence_version_id, {inline:true})} onError={()=>setFailed(true)} />;
  return <div className="review-file">
    {image && onPin ? <button type="button" aria-label="Comment on screenshot" onClick={e=>{
      const box=e.currentTarget.getBoundingClientRect();
      const x=Math.round(100*(e.clientX-box.left)/box.width);
      const y=Math.round(100*(e.clientY-box.top)/box.height);
      onPin(e.detail ? "Screenshot · "+x+"% from left, "+y+"% from top" : "Screenshot");
    }}>{image}</button> : image}
    {image && onPin && <small>Choose a point to comment or describe the area in Request changes.</small>}
    {failed && <span role="status">Preview unavailable</span>}
    <a href={url} download>{version.filename || "Download evidence"}</a>
  </div>
}

function ReviewTrail({ version }: { version: DeliverableVersion }) {
  const reviews = version.reviews ?? [];
  if (reviews.length === 0) return null;
  return (
    <ul className="review-trail">
      {reviews.map((review) => (
        <li key={review.id} className={`review-trail__item review-trail__item--${review.action}`}>
          <Icon name={review.action === "approved" ? "check" : "reply"} size={12} />
          <div>
            <p className="review-trail__line">
              <strong>{review.actor_name || "Client"}</strong>{" "}
              {review.action === "approved" ? "approved this version" : "requested changes"}
              <span className="review-trail__time" title={absoluteTime(review.created_at)}>
                {" "}
                · {relativeTime(review.created_at)}
              </span>
            </p>
            {review.location && <p><strong>{review.location}</strong></p>}
            {review.note ? <p className="review-trail__note">{review.note}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DecisionsSection({ projectId }: { projectId: string }) {
  const [query,setQuery] = useState("");
  const toast = useToast();
  const decisions = useAsync<Decision[]>(async () => {
    const page = await getProjectsByIdDecisions(projectId);
    return page.decisions ?? [];
  }, [projectId]);

  const matches = (decisions.data ?? []).filter(item =>
    [item.title, item.decision, item.reason, item.alternatives, item.evidence, item.implications, item.technical, item.owner]
      .join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  async function accept(id: string) {
    try {
      await postDecisionsByIdTransition(id, { state: "accepted" });
      toast("success", "Decision accepted");
    } catch (error) {
      toast("danger", "Could not accept", error instanceof Error ? error.message : undefined);
    }
    decisions.reload();
  }
  useEffect(() => {
    const refresh = () => decisions.reload();
    window.addEventListener("bpulse:workspace", refresh);
    return () => window.removeEventListener("bpulse:workspace", refresh);
  }, [decisions.reload]);

  return (
    <section>
      <SectionHeader
        title="Decisions"
        description="The permanent record of what was decided, why, and what it means for you."
      />
      <input className="input" type="search" aria-label="Search decisions" placeholder="Search decisions" value={query} onChange={e => setQuery(e.target.value)} />
      <Card padded={false}>
        {decisions.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={3} />
          </div>
        ) : decisions.error ? (
          <EmptyState title="Could not load decisions" body={decisions.error} action={<Button onClick={decisions.reload}>Retry</Button>} />
        ) : !decisions.data?.length ? (
          <EmptyState title="No decisions recorded" body="Agreed choices and their reasons will appear here." />
        ) : (
          <ul className="decision-list">
            {matches.length === 0 && <li className="decision">No matching decisions.</li>}
            {matches.map((decision) => (
              <li key={decision.id} className="decision">
                <div className="decision__head">
                  <p className="decision__title">{decision.title}</p>
                  <span className="decision__date" title={absoluteTime(decision.decided_at)}>
                    {new Date(decision.decided_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <Badge>{humanize(decision.state ?? "recorded")}</Badge>
                <p className="decision__body">{decision.decision}</p>
                {decision.owner && <p>Decision owner · {decision.owner}</p>}
                {decision.state === "discussing" && decision.can_accept &&
                  <Button onClick={() => accept(decision.id)}>Accept proposal</Button>}
                {decision.history?.map(item => <p className="muted" key={item.state}>{humanize(item.state)} · {item.actor} · {absoluteTime(item.at)}</p>)}
                <dl className="decision__detail">
                  {[["Original message",decision.source],["Trade-offs",decision.tradeoffs],["Technical impact",decision.technical],["Evidence",decision.evidence],["Milestone",decision.milestone],["Deliverable",decision.delivery],["Update",decision.update]].map(([label,value]) =>
                    value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <dl className="decision__detail">
                  <div>
                    <dt>Why</dt>
                    <dd>{decision.reason}</dd>
                  </div>
                  {decision.alternatives ? (
                    <div>
                      <dt>Alternatives considered</dt>
                      <dd>{decision.alternatives}</dd>
                    </div>
                  ) : null}
                  {decision.implications ? (
                    <div>
                      <dt>What it means for you</dt>
                      <dd>{decision.implications}</dd>
                    </div>
                  ) : null}
                  {decision.decided_by_name ? (
                    <div>
                      <dt>Decided by</dt>
                      <dd>{decision.decided_by_name}</dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
