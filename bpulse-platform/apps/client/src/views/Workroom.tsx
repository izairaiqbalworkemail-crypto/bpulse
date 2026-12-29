// The client workroom's records: published documents, the handover record,
// and the project journal. Everything rendered here is a real row.
import { useEffect, useRef, useState } from "react";

import {
  documentDownloadUrl,
  getProjectsByIdDocuments,
  getProjectsByIdHandover,
  postProjectsByIdHandoverConfirm,
  uploadDocument,
  type Document,
  type HandoverState,
  type ProjectUpdate,
} from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Icon,
  ProgressBar,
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

// ── Documents ─────────────────────────────────────────────────────────

export function DocumentsSection({ projectId, focusId }: { projectId: string; focusId?: string | null }) {
  const toast = useToast();
  const documents = useAsync<Document[]>(async () => {
    const page = await getProjectsByIdDocuments(projectId);
    return page.documents ?? [];
  }, [projectId]);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadAbort = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);

  useEffect(() => {
    const onLive = () => documents.reload();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [documents]);

  useEffect(() => {
    if (!focusId) return;
    const node = document.getElementById(`document-${focusId}`);
    node?.scrollIntoView({ block: "center" });
    node?.focus();
  }, [focusId, documents.data]);

  const send = async (file: File) => {
    const abort = new AbortController();
    uploadAbort.current = abort;
    setProgress(0);
    try {
      await uploadDocument({
        targetId: projectId,
        file,
        title: file.name.replace(/\.[^.]+$/, ""),
        studio: false,
        signal: abort.signal,
        onProgress: (sent, total) => setProgress(Math.round((sent / total) * 100)),
      });
      toast("success", "Uploaded", "The file is being scanned. The studio publishes it when the scan passes.");
      documents.reload();
    } catch (error) {
      if (abort.signal.aborted) {
        toast("neutral", "Upload cancelled");
      } else {
        toast("danger", "Upload failed", error instanceof Error ? error.message : undefined);
      }
    } finally {
      uploadAbort.current = null;
      setProgress(null);
    }
  };

  return (
    <section>
      <SectionHeader
        title="Documents"
        description="Published files, plus anything you have uploaded. Every download is checked and scanned."
        action={
          <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()} loading={progress !== null}>
            Upload a file
          </Button>
        }
      />
      <input
        ref={fileInput}
        type="file"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void send(file);
          event.target.value = "";
        }}
      />
      {progress !== null ? (
        <p className="muted">
          Uploading… {progress}%{" "}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => uploadAbort.current?.abort()}>
            Cancel
          </button>
        </p>
      ) : null}
      <Card padded={false}>
        {documents.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
          </div>
        ) : (documents.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Icon name="save" size={18} />}
            title="No documents yet"
            body="Upload a file for the studio, or wait for a published document."
          />
        ) : (
          <ul className="document-list">
            {(documents.data ?? []).map((doc) => {
              const latest = doc.versions[0];
              return (
                <li key={doc.id} id={`document-${doc.id}`} className="document-row" tabIndex={-1}>
                  <span className="document-row__icon" aria-hidden="true">
                    <Icon name="save" size={15} />
                  </span>
                  <div className="document-row__text">
                    <p className="document-row__title">{doc.title}</p>
                    <p className="document-row__meta">
                      {humanize(doc.category)}
                      {doc.status !== "published" ? " · awaiting publication" : ""}
                      {latest ? (
                        <>
                          {" · "}
                          {latest.filename} · {formatBytes(latest.byte_size)}
                          {doc.versions.length > 1 ? ` · version ${latest.number}` : ""}
                          {" · "}
                          <span title={absoluteTime(latest.uploaded_at)}>
                            {relativeTime(latest.uploaded_at)}
                          </span>
                        </>
                      ) : null}
                    </p>
                    {doc.versions.length > 1 ? (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setHistoryId((current) => (current === doc.id ? null : doc.id))}
                      >
                        {historyId === doc.id ? "Hide versions" : "Version history"}
                      </button>
                    ) : null}
                    {historyId === doc.id ? (
                      <ul className="document-history">
                        {doc.versions.slice(1).map((version) => (
                          <li key={version.id}>
                            Version {version.number} · {version.filename}
                            {version.scan_status === "clean" ? (
                              <>
                                {" · "}
                                <a href={documentDownloadUrl(doc.id, version.id)} download={version.filename}>
                                  Download
                                </a>
                              </>
                            ) : (
                              <span className="muted"> · unavailable</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  {latest && latest.scan_status === "clean" ? (
                    <>
                      <a
                        className="btn btn--ghost btn--sm"
                        href={documentDownloadUrl(doc.id, latest.id, { inline: true })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Preview
                      </a>
                      <a
                        className="btn btn--secondary btn--sm"
                        href={documentDownloadUrl(doc.id, latest.id)}
                        download={latest.filename}
                      >
                        Download
                      </a>
                    </>
                  ) : latest ? (
                    <span className="muted">{latest.scan_status === "pending" ? "Scanning" : "Unavailable"}</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Handover ─────────────────────────────────────────────────────────

const AREA_LABELS: Record<string, string> = {
  source_code: "Source code",
  hosting: "Hosting",
  domains: "Domains",
  infrastructure: "Infrastructure",
  documentation: "Documentation",
  services: "Third-party services",
  responsibilities: "Outstanding responsibilities",
  instructions: "Operating instructions",
};

export function HandoverSection({ projectId }: { projectId: string }) {
  const toast = useToast();
  const state = useAsync<HandoverState>(
    () => getProjectsByIdHandover(projectId),
    [projectId],
  );
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const data = state.data;
  if (state.loading || !data || data.items.length === 0) {
    return null; // Handover appears when the studio prepares it.
  }

  const complete = data.applicable > 0 && data.done === data.applicable;
  const percent = data.applicable > 0 ? (data.done / data.applicable) * 100 : 0;

  const confirm = async () => {
    setBusy(true);
    try {
      await postProjectsByIdHandoverConfirm(projectId, { note });
      toast("success", "Handover confirmed", "Your acknowledgement is on the permanent record.");
      setConfirming(false);
      state.reload();
    } catch (error) {
      toast("danger", "Could not confirm", error instanceof Error ? error.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <SectionHeader
        title="Handover"
        description="What you own, where it lives, and what is still moving."
      />
      <Card padded={false}>
        <div className="handover-head">
          <ProgressBar
            value={percent}
            label={`${data.done} of ${data.applicable} handover items complete`}
            tone={complete ? "green" : "blue"}
          />
          <span className="handover-head__count tabular">
            {data.done}/{data.applicable}
          </span>
        </div>

        <ul className="handover-list">
          {data.items.map((item) => (
            <li key={item.id} className="handover-item">
              <span
                className={`handover-item__mark handover-item__mark--${item.status}`}
                aria-hidden="true"
              >
                {item.status === "done" ? <Icon name="check" size={11} /> : null}
              </span>
              <div className="handover-item__text">
                <p className="handover-item__title">
                  {item.title}
                  <span className="handover-item__area">{AREA_LABELS[item.area] ?? humanize(item.area)}</span>
                </p>
                {item.detail ? <p className="handover-item__detail">{item.detail}</p> : null}
              </div>
              <Badge tone={toneForStatus(item.status === "done" ? "completed" : item.status)}>
                {humanize(item.status)}
              </Badge>
            </li>
          ))}
        </ul>

        <div className="handover-foot">
          {data.confirmation ? (
            <p className="handover-confirmed">
              <Icon name="check" size={13} />
              <span>
                <strong>{data.confirmation.confirmed_name || "You"}</strong> confirmed receipt{" "}
                <span title={absoluteTime(data.confirmation.confirmed_at)}>
                  {relativeTime(data.confirmation.confirmed_at)}
                </span>
                {data.confirmation.note ? ` — “${data.confirmation.note}”` : ""}
              </span>
            </p>
          ) : complete ? (
            confirming ? (
              <div className="stack stack--sm" style={{ width: "100%" }}>
                <Field label="A note for the record" hint="Optional.">
                  <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <div className="cluster" style={{ gap: 8 }}>
                  <Button size="sm" loading={busy} onClick={() => void confirm()}>
                    Confirm receipt
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                    Not yet
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="muted">
                  Everything is transferred. Confirming closes the record permanently.
                </p>
                <Button size="sm" onClick={() => setConfirming(true)}>
                  Confirm receipt
                </Button>
              </>
            )
          ) : (
            <p className="muted">The studio is still completing the items above.</p>
          )}
        </div>
      </Card>
    </section>
  );
}

// ── Journal ──────────────────────────────────────────────────────────

/** Groups published entries by ISO week, newest week first. Deterministic:
 * everything shown derives from the published rows. */
export function groupByWeek(updates: ProjectUpdate[]): Array<{
  label: string;
  entries: ProjectUpdate[];
}> {
  const groups = new Map<string, { label: string; entries: ProjectUpdate[] }>();
  for (const update of updates) {
    const when = new Date(update.published_at ?? update.created_at ?? Date.now());
    const monday = new Date(when);
    monday.setDate(when.getDate() - ((when.getDay() + 6) % 7));
    monday.setHours(0, 0, 0, 0);
    const key = monday.toISOString().slice(0, 10);
    if (!groups.has(key)) {
      groups.set(key, {
        label: `Week of ${monday.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`,
        entries: [],
      });
    }
    groups.get(key)!.entries.push(update);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([, group]) => group);
}

export function JournalEntry({ update }: { update: ProjectUpdate }) {
  const facets: Array<{ label: string; value?: string }> = [
    { label: "Why we did this", value: update.why },
    { label: "The problem it solves", value: update.problem },
    { label: "What you can test", value: update.can_test },
    { label: "In technical terms", value: update.technical },
    { label: "Known limitations", value: update.limitations },
    { label: "What happens next", value: update.next_action },
  ];
  const detailed = facets.filter((facet) => facet.value);

  return (
    <article className="journal-entry">
      <div className="journal-entry__head">
        <h3 className="journal-entry__title">{update.title}</h3>
        <div className="cluster" style={{ gap: 6 }}>
          {update.milestone_title ? (
            <Badge tone="blue">{update.milestone_title}</Badge>
          ) : null}
          {update.deliverable_title ? (
            <Badge tone="violet">{update.deliverable_title}</Badge>
          ) : null}
        </div>
      </div>
      <p className="journal-entry__body">{update.body}</p>
      {detailed.length > 0 ? (
        <dl className="journal-entry__facets">
          {detailed.map((facet) => (
            <div key={facet.label} className="journal-entry__facet">
              <dt>{facet.label}</dt>
              <dd>{facet.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="journal-entry__meta">
        <span>{update.author_name || "Studio"}</span>
        <span aria-hidden="true">·</span>
        <span title={absoluteTime(update.published_at)}>{relativeTime(update.published_at)}</span>
      </p>
    </article>
  );
}
